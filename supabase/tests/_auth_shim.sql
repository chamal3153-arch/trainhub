-- Local-only Supabase shim so schema.sql + migrations load in bare Postgres.
-- NOT for production — Supabase provides auth.users, auth.uid() and the
-- anon/authenticated/service_role roles itself.
CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email              TEXT UNIQUE,
  raw_user_meta_data JSONB DEFAULT '{}'::jsonb,
  -- Supabase sets raw_app_meta_data server-side; only the service role can
  -- write it. The signup trigger reads role/org_id from here (never from the
  -- user-editable raw_user_meta_data) — see 20261216_secure_signup_metadata.
  raw_app_meta_data  JSONB DEFAULT '{}'::jsonb,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);

-- auth.uid() reads the JWT 'sub' in Supabase; locally driven by a GUC.
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('test.user_id', true), '')::uuid;
$$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon')          THEN CREATE ROLE anon          NOLOGIN NOBYPASSRLS; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN NOBYPASSRLS; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role')  THEN CREATE ROLE service_role  NOLOGIN NOBYPASSRLS; END IF;
END $$;

-- Minimal `storage` schema so the branding + avatars bucket migrations load in
-- bare Postgres. Supabase provides this schema itself; here we only need enough
-- of it (buckets/objects tables + foldername()) for those migrations' INSERTs
-- and storage.objects policies to parse and apply. Not a real storage engine.
CREATE SCHEMA IF NOT EXISTS storage;
CREATE TABLE IF NOT EXISTS storage.buckets (
  id     TEXT PRIMARY KEY,
  name   TEXT,
  public BOOLEAN DEFAULT false
);
CREATE TABLE IF NOT EXISTS storage.objects (
  bucket_id TEXT,
  name      TEXT,
  owner     UUID
);
CREATE OR REPLACE FUNCTION storage.foldername(name TEXT)
RETURNS TEXT[] LANGUAGE sql IMMUTABLE AS $$
  SELECT string_to_array($1, '/');
$$;
