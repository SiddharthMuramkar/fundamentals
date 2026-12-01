"use client";

import { useEffect, useRef } from "react";
import { Pill } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Step } from "@/lib/lessons/catalog";
import { STEP_TONE } from "@/lib/lessons/step-tone";

/** The Lesson Plan's Steps in order, current one highlighted. Scrolls sideways inside itself. */
export function StepRail({ steps, current }: { steps: Step[]; current: number }) {
  const listRef = useRef<HTMLOListElement>(null);

  // Keep the current Step visible as the Lesson advances (scroll the rail only, never the page).
  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !item) return;
    const left = item.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft || left + item.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = left - (list.clientWidth - item.offsetWidth) / 2;
    }
  }, [current]);

  return (
    <nav aria-label="Step rail" className="min-w-0 border-b border-rule">
      <ol ref={listRef} className="flex gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:thin] lg:px-6">
        {steps.map((s, i) => {
          const isCurrent = i === current;
          return (
            <li
              key={s.id}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex max-w-64 shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-sm",
                isCurrent
                  ? "border-blue bg-[color-mix(in_oklab,var(--blue)_14%,transparent)] text-ink"
                  : i < current
                    ? "border-rule text-ink-2"
                    : "border-rule text-muted",
              )}
            >
              <span className="num text-xs">{i + 1}</span>
              <span className="truncate">{s.title}</span>
              <Pill tone={STEP_TONE[s.type]} className="num shrink-0 px-2 py-0 text-[0.6875rem]">
                {s.type}
              </Pill>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
