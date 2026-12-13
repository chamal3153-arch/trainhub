/**
 * Billing access policy — the single source of truth for "can this org use
 * the app right now?". Used by middleware (the gate) and the billing page.
 */
export interface OrgBilling {
  subscription_status: string
  trial_ends_at: string | null
}

export function trialActive(b: OrgBilling): boolean {
  if (b.subscription_status !== 'trialing') return false
  if (!b.trial_ends_at) return true // open-ended trial (e.g. the seed org)
  return new Date(b.trial_ends_at).getTime() > Date.now()
}

/** True while the org may use the product. */
export function hasAccess(b: OrgBilling | null | undefined): boolean {
  if (!b) return false
  switch (b.subscription_status) {
    case 'active':
      return true
    case 'past_due':
      return true // Stripe is retrying payment — keep access during the grace period
    case 'trialing':
      return trialActive(b)
    default:
      return false // canceled, incomplete, unpaid, or expired trial
  }
}

/** Whole days left in the trial (0 if none / not trialing). */
export function trialDaysLeft(b: OrgBilling | null | undefined): number {
  if (!b || b.subscription_status !== 'trialing' || !b.trial_ends_at) return 0
  const ms = new Date(b.trial_ends_at).getTime() - Date.now()
  return ms > 0 ? Math.ceil(ms / 86_400_000) : 0
}
