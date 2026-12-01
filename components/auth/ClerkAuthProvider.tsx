"use client";

import { useSignIn, useSignUp, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useMemo, useRef, type ReactNode } from "react";
import type { AuthClient, AuthOutcome, Viewer } from "@/lib/auth/client";
import { describeAuthError } from "@/lib/auth/errors";
import { AuthContext } from "./AuthContext";

/*
 * Clerk adapter (@clerk/nextjs 7, SignInFuture/SignUpFuture API). Rendered
 * inside <ClerkProvider> only when NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is set.
 * Not exercised by Playwright (no keys in CI); the stub adapter is.
 */

const fail = (err: unknown): AuthOutcome => ({ status: "failed", failure: describeAuthError(err) });

/** Where an email link lands; the form reads `__clerk_status` there. */
const verificationUrl = () => `${window.location.origin}/sign-in`;

export function ClerkAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { isLoaded, isSignedIn, user } = useUser();

  // Methods resolve before React re-renders; read the live resources via refs.
  const live = useRef({ signIn, signUp });
  live.current = { signIn, signUp };
  /** Which flow the emailed code belongs to. */
  const pendingCode = useRef<"sign_up" | "sign_in_mfa">("sign_up");

  const client = useMemo<AuthClient>(() => {
    const navigateTo =
      (redirectTo: string) =>
      ({ session, decorateUrl }: { session?: { currentTask?: unknown } | null; decorateUrl: (u: string) => string }) => {
        if (session?.currentTask) return; // session tasks are not used by this app
        const url = decorateUrl(redirectTo);
        if (url.startsWith("http")) window.location.href = url;
        else router.push(url);
      };

    async function finishSignIn(redirectTo: string): Promise<AuthOutcome> {
      const si = live.current.signIn;
      if (si.status === "complete") {
        const { error } = await si.finalize({ navigate: navigateTo(redirectTo) });
        return error ? fail(error) : { status: "complete" };
      }
      if (si.status === "needs_client_trust" || si.status === "needs_second_factor") {
        const { error } = await si.mfa.sendEmailCode();
        if (error) return fail(error);
        pendingCode.current = "sign_in_mfa";
        return { status: "needs_email_code" };
      }
      return fail(null);
    }

    async function finishSignUp(redirectTo: string): Promise<AuthOutcome> {
      const su = live.current.signUp;
      if (su.status === "complete") {
        const { error } = await su.finalize({ navigate: navigateTo(redirectTo) });
        return error ? fail(error) : { status: "complete" };
      }
      return fail(null);
    }

    return {
      async password(mode, { email, password }, redirectTo) {
        if (mode === "sign_in") {
          const { error } = await live.current.signIn.password({ emailAddress: email, password });
          return error ? fail(error) : finishSignIn(redirectTo);
        }
        const su = live.current.signUp;
        const { error } = await su.password({ emailAddress: email, password });
        if (error) return fail(error);
        if (live.current.signUp.status === "complete") return finishSignUp(redirectTo);
        const sent = await live.current.signUp.verifications.sendEmailCode();
        if (sent.error) return fail(sent.error);
        pendingCode.current = "sign_up";
        return { status: "needs_email_code" };
      },

      async verifyEmailCode(code, redirectTo) {
        if (pendingCode.current === "sign_in_mfa") {
          const { error } = await live.current.signIn.mfa.verifyEmailCode({ code });
          return error ? fail(error) : finishSignIn(redirectTo);
        }
        const { error } = await live.current.signUp.verifications.verifyEmailCode({ code });
        return error ? fail(error) : finishSignUp(redirectTo);
      },

      async emailLink(mode, email, redirectTo, onSent) {
        if (mode === "sign_in") {
          const si = live.current.signIn;
          const sent = await si.emailLink.sendLink({ emailAddress: email, verificationUrl: verificationUrl() });
          if (sent.error) return fail(sent.error);
          onSent();
          const { error } = await live.current.signIn.emailLink.waitForVerification();
          if (error) return fail(error);
          if (live.current.signIn.firstFactorVerification.status === "expired") {
            return fail({ code: "verification_expired" });
          }
          return finishSignIn(redirectTo);
        }
        const created = await live.current.signUp.create({ emailAddress: email });
        if (created.error) return fail(created.error);
        const sent = await live.current.signUp.verifications.sendEmailLink({ verificationUrl: verificationUrl() });
        if (sent.error) return fail(sent.error);
        onSent();
        const { error } = await live.current.signUp.verifications.waitForEmailLinkVerification();
        return error ? fail(error) : finishSignUp(redirectTo);
      },

      async oauth(mode, provider, redirectTo) {
        const params = {
          strategy: `oauth_${provider}` as const,
          redirectCallbackUrl: "/sso-callback",
          redirectUrl: redirectTo,
        };
        const { error } =
          mode === "sign_in" ? await live.current.signIn.sso(params) : await live.current.signUp.sso(params);
        return error ? fail(error) : { status: "redirecting" };
      },

      async ticket(ticket, password, redirectTo) {
        const { error } = await live.current.signUp.ticket({ ticket });
        if (error) return fail(error);
        const su = live.current.signUp;
        if (su.status !== "complete" && password && su.missingFields.includes("password")) {
          const updated = await su.update({ password });
          if (updated.error) return fail(updated.error);
        }
        return finishSignUp(redirectTo);
      },
    };
  }, [router]);

  const viewer = useMemo<Viewer>(() => {
    if (!isLoaded) return { status: "loading" };
    if (!isSignedIn || !user) return { status: "guest" };
    const name =
      user.firstName || user.username || user.primaryEmailAddress?.emailAddress.split("@")[0] || "Learner";
    return { status: "signed_in", name };
  }, [isLoaded, isSignedIn, user]);

  const value = useMemo(() => ({ client, viewer }), [client, viewer]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
