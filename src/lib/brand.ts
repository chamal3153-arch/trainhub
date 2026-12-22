// ─────────────────────────────────────────────────────────────────────────────
// Platform-level branding (the SaaS product itself).
//
// This is the DEFAULT identity shown on pre-login pages (login, signup, invite
// emails) and wherever no organization context exists yet. Each organization
// overrides its own name / logo / accent colour from the admin Branding
// settings; those per-org values take precedence inside the authenticated app.
//
// Keep the product name in this one place so it can be changed in a single edit.
// ─────────────────────────────────────────────────────────────────────────────

export const APP_NAME = 'TrainSprout'
export const APP_TAGLINE = 'Staff training for small teams'

/** Default accent colour (violet-600) used when an org sets no custom colour. */
export const DEFAULT_BRAND_COLOR = '#7C3AED'

/** Default "from" address for transactional email when RESEND_FROM is unset. */
export const DEFAULT_EMAIL_FROM = `${APP_NAME} <onboarding@resend.dev>`

// ─────────────────────────────────────────────────────────────────────────────
// Legal contact details shown on the Terms and Privacy pages.
//
// These drive the public legal/privacy contact. Set them in your environment
// BEFORE you sell to anyone — never ship a personal email address as the public
// legal contact on a product you resell. The defaults below are obvious
// placeholders so an unconfigured deploy is easy to spot.
// ─────────────────────────────────────────────────────────────────────────────

/** Public contact for legal/privacy enquiries. Set NEXT_PUBLIC_LEGAL_CONTACT. */
export const LEGAL_CONTACT = process.env.NEXT_PUBLIC_LEGAL_CONTACT || 'privacy@example.com'

/** Legal entity that operates the service. Defaults to the product name. */
export const LEGAL_ENTITY = process.env.NEXT_PUBLIC_LEGAL_ENTITY || APP_NAME

/** Governing-law jurisdiction for the Terms (e.g. "England and Wales"). */
export const LEGAL_JURISDICTION = process.env.NEXT_PUBLIC_LEGAL_JURISDICTION || 'your local jurisdiction'
