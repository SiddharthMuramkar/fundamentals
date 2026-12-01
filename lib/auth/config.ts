/** Inlined at build time; no key → stub auth adapter (see components/auth/AuthProvider). */
export const isClerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/**
 * "Request access" for the invite-only state: a mailto when an address is
 * configured, otherwise the UI shows a static note (spec #8: no backend).
 */
const accessEmail = process.env.NEXT_PUBLIC_REQUEST_ACCESS_EMAIL;
export const REQUEST_ACCESS_HREF = accessEmail
  ? `mailto:${accessEmail}?subject=${encodeURIComponent("Foundations of Finance beta access")}`
  : null;
