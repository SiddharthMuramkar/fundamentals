import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  /** Title in the window's top bar, e.g. "Lesson 7 · Valuing a Contractual Claim (Bonds)". */
  title: ReactNode;
  /** Right side of the top bar (Step pills, controls). */
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Product-window chrome: a top bar with window dots, a title and an optional toolbar. */
export function Frame({ title, toolbar, children, className }: Props) {
  return (
    <div className={cn("min-w-0 overflow-hidden rounded-2xl border border-line bg-frame", className)}>
      <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule px-4 py-2">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
        </span>
        <div className="min-w-0 flex-1 truncate text-sm text-ink-2">{title}</div>
        {toolbar ? <div className="flex min-w-0 flex-wrap items-center gap-1.5">{toolbar}</div> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
