/**
 * Maps whatever Clerk (or the stub auth adapter) failed with to what the
 * sign-in form shows: the invite-only state or one banner with human copy.
 * Pure: accepts FAPI error bodies, ClerkAPIResponseError, ClerkError or junk.
 */

export type AuthFailure = { kind: "invite_only" } | { kind: "banner"; message: string };

/** Allowlist rejection, Invite-only sign-up mode (ADR 0003) and waitlist mode. */
const INVITE_ONLY_CODES = new Set(["not_allowed_access", "sign_up_mode_restricted", "sign_up_restricted_waitlist"]);

const COPY: Record<string, string> = {
  form_password_incorrect: "That email and password don't match. Try again or use a magic link.",
  form_identifier_not_found: "We couldn't find an account with that email.",
  form_identifier_exists: "An account with that email already exists. Sign in instead.",
  form_password_pwned: "That password has appeared in a data breach. Please choose a different one.",
  form_password_compromised: "That password has appeared in a data breach. Please choose a different one.",
  form_password_length_too_short: "Your password needs at least 8 characters.",
  form_code_incorrect: "That code isn't right. Check your email and try again.",
  verification_expired: "That code or link has expired. Request a new one.",
  too_many_requests: "Too many attempts. Wait a minute and try again.",
  session_exists: "You're already signed in.",
  auth_not_configured: "Sign-in isn't available on this deployment yet. Try the guest preview.",
};

export const GENERIC_AUTH_ERROR = "Something went wrong signing you in. Please try again.";

type ApiError = { code?: unknown; message?: unknown; long_message?: unknown; longMessage?: unknown };

function apiErrors(err: unknown): ApiError[] {
  if (!err || typeof err !== "object") return [];
  const e = err as { errors?: unknown; code?: unknown };
  if (Array.isArray(e.errors)) return e.errors.filter((x): x is ApiError => !!x && typeof x === "object");
  if (typeof e.code === "string") return [e as ApiError];
  return [];
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);

export function describeAuthError(err: unknown): AuthFailure {
  const errors = apiErrors(err);
  if (errors.some((e) => typeof e.code === "string" && INVITE_ONLY_CODES.has(e.code))) return { kind: "invite_only" };
  for (const e of errors) {
    const copy = typeof e.code === "string" ? COPY[e.code] : undefined;
    if (copy) return { kind: "banner", message: copy };
  }
  const first = errors[0];
  const fallback = first && (str(first.long_message) ?? str(first.longMessage) ?? str(first.message));
  return { kind: "banner", message: fallback ?? GENERIC_AUTH_ERROR };
}
