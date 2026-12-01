"use client";

import { Numerals } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Slide } from "@/lib/slides/parse";
import { TurnText } from "./TurnText";

/** One transcript line: a tutor Turn (streaming while text is "") or a learner chip. */
export type TranscriptEntry =
  | { kind: "tutor"; text: string; detour?: boolean }
  | { kind: "learner"; text: string; detour?: boolean };

/** Renders one entry. Learner chips sit right; Detour Turns get an amber rule and label. */
export function TranscriptItem({ item, onOpenSlide }: { item: TranscriptEntry; onOpenSlide?: (slide: Slide) => void }) {
  if (item.kind === "learner") {
    return (
      <p className="flex justify-end">
        <span
          className={cn(
            "rounded-full border px-3 py-1 text-sm",
            item.detour
              ? "border-[color-mix(in_oklab,var(--amber)_45%,transparent)] text-amber"
              : "border-[color-mix(in_oklab,var(--blue)_45%,transparent)] text-ink",
          )}
        >
          <Numerals>{item.text}</Numerals>
        </span>
      </p>
    );
  }
  return (
    <article
      aria-label={item.detour ? "Detour" : "Tutor turn"}
      aria-busy={item.text === "" || undefined}
      className={cn("text-[0.9375rem] leading-relaxed text-ink-2", item.detour && "border-l-2 border-amber pl-3")}
    >
      {item.detour ? <span className="mb-1 block text-xs tracking-[0.08em] text-amber uppercase">Detour</span> : null}
      {item.text === "" ? <span className="text-muted">…</span> : <TurnText text={item.text} onOpenSlide={onOpenSlide} />}
    </article>
  );
}
