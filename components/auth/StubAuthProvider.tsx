"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthClient, AuthOutcome, Viewer } from "@/lib/auth/client";
import { describeAuthError } from "@/lib/auth/errors";
import { AuthContext } from "./AuthContext";

/*
 * Auth adapter used when no Clerk publishable key is configured (local dev,
 * CI, Playwright). It POSTs JSON to /__auth-stub/<action> and reads replies in
 * Clerk FAPI's shape: 2xx `{ status, user? }`, otherwise `{ errors: [{ code }] }`.
 * Nothing serves that path, so unmocked calls 404 → "not configured" banner.
 * Playwright mocks it with page.route (e2e/sign-in.spec.ts).
 */

export const STUB_ENDPOINT = "/__auth-stub";
/** sessionStorage key holding `{ name }` for a stub-signed-in learner. */
export const STUB_USER_KEY = "fof-auth-stub-user";

type StubUser = { first_name?: string; email?: string };

function readViewer(): Viewer {
  try {
    const raw = sessionStorage.getItem(STUB_USER_KEY);
    const name = raw ? (JSON.parse(raw) as { name?: unknown }).name : undefined;
    return typeof name === "string" && name ? { status: "signed_in", name } : { status: "guest" };
  } catch {
    return { status: "guest" };
  }
}

export function StubAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [viewer, setViewer] = useState<Viewer>({ status: "loading" });

  useEffect(() => setViewer(readViewer()), []);

  const client = useMemo<AuthClient>(() => {
    async function call(action: string, payload: object, redirectTo?: string): Promise<AuthOutcome> {
      let res: Response;
      try {
        res = await fetch(`${STUB_ENDPOINT}/${action}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch (err) {
        return { status: "failed", failure: describeAuthError(err) };
      }
      const body = (await res.json().catch(() => null)) as
        | { status?: string; user?: StubUser; url?: string; errors?: unknown }
        | null;
      if (!res.ok) {
        const notConfigured = res.status === 404 || !body;
        return {
          status: "failed",
          failure: describeAuthError(notConfigured ? { code: "auth_not_configured" } : body),
        };
      }
      switch (body?.status) {
        case "complete": {
          const name = body.user?.first_name || body.user?.email?.split("@")[0] || "Learner";
          try {
            sessionStorage.setItem(STUB_USER_KEY, JSON.stringify({ name }));
          } catch {
            /* storage unavailable: viewer stays guest */
          }
          setViewer({ status: "signed_in", name });
          if (redirectTo) router.push(redirectTo);
          return { status: "complete" };
        }
        case "redirecting":
          if (body.url) window.location.assign(body.url);
          return { status: "redirecting" };
        case "needs_email_code":
          return { status: "needs_email_code" };
        case "email_link_sent":
          return { status: "email_link_sent" };
        default:
          return { status: "failed", failure: describeAuthError(body) };
      }
    }

    return {
      password: (mode, { email, password }, redirectTo) => call("password", { mode, email, password }, redirectTo),
      verifyEmailCode: (code, redirectTo) => call("verify-email-code", { code }, redirectTo),
      emailLink: async (mode, email, redirectTo, onSent) => {
        const outcome = await call("email-link", { mode, email }, redirectTo);
        if (outcome.status === "email_link_sent") onSent();
        return outcome;
      },
      oauth: (mode, provider, redirectTo) => call("oauth", { mode, provider, redirectTo }, redirectTo),
      ticket: (ticket, password, redirectTo) => call("ticket", { ticket, password }, redirectTo),
    };
  }, [router]);

  const value = useMemo(() => ({ client, viewer }), [client, viewer]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
