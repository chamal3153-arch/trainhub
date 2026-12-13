-- ============================================================================
-- MULTI-TENANCY MIGRATION
-- ----------------------------------------------------------------------------
-- Converts TrainHub from a single-organization internal tool into a
-- multi-tenant SaaS. Every tenant table gets an `org_id`, a restrictive RLS
-- policy that seals each organization off from every other, and a trigger
-- that auto-stamps `org_id` on insert so existing application queries keep
-- working unchanged.
--
-- Design notes
--   * Existing permissive policies already enforce per-user / per-role / per-
--     trainee access *within* an org. PostgreSQL RESTRICTIVE policies are
--     AND-ed with those, so adding one restrictive `org_id = current_org_id()`
--     policy per table adds the company boundary WITHOUT rewriting any of the
--     existing ownership logic.
--   * `set_org_id()` BEFORE INSERT triggers stamp org_id from the caller's
--     profile, so anon-key (RLS) inserts need no code change.
--   * SERVICE-ROLE code bypasses RLS and these triggers, so every service-role
--     path must set org_id explicitly and filter reads by org (handled in the
--     application layer).
--
-- Run AFTER schema.sql and all earlier migrations. Idempotent / re-runnable.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ORGANIZATIONS (the tenant) + billing columns (populated in the Stripe phase)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
  id                     UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name                   TEXT NOT NULL,
  slug                   TEXT UNIQUE,
  -- Billing (Stripe)
  stripe_customer_id     TEXT,
  stripe_subscription_id TEXT,
  subscription_status    TEXT NOT NULL DEFAULT 'trialing'
                           CHECK (subscription_status IN
                             ('trialing','active','past_due','canceled','incomplete','unpaid')),
  plan                   TEXT NOT NULL DEFAULT 'standard',
  trial_ends_at          TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '3 days'),
  created_at             TIMESTAMPTZ DEFAULT NOW()
);

-- Default organization that owns all pre-existing (single-tenant) data.
-- On a fresh install this is just a placeholder tenant; the admin renames it
-- and sets its branding from Settings → Branding. (ON CONFLICT DO NOTHING means
-- existing installations keep whatever name they already have.)
INSERT INTO organizations (id, name, slug, subscription_status, plan, trial_ends_at)
VALUES ('00000000-0000-0000-0000-000000000001', 'My Organization', 'default', 'active', 'standard', NULL)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. PROFILES: anchor every user to an organization
-- ----------------------------------------------------------------------------
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
UPDATE profiles SET org_id = '00000000-0000-0000-0000-000000000001' WHERE org_id IS NULL;
ALTER TABLE profiles ALTER COLUMN org_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS profiles_org_id_idx ON profiles(org_id);

-- ----------------------------------------------------------------------------
-- 3. HELPERS
-- ----------------------------------------------------------------------------
-- The organization of the currently authenticated user. SECURITY DEFINER so it
-- bypasses RLS on profiles (no recursion) and returns NULL for service-role /
-- unauthenticated callers (which fails closed under the restrictive policies).
CREATE OR REPLACE FUNCTION current_org_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT org_id FROM profiles WHERE id = auth.uid();
$$;

-- Auto-stamp org_id on insert from the caller's profile.
CREATE OR REPLACE FUNCTION set_org_id()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.org_id IS NULL THEN
    NEW.org_id := current_org_id();
  END IF;
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. SIGNUP: carry org_id (and role) onto the new profile
-- ----------------------------------------------------------------------------
-- A brand-new company's first user is created (service-role) with
-- user_metadata { org_id, role:'admin' }. Invited users carry the inviter's
-- org_id in metadata. An existing account (Google <-> password, same email)
-- inherits its prior role and org so admins stay admins.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta_org       UUID;
  inherited_role TEXT;
  inherited_org  UUID;
BEGIN
  meta_org := NULLIF(NEW.raw_user_meta_data->>'org_id', '')::UUID;

  SELECT role, org_id INTO inherited_role, inherited_org
  FROM profiles WHERE email = NEW.email LIMIT 1;

  INSERT INTO profiles (id, full_name, email, role, org_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(inherited_role, NEW.raw_user_meta_data->>'role', 'user'),
    COALESCE(inherited_org, meta_org)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. ORGANIZATIONS RLS
-- ----------------------------------------------------------------------------
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS organizations_select_own  ON organizations;
DROP POLICY IF EXISTS organizations_update_admin ON organizations;
CREATE POLICY organizations_select_own  ON organizations FOR SELECT USING (id = current_org_id());
CREATE POLICY organizations_update_admin ON organizations FOR UPDATE
  USING (id = current_org_id() AND is_admin())
  WITH CHECK (id = current_org_id() AND is_admin());

-- profiles: seal to org (restrictive, AND-ed with existing permissive policies)
DROP POLICY IF EXISTS org_isolation ON profiles;
CREATE POLICY org_isolation ON profiles AS RESTRICTIVE FOR ALL
  USING (org_id = current_org_id())
  WITH CHECK (org_id = current_org_id());

-- ----------------------------------------------------------------------------
-- 6. EVERY OTHER TENANT TABLE: org_id column, backfill, index, trigger,
--    and the restrictive org-isolation policy — applied uniformly.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  t           TEXT;
  default_org CONSTANT UUID := '00000000-0000-0000-0000-000000000001';
  tenant_tables CONSTANT TEXT[] := ARRAY[
    'subjects','topics','steps','knowledge_files',
    'quizzes','quiz_questions','quiz_options','quiz_attempts','quiz_attempt_answers',
    'assignments','step_progress','topic_quiz_completions','step_notes',
    'clients','client_tasks','client_subtasks','client_access_tools',
    'client_training_assignments','client_subtask_progress','client_access_progress'
  ];
BEGIN
  FOREACH t IN ARRAY tenant_tables LOOP
    -- org_id column
    EXECUTE format(
      'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES organizations(id) ON DELETE CASCADE', t);
    -- backfill existing rows to the default org
    EXECUTE format('UPDATE public.%I SET org_id = %L WHERE org_id IS NULL', t, default_org);
    -- enforce presence
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN org_id SET NOT NULL', t);
    -- index for fast org-scoped scans
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I(org_id)', t || '_org_id_idx', t);
    -- auto-stamp org_id on insert
    EXECUTE format('DROP TRIGGER IF EXISTS set_org_id_trg ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_org_id_trg BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION set_org_id()', t);
    -- restrictive org-isolation policy (AND-ed with existing permissive policies)
    EXECUTE format('DROP POLICY IF EXISTS org_isolation ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY org_isolation ON public.%I AS RESTRICTIVE FOR ALL '
      'USING (org_id = current_org_id()) WITH CHECK (org_id = current_org_id())', t);
  END LOOP;
END $$;
