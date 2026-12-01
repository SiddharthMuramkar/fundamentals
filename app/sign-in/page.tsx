import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm, type SignInNotice } from "@/components/auth/SignInForm";
import { SpecimenPanel } from "@/components/auth/SpecimenPanel";
import { BrandMark } from "@/components/site/BrandMark";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { SlideIndexProvider } from "@/components/ui";
import { safeRedirect } from "@/lib/auth/client";
import { SPECIMEN_INSIGHTS } from "@/lib/auth/specimen";
import { pickSlides } from "@/lib/slides/load";

export const metadata: Metadata = { title: "Sign in · Foundations of Finance" };

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function noticeFrom(sp: Search): SignInNotice {
  if (one(sp.sso) === "incomplete") return "sso_incomplete";
  const status = one(sp.__clerk_status);
  if (status === "verified") return "link_verified";
  if (status === "expired" || status === "failed") return "link_expired";
  return null;
}

/** /sign-in: Sign in (default) or Create account (?mode=create), plus the guest preview. */
export default async function SignInPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const mode = one(sp.mode) === "create" ? "create" : "sign_in";
  const slides = pickSlides({ refs: SPECIMEN_INSIGHTS.map((i) => i.slide) });

  return (
    <SlideIndexProvider slides={slides}>
      <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <main className="flex min-w-0 flex-col gap-8 px-4 py-5 sm:px-8 lg:px-12 xl:px-16">
          <header className="flex items-center gap-3">
            <span className="flex min-w-0 items-center gap-2.5 text-ink">
              <BrandMark />
              <span className="display hidden truncate text-[0.9375rem] font-semibold tracking-[-0.02em] min-[400px]:inline">
                Foundations of Finance
              </span>
            </span>
            <Link
              href="/"
              className="hit-44 ml-auto rounded-full px-2.5 py-2 text-sm whitespace-nowrap text-ink-2 transition-colors duration-150 hover:text-ink"
            >
              <span aria-hidden="true">← </span>Back to home
            </Link>
            <ThemeToggle />
          </header>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 max-lg:rounded-2xl max-lg:border max-lg:border-rule max-lg:bg-raised max-lg:p-5 sm:max-lg:p-8">
            <SignInForm
              initialMode={mode}
              redirectTo={safeRedirect(one(sp.redirect_url))}
              ticket={one(sp.__clerk_ticket) ?? null}
              notice={noticeFrom(sp)}
            />
            <p className="border-t border-rule pt-5 text-center text-sm text-ink-2">
              Just looking?{" "}
              <Link href="/lesson/7?guest=1" className="font-medium text-blue underline-offset-4 hover:underline">
                Continue as guest preview →
              </Link>
            </p>
          </div>
        </main>

        <SpecimenPanel />
      </div>
    </SlideIndexProvider>
  );
}
