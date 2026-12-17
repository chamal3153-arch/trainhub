/**
 * Per-user hourly rate limit for the AI endpoints.
 *
 * Every allowed AI call records a row in `ai_usage` (service-role only); the
 * count in the trailing hour caps how many a single user can make. This runs
 * on Cloudflare Workers where in-memory counters do not persist across
 * isolates, so the limiter is backed by the database.
 *
 * It FAILS OPEN: if the limiter query itself errors, the call is allowed — a
 * limiter bug must never take the AI feature down. The limit is abuse/cost
 * protection, not an auth boundary (authentication is enforced separately).
 */
import { adminClient } from '@/lib/supabase/admin'

const LIMITS: Record<string, number> = { chat: 60, quiz: 20 }
const WINDOW_MS = 60 * 60 * 1000

export type RateResult = { ok: true } | { ok: false; limit: number; retryAfter: number }

export async function enforceAiRateLimit(
  userId: string,
  kind: 'chat' | 'quiz',
  orgId?: string | null,
): Promise<RateResult> {
  const limit = LIMITS[kind] ?? 60
  try {
    const admin = adminClient()
    const since = new Date(Date.now() - WINDOW_MS).toISOString()
    const { count, error } = await admin
      .from('ai_usage')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('kind', kind)
      .gte('created_at', since)

    if (error) return { ok: true }                       // fail open
    if ((count ?? 0) >= limit) return { ok: false, limit, retryAfter: 3600 }

    await admin.from('ai_usage').insert({ user_id: userId, kind, org_id: orgId ?? null })
    return { ok: true }
  } catch {
    return { ok: true }                                  // fail open
  }
}
