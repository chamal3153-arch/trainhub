import Stripe from 'stripe'

/**
 * Stripe is initialised lazily and only when a secret key is present, so the
 * app runs normally (in trial mode) before billing is configured. Callers use
 * `getStripe()` and handle a null result as "billing not set up yet".
 */
let _stripe: Stripe | null | undefined

export function getStripe(): Stripe | null {
  if (_stripe !== undefined) return _stripe
  const key = process.env.STRIPE_SECRET_KEY
  _stripe = key ? new Stripe(key) : null
  return _stripe
}

export function billingConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID)
}

export const STRIPE_PRICE_ID = process.env.STRIPE_PRICE_ID ?? ''
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? ''

/** Price shown in the UI. Keep in sync with the Stripe Price. */
export const PLAN_PRICE_LABEL = process.env.NEXT_PUBLIC_PLAN_PRICE_LABEL ?? 'A$29.99 / month'
