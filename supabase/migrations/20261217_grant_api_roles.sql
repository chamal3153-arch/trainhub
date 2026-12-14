-- ============================================================================
-- GRANT API ROLES ACCESS TO PUBLIC TABLES
-- ----------------------------------------------------------------------------
-- Newer Supabase projects give anon / authenticated / service_role no
-- read/write on tables that postgres creates in public, so every app query
-- failed with "permission denied for table ...". RLS still decides which rows
-- each user sees; anon gets SELECT only (the RLS policies return it nothing).
-- Run AFTER 20261216_secure_signup_metadata.sql. Idempotent / re-runnable.
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO authenticated, service_role;
