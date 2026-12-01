/*
 * Turn text carries Citations inline as `[Slide N.M]` markers. The UI renders
 * each marker as a CitationPill; `citations` on a TutorTurn lists them.
 */

import type { SlideRef } from "@/lib/slides/parse";

export type TurnSegment = { type: "text"; value: string } | { type: "cite"; ref: SlideRef };

/** The one `[Slide N.M]` marker pattern; group 1 is the Slide ref. */
const MARKER = String.raw`\[Slide (\d+\.\d+)\]`;
const CITE = new RegExp(MARKER, "g");
/** Streaming tokens: words with trailing whitespace; a marker (plus trailing punctuation) is one token. */
const TOKEN = new RegExp(String.raw`${MARKER}\S*\s*|\S+\s*|\s+`, "g");

export function parseTurnText(text: string): TurnSegment[] {
  const out: TurnSegment[] = [];
  let last = 0;
  for (const m of text.matchAll(CITE)) {
    if (m.index > last) out.push({ type: "text", value: text.slice(last, m.index) });
    out.push({ type: "cite", ref: m[1] as SlideRef });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", value: text.slice(last) });
  return out;
}

/** Distinct Slide refs cited in `text`, in first-cited order. */
export function citationsIn(text: string): SlideRef[] {
  return [...new Set(Array.from(text.matchAll(CITE), (m) => m[1] as SlideRef))];
}

/** Screen-reader text for a finished Turn: Citation markers read as "Slide 7.5". */
export function spokenTurnText(text: string): string {
  return text.replace(CITE, "Slide $1");
}

/** Streaming chunks of `text`, so a `[Slide N.M]` marker never streams half-drawn. */
export function turnTextTokens(text: string): string[] {
  return text.match(TOKEN) ?? [""];
}
