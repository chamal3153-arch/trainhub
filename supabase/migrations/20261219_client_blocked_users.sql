-- ============================================================================
-- CLIENT BLOCKED USERS (per-client training access control)
-- ----------------------------------------------------------------------------
-- The admin "Access" tab hides a client's training from specific team members.
-- The app reads/writes this table with the anon key (RLS) and inserts WITHOUT
-- org_id, relying on the set_org_id() trigger to stamp it — the same
-- multi-tenancy pattern every other tenant table uses. Without this table the
-- admin UI falls back to a manual-SQL setup card, so it ships in the schema.
--
-- Run AFTER 20261213_multi_tenancy.sql (needs set_org_id / current_org_id /
-- is_admin and the organizations table). Idempotent / re-runnable.
-- ============================================================================

CREATE TABLE IF NOT EXISTS client_blocked_users (
  client_id  UUID REFERENCES clients(id)       ON DELETE CASCADE NOT NULL,
  user_id    UUID REFERENCES profiles(id)      ON DELETE CASCADE NOT NULL,
  org_id     UUID REFERENCES organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (client_id, user_id)
);

-- Backfill org_id from the parent client for any pre-existing rows, then
-- enforce presence (fresh installs have none).
UPDATE client_blocked_users b
   SET org_id = c.org_id
  FROM clients c
 WHERE b.client_id = c.id AND b.org_id IS NULL;
ALTER TABLE client_blocked_users ALTER COLUMN org_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS client_blocked_users_org_id_idx ON client_blocked_users(org_id);
CREATE INDEX IF NOT EXISTS client_blocked_users_client_idx ON client_blocked_users(client_id);

ALTER TABLE client_blocked_users ENABLE ROW LEVEL SECURITY;

-- Auto-stamp org_id on insert (anon-key inserts send no org_id).
DROP TRIGGER IF EXISTS set_org_id_trg ON client_blocked_users;
CREATE TRIGGER set_org_id_trg BEFORE INSERT ON client_blocked_users
  FOR EACH ROW EXECUTE FUNCTION set_org_id();

-- Any signed-in member may read block entries (used to filter what learners
-- see); only admins may change them.
DROP POLICY IF EXISTS cbu_read ON client_blocked_users;
CREATE POLICY cbu_read ON client_blocked_users
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS cbu_admin_insert ON client_blocked_users;
CREATE POLICY cbu_admin_insert ON client_blocked_users
  FOR INSERT TO authenticated WITH CHECK (is_admin());
DROP POLICY IF EXISTS cbu_admin_update ON client_blocked_users;
CREATE POLICY cbu_admin_update ON client_blocked_users
  FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS cbu_admin_delete ON client_blocked_users;
CREATE POLICY cbu_admin_delete ON client_blocked_users
  FOR DELETE TO authenticated USING (is_admin());

-- Restrictive company boundary (AND-ed with the permissive policies above).
DROP POLICY IF EXISTS org_isolation ON client_blocked_users;
CREATE POLICY org_isolation ON client_blocked_users AS RESTRICTIVE FOR ALL
  USING (org_id = current_org_id()) WITH CHECK (org_id = current_org_id());

-- Table grants (newer Supabase projects grant nothing by default; RLS still
-- decides rows). Mirrors 20261217_grant_api_roles.sql.
GRANT SELECT, INSERT, UPDATE, DELETE ON client_blocked_users TO authenticated, service_role;
