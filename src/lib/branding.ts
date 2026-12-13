import { createClient } from '@/lib/supabase/server'
import { APP_NAME } from '@/lib/brand'
import { isValidHex } from '@/lib/brand-theme'

export { isValidHex, brandCssVars } from '@/lib/brand-theme'

export interface Branding {
  orgName: string
  logoUrl: string | null
  brandColor: string | null
}

export const DEFAULT_BRANDING: Branding = {
  orgName: APP_NAME,
  logoUrl: null,
  brandColor: null,
}

/**
 * Read the current user's organization branding (RLS-scoped to their org).
 * Returns platform defaults for unauthenticated callers or on any error, so
 * this is always safe to call from a layout.
 */
export async function getBranding(): Promise<Branding> {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('organizations')
      .select('name, logo_url, brand_color')
      .maybeSingle()
    if (!data) return DEFAULT_BRANDING
    return {
      orgName: data.name?.trim() || APP_NAME,
      logoUrl: data.logo_url ?? null,
      brandColor: isValidHex(data.brand_color) ? data.brand_color : null,
    }
  } catch {
    return DEFAULT_BRANDING
  }
}
