-- ============================================================================
-- SECURE SIGNUP: never trust role / org_id from user-editable metadata
-- ----------------------------------------------------------------------------
-- raw_user_meta_data can be set by anyone who calls Supabase's public signup
-- endpoint with the anon key, so reading role / org_id from it let a stranger
-- sign up as an admin of any organization. Role and org now come ONLY from
-- raw_app_meta_data, which only the service role can write (the app's
-- /api/auth/signup route sets it when it creates a company's first admin).
--
-- A user with no org in app metadata and no existing profile gets no profile:
-- the login callback then treats them as "not invited". The admin invite flow
-- creates the profile itself with the service role.
--
-- Also revokes web (PostgREST RPC) access to internal SECURITY DEFINER
-- functions that the app never calls over the API. Triggers still fire.
--
-- Run AFTER 20261215_avatars_bucket.sql. Idempotent / re-runnable.
-- ============================================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  app_org        UUID;
  app_role       TEXT;
  inherited_role TEXT;
  inherited_org  UUID;
BEGIN
  app_org  := NULLIF(NEW.raw_app_meta_data->>'org_id', '')::UUID;
  app_role := NULLIF(NEW.raw_app_meta_data->>'role', '');

  SELECT role, org_id INTO inherited_role, inherited_org
  FROM profiles WHERE email = NEW.email LIMIT 1;

  IF COALESCE(inherited_org, app_org) IS NULL THEN
    RETURN NEW;  -- not invited / not a company signup: no profile
  END IF;

  INSERT INTO profiles (id, full_name, email, role, org_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(inherited_role, CASE WHEN app_role IN ('admin','user') THEN app_role END, 'user'),
    COALESCE(inherited_org, app_org)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_inprogress_assignments() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user()            FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_org_id()                 FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.get_inprogress_assignments() TO service_role;
