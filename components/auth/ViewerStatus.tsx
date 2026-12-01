"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { useViewer } from "./AuthContext";

/** Signed-in learner's name ("Signed in as Ada"); nothing otherwise. */
export function ViewerName({ className }: { className?: string }) {
  const viewer = useViewer();
  if (viewer.status !== "signed_in") return null;
  return (
    <p className={cn("max-w-[10rem] truncate text-sm text-ink-2", className)} title={viewer.name}>
      <span className="sr-only">Signed in as </span>
      {viewer.name}
    </p>
  );
}

/** Nav account slot: the learner's name when signed in, else a Sign in link. */
export function NavAccount() {
  const viewer = useViewer();
  if (viewer.status === "signed_in") return <ViewerName className="px-2.5" />;
  return (
    <Link
      href="/sign-in"
      className="hit-44 rounded-full px-2.5 py-2 text-sm whitespace-nowrap text-ink-2 transition-colors duration-150 hover:text-ink"
    >
      Sign in
    </Link>
  );
}

/** Persistent notice shown only to guests (not while auth state is loading). */
export function GuestBanner() {
  const viewer = useViewer();
  if (viewer.status !== "guest") return null;
  return (
    <div className="flex min-w-0 items-center justify-center gap-x-3 gap-y-1 border-b border-[color-mix(in_oklab,var(--amber)_35%,transparent)] bg-[color-mix(in_oklab,var(--amber)_10%,transparent)] px-4 py-1.5 text-xs text-ink-2 max-[480px]:flex-wrap">
      <p>Guest preview — sign in to save progress</p>
      <Link href="/sign-in" className="hit-44 font-medium whitespace-nowrap text-blue underline-offset-4 hover:underline">
        Sign in
      </Link>
    </div>
  );
}
