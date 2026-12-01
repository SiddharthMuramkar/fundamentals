import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { isClerkConfigured } from "@/lib/auth/config";
import { ClerkAuthProvider } from "./ClerkAuthProvider";
import { StubAuthProvider } from "./StubAuthProvider";

/**
 * Picks the auth adapter at build time: Clerk when its publishable key is set,
 * otherwise the network stub (so `next build` and Playwright need no secrets).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!isClerkConfigured) return <StubAuthProvider>{children}</StubAuthProvider>;
  return (
    <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-in?mode=create">
      <ClerkAuthProvider>{children}</ClerkAuthProvider>
    </ClerkProvider>
  );
}
