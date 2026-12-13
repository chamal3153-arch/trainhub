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

export const APP_NAME = 'MyLearning'
export const APP_TAGLINE = 'Training Platform'

/** Default accent colour (violet-600) used when an org sets no custom colour. */
export const DEFAULT_BRAND_COLOR = '#7C3AED'

/** Default "from" address for transactional email when RESEND_FROM is unset. */
export const DEFAULT_EMAIL_FROM = `${APP_NAME} <onboarding@resend.dev>`
