"use client";

import { UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";

/**
 * Nav auth controls. Client-side so public pages stay static and render
 * without the Clerk proxy (e2e runs with it disabled). "Sign in" shows until
 * Clerk confirms a session. Invite-only (ADR 0003): no sign-up control.
 */
export function AuthControls() {
  const { isLoaded, isSignedIn } = useAuth();
  if (isLoaded && isSignedIn) return <UserButton />;
  return (
    <Link
      href="/sign-in"
      className="rounded-full px-2.5 py-2 text-sm whitespace-nowrap text-ink-2 transition-colors duration-150 hover:text-ink"
    >
      Sign in
    </Link>
  );
}
