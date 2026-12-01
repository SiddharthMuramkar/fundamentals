import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SsoCallback } from "@/components/auth/SsoCallback";
import { isClerkConfigured } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Signing you in · Foundations of Finance", robots: { index: false } };

/** OAuth return leg (Clerk only). */
export default function SsoCallbackPage() {
  if (!isClerkConfigured) redirect("/sign-in");
  return <SsoCallback />;
}
