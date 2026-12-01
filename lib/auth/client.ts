/**
 * The auth seam. UI talks only to `AuthClient` + `Viewer`; two adapters
 * implement it (components/auth): Clerk's headless hooks when
 * NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is set, otherwise a stub that speaks a
 * Clerk-FAPI-shaped protocol to `/__auth-stub/*` (Playwright mocks it).
 */
import type { AuthFailure } from "./errors";
import type { AuthMode } from "./validate";

export type { AuthMode } from "./validate";
export type OAuthProvider = "google" | "github";

export type AuthOutcome =
  /** Signed in; navigation to the destination has started. */
  | { status: "complete" }
  /** Browser is leaving for an OAuth provider. */
  | { status: "redirecting" }
  /** Create account: a 6-digit code was emailed; call `verifyEmailCode`. */
  | { status: "needs_email_code" }
  /** Magic link emailed; the promise stays pending until it is clicked. */
  | { status: "email_link_sent" }
  | { status: "failed"; failure: AuthFailure };

export type Credentials = { email: string; password: string };

export interface AuthClient {
  password(mode: AuthMode, creds: Credentials, redirectTo: string): Promise<AuthOutcome>;
  verifyEmailCode(code: string, redirectTo: string): Promise<AuthOutcome>;
  /** Resolves `email_link_sent` via `onSent`, then the final outcome once the link is used. */
  emailLink(mode: AuthMode, email: string, redirectTo: string, onSent: () => void): Promise<AuthOutcome>;
  oauth(mode: AuthMode, provider: OAuthProvider, redirectTo: string): Promise<AuthOutcome>;
  /** Invitation sign-up (`__clerk_ticket` on /sign-in?mode=create). Password optional. */
  ticket(ticket: string, password: string | undefined, redirectTo: string): Promise<AuthOutcome>;
}

export type Viewer = { status: "loading" } | { status: "guest" } | { status: "signed_in"; name: string };

/** Where a successful sign-in lands: the Lesson screen. Only same-site paths are honoured. */
export function safeRedirect(target: string | null | undefined, fallback = "/lesson/7"): string {
  return target && /^\/(?!\/)/.test(target) && !target.startsWith("/\\") ? target : fallback;
}
