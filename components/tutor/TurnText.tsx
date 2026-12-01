"use client";

import { CitationPill, Numerals } from "@/components/ui";
import type { Slide } from "@/lib/slides/parse";
import { parseTurnText } from "@/lib/tutor/turn-text";

/** Tutor Turn text with `[Slide N.M]` markers rendered as CitationPills. */
export function TurnText({
  text,
  onOpenSlide,
  anchor = "container",
}: {
  text: string;
  onOpenSlide?: (slide: Slide) => void;
  anchor?: "trigger" | "container";
}) {
  return (
    <>
      {parseTurnText(text).map((seg, i) =>
        seg.type === "text" ? <span key={i}>
          <Numerals>{seg.value}</Numerals>
        </span> : <CitationPill key={i} slide={seg.ref} onOpenSlide={onOpenSlide} anchor={anchor} />,
      )}
    </>
  );
}
