\set ON_ERROR_STOP on
-- ===========================================================================
-- Grants so a non-superuser (RLS-subject) role can exercise the app paths.
-- ===========================================================================
GRANT USAGE ON SCHEMA public, auth TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA auth TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO authenticated;

-- ===========================================================================
-- Seed two independent companies (tenants).
-- ===========================================================================
INSERT INTO organizations (id, name, slug, subscription_status) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Acme Books',   'acme',   'active'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Beta Ledgers', 'beta',   'active')
ON CONFLICT (id) DO NOTHING;

-- Users created via auth.users -> handle_new_user trigger builds profiles.
-- role/org_id live in raw_app_meta_data (service-role-only), exactly as the
-- app's signup route sets them; full_name stays in raw_user_meta_data.
INSERT INTO auth.users (id, email, raw_user_meta_data, raw_app_meta_data) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'admin@acme.test',
     '{"full_name":"Acme Admin"}',
     '{"role":"admin","org_id":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}'),
  ('a0000000-0000-0000-0000-000000000002', 'user@acme.test',
     '{"full_name":"Acme User"}',
     '{"role":"user","org_id":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}'),
  ('b0000000-0000-0000-0000-000000000001', 'admin@beta.test',
     '{"full_name":"Beta Admin"}',
     '{"role":"admin","org_id":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"}');

-- ===========================================================================
-- Acme admin creates a subject (org_id auto-stamped by trigger).
-- ===========================================================================
SET SESSION "test.user_id" = 'a0000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
INSERT INTO subjects (title) VALUES ('Acme Payroll 101');
RESET ROLE;

-- Beta admin creates their own subject.
SET SESSION "test.user_id" = 'b0000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
INSERT INTO subjects (title) VALUES ('Beta Month-End');
RESET ROLE;

-- ===========================================================================
-- ASSERTIONS
-- ===========================================================================
\echo '--- Assertion 1: org_id auto-stamped correctly on insert ---'
DO $$
DECLARE acme_org UUID; beta_org UUID;
BEGIN
  SELECT org_id INTO acme_org FROM subjects WHERE title='Acme Payroll 101';
  SELECT org_id INTO beta_org FROM subjects WHERE title='Beta Month-End';
  IF acme_org <> 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' THEN
    RAISE EXCEPTION 'FAIL: Acme subject stamped with wrong org %', acme_org; END IF;
  IF beta_org <> 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' THEN
    RAISE EXCEPTION 'FAIL: Beta subject stamped with wrong org %', beta_org; END IF;
  RAISE NOTICE 'PASS: org_id auto-stamped per tenant';
END $$;

\echo '--- Assertion 2: Acme admin sees ONLY Acme subjects ---'
SET SESSION "test.user_id" = 'a0000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
DO $$
DECLARE n INT; titles TEXT;
BEGIN
  SELECT count(*), string_agg(title, ',') INTO n, titles FROM subjects;
  IF n <> 1 OR titles <> 'Acme Payroll 101' THEN
    RAISE EXCEPTION 'FAIL: Acme admin saw % subjects (%)', n, titles; END IF;
  RAISE NOTICE 'PASS: Acme admin isolated (sees only: %)', titles;
END $$;
RESET ROLE;

\echo '--- Assertion 3: Beta admin sees ONLY Beta subjects ---'
SET SESSION "test.user_id" = 'b0000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
DO $$
DECLARE n INT; titles TEXT;
BEGIN
  SELECT count(*), string_agg(title, ',') INTO n, titles FROM subjects;
  IF n <> 1 OR titles <> 'Beta Month-End' THEN
    RAISE EXCEPTION 'FAIL: Beta admin saw % subjects (%)', n, titles; END IF;
  RAISE NOTICE 'PASS: Beta admin isolated (sees only: %)', titles;
END $$;
RESET ROLE;

\echo '--- Assertion 4: Acme admin CANNOT update a Beta row (restrictive WITH CHECK/USING) ---'
SET SESSION "test.user_id" = 'a0000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
DO $$
DECLARE affected INT;
BEGIN
  UPDATE subjects SET title='HACKED' WHERE title='Beta Month-End';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN
    RAISE EXCEPTION 'FAIL: Acme updated % Beta rows!', affected; END IF;
  RAISE NOTICE 'PASS: cross-tenant UPDATE blocked (0 rows affected)';
END $$;
RESET ROLE;

\echo '--- Assertion 5: Acme admin CANNOT insert a row into Beta org ---'
SET SESSION "test.user_id" = 'a0000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    INSERT INTO subjects (title, org_id) VALUES ('Smuggled', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
    RAISE EXCEPTION 'FAIL: Acme inserted a row into Beta org!';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    RAISE NOTICE 'PASS: cross-tenant INSERT blocked (%).', SQLERRM;
  END;
END $$;
RESET ROLE;

\echo '--- Assertion 6: Acme admin CANNOT see Beta profiles/users ---'
SET SESSION "test.user_id" = 'a0000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
DO $$
DECLARE n INT;
BEGIN
  SELECT count(*) INTO n FROM profiles WHERE email LIKE '%@beta.test';
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: Acme saw % Beta users', n; END IF;
  SELECT count(*) INTO n FROM profiles;
  IF n <> 2 THEN RAISE EXCEPTION 'FAIL: Acme saw % profiles (expected its own 2)', n; END IF;
  RAISE NOTICE 'PASS: Acme sees only its own 2 users, zero Beta users';
END $$;
RESET ROLE;

\echo ''
\echo '============================================================'
\echo '  ALL MULTI-TENANT ISOLATION ASSERTIONS PASSED'
\echo '============================================================'
