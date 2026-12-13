-- ============================================================================
-- PER-ORGANIZATION BRANDING (white-labelling)
-- ----------------------------------------------------------------------------
-- Lets each tenant customise the portal it sees: display name (already the
-- organizations.name column), a logo, and an accent colour. The accent colour
-- is a single hex value; the app derives a full shade scale from it at runtime
-- via CSS color-mix, so every existing violet-* utility recolours with no
-- component changes.
--
-- Logos live in a public `branding` storage bucket. Objects are namespaced by
-- org id (`<org_id>/logo.<ext>`); only an admin of that org may write them,
-- while reads are public so the logo can render before/independently of auth.
--
-- Run AFTER 20261213_multi_tenancy.sql. Idempotent / re-runnable.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Branding columns on the tenant
-- ----------------------------------------------------------------------------
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS logo_url    TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS brand_color TEXT;

-- Guard against malformed colours — must be a 6-digit hex (e.g. #7C3AED) or NULL.
-- (The app also validates, but this keeps the data clean at the source.)
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_brand_color_chk;
ALTER TABLE organizations ADD CONSTRAINT organizations_brand_color_chk
  CHECK (brand_color IS NULL OR brand_color ~ '^#[0-9A-Fa-f]{6}$');

-- ----------------------------------------------------------------------------
-- 2. Public storage bucket for logos
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('branding', 'branding', true)
ON CONFLICT (id) DO NOTHING;

-- Public read (logos are not sensitive and may render pre-auth).
DROP POLICY IF EXISTS "branding_public_read" ON storage.objects;
CREATE POLICY "branding_public_read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'branding');

-- Only an admin may write, and only within their own org's folder.
DROP POLICY IF EXISTS "branding_admin_insert" ON storage.objects;
CREATE POLICY "branding_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  );

DROP POLICY IF EXISTS "branding_admin_update" ON storage.objects;
CREATE POLICY "branding_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  )
  WITH CHECK (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  );

DROP POLICY IF EXISTS "branding_admin_delete" ON storage.objects;
CREATE POLICY "branding_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'branding'
    AND public.is_admin()
    AND (storage.foldername(name))[1] = public.current_org_id()::text
  );
