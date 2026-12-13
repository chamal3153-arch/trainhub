// Client-safe branding helpers (no server imports). Shared by the server
// `branding.ts` and by client components that need live colour preview.

const HEX_RE = /^#[0-9A-Fa-f]{6}$/

/** True for a safe 6-digit hex colour (e.g. #7C3AED). */
export function isValidHex(v: unknown): v is string {
  return typeof v === 'string' && HEX_RE.test(v)
}

/**
 * Derive a full accent scale from a single brand hex and return it as CSS that
 * overrides Tailwind's `violet-*` design tokens on :root. Because every
 * `violet-*` utility compiles to `var(--color-violet-N)`, overriding these
 * variables recolours the entire UI without touching any component.
 *
 * Returns '' when the colour is missing or invalid (keeps the default theme).
 * The hex is validated, so the returned string is safe to inline in <style>.
 */
export function brandCssVars(hex: string | null | undefined): string {
  if (!isValidHex(hex)) return ''
  const mix = (pct: number, base: 'white' | 'black') =>
    `color-mix(in srgb, ${hex} ${pct}%, ${base})`
  return `:root{
--color-violet-50:${mix(7, 'white')};
--color-violet-100:${mix(14, 'white')};
--color-violet-200:${mix(28, 'white')};
--color-violet-300:${mix(45, 'white')};
--color-violet-400:${mix(68, 'white')};
--color-violet-500:${mix(86, 'white')};
--color-violet-600:${hex};
--color-violet-700:${mix(84, 'black')};
--color-violet-800:${mix(68, 'black')};
--color-violet-900:${mix(54, 'black')};
--color-violet-950:${mix(38, 'black')};
--color-brand:${hex};
--color-brand-dark:${mix(84, 'black')};
}`
}
