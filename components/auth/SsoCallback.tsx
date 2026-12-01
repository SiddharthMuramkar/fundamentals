"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

export function SsoCallback() {
  const router = useRouter();
  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6 text-sm text-muted">
      <p role="status">Signing you in…</p>
      <HandleSSOCallback
        navigateToApp={({ session, decorateUrl }) => {
          if (session?.currentTask) return;
          const url = decorateUrl("/lesson/7");
          if (url.startsWith("http")) window.location.href = url;
          else router.push(url);
        }}
        navigateToSignIn={() => router.push("/sign-in")}
        // Invite-only mode: an OAuth account that would need a new sign-up lands here.
        navigateToSignUp={() => router.push("/sign-in?mode=create&sso=incomplete")}
      />
    </main>
  );
}
