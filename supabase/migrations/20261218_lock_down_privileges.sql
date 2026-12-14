-- ============================================================================
-- LOCK DOWN COLUMN PRIVILEGES AND CLOSE TENANT GAPS
-- ----------------------------------------------------------------------------
-- 20261217_grant_api_roles granted UPDATE on every column to `authenticated`.
-- Combined with the `profiles_update_own` and `organizations_update_admin`
-- policies that let:
--   * any learner set their own profiles.role = 'admin', and
--   * any admin set organizations.subscription_status = 'active' (skipping
--     Stripe entirely).
-- Role changes go through /api/admin/set-role and billing fields through the
-- Stripe webhook, both with the service role, so the browser never needs to
-- write those columns.
--
-- client_comments also had no org isolation: every signed-in user of every
-- organization could read every comment.
-- Idempotent / re-runnable.
-- ============================================================================

-- profiles: users may only edit their own display fields.
REVOKE INSERT, UPDATE ON public.profiles FROM authenticated, anon;
GRANT UPDATE (full_name, avatar_url, department) ON public.profiles TO authenticated;

-- organizations: admins may only edit branding. Billing/identity columns are
-- written by the service role (signup, checkout, Stripe webhook) only.
REVOKE INSERT, UPDATE, DELETE ON public.organizations FROM authenticated, anon;
GRANT UPDATE (name, brand_color, logo_url) ON public.organizations TO authenticated;

-- client_comments: scope to the organization like every other tenant table.
ALTER TABLE public.client_comments ADD COLUMN IF NOT EXISTS org_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
UPDATE public.client_comments cc SET org_id = c.org_id
  FROM public.clients c WHERE c.id = cc.client_id AND cc.org_id IS NULL;
CREATE INDEX IF NOT EXISTS client_comments_org_id_idx ON public.client_comments(org_id);
CREATE INDEX IF NOT EXISTS client_comments_client_id_idx ON public.client_comments(client_id);
DROP TRIGGER IF EXISTS set_org_id_trg ON public.client_comments;
CREATE TRIGGER set_org_id_trg BEFORE INSERT ON public.client_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
DROP POLICY IF EXISTS org_isolation ON public.client_comments;
CREATE POLICY org_isolation ON public.client_comments AS RESTRICTIVE FOR ALL
  USING (org_id = public.current_org_id())
  WITH CHECK (org_id = public.current_org_id());

-- is_admin had no fixed search_path (advisor warning 0011).
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin');
$$;
