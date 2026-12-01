import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

const ANCHORS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Widgets", href: "/#widgets" },
  { label: "Curriculum", href: "/#curriculum" },
] as const;

/** Sticky single-row site nav. */
export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-[color-mix(in_oklab,var(--paper)_88%,transparent)] backdrop-blur-md">
      <nav aria-label="Primary" className="container-page flex h-16 items-center gap-3 sm:gap-6">
        <Link
          href="/"
          aria-label="Foundations of Finance, home"
          className="flex min-w-0 items-center gap-2.5 text-ink"
        >
          <BrandMark />
          <span className="display hidden truncate text-[0.9375rem] font-semibold tracking-[-0.02em] min-[480px]:inline">
            Foundations of Finance
          </span>
        </Link>

        <ul className="ml-auto hidden items-center gap-1 md:flex lg:ml-8 lg:mr-auto">
          {ANCHORS.map((a) => (
            <li key={a.href}>
              <Link
                href={a.href}
                className="rounded-full px-3 py-2 text-sm text-ink-2 transition-colors duration-150 hover:text-ink"
              >
                {a.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
          <Link
            href="/sign-in"
            className="rounded-full px-2.5 py-2 text-sm whitespace-nowrap text-ink-2 transition-colors duration-150 hover:text-ink"
          >
            Sign in
          </Link>
          <ButtonLink href="/lesson/1" size="sm">
            Start Lesson 1
          </ButtonLink>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
