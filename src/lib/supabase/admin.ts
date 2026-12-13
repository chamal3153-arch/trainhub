/**
 * Service-role helpers for API routes.
 *
 * The service-role key BYPASSES Row Level Security, so every service-role
 * query MUST be scoped to the caller's organization by hand. `getCaller`
 * returns that org context; routes then filter by `caller.orgId` and refuse
 * to act on rows outside it. This is the multi-tenant safety boundary for all
 * the admin/AI/cron endpoints.
 */
import { createClient } from '@supabase/supabase-js'

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const SVC = process.env.SUPABASE_SERVICE_ROLE_KEY!

/** Service-role client — bypasses RLS. Always scope queries by org yourself. */
export function adminClient() {
  return createClient(SB_URL, SVC, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export type Caller = { userId: string; orgId: string; role: 'admin' | 'user'; name: string }

/**
 * Resolve the bearer token to the caller's id, organization and role.
 * Returns null if the token is invalid or the profile is missing.
 */
export async function getCaller(token: string | undefined): Promise<Caller | null> {
  if (!token) return null
  const r1 = await fetch(`${SB_URL}/auth/v1/user`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token}` },
  })
  if (!r1.ok) return null
  const user = await r1.json()
  if (!user?.id) return null

  const r2 = await fetch(
    `${SB_URL}/rest/v1/profiles?select=role,org_id,full_name&id=eq.${user.id}&limit=1`,
    { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } }
  )
  if (!r2.ok) return null
  const rows = await r2.json()
  const row = rows?.[0]
  if (!row?.org_id) return null
  return { userId: user.id, orgId: row.org_id, role: row.role, name: row.full_name ?? 'Admin' }
}

/** Like getCaller but returns null unless the caller is an admin. */
export async function requireAdmin(token: string | undefined): Promise<Caller | null> {
  const caller = await getCaller(token)
  return caller && caller.role === 'admin' ? caller : null
}

/** Confirm a target user belongs to the caller's org (guards cross-tenant writes). */
export async function userInOrg(userId: string, orgId: string): Promise<boolean> {
  return rowInOrg('profiles', userId, orgId)
}

/**
 * Confirm a row in `table` with the given id belongs to `orgId`.
 * Table name is from a fixed internal allowlist (never user input) to keep the
 * interpolation safe. Guards service-role writes against cross-tenant targets.
 */
export async function rowInOrg(
  table: 'profiles' | 'subjects' | 'topics' | 'clients' | 'quizzes',
  id: string,
  orgId: string,
): Promise<boolean> {
  const r = await fetch(
    `${SB_URL}/rest/v1/${table}?select=id&id=eq.${encodeURIComponent(id)}&org_id=eq.${orgId}&limit=1`,
    { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } }
  )
  if (!r.ok) return false
  const rows = await r.json()
  return Array.isArray(rows) && rows.length === 1
}

export { SB_URL, ANON, SVC }
