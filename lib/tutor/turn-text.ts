/*
 * Turn text carries Citations inline as `[Slide N.M]` markers. The UI renders
 * each marker as a CitationPill; `citations` on a TutorTurn lists them.
 */

export type TurnSegment = { type: "text"; value: string } | { type: "cite"; ref: string };

const CITE = /\[Slide (\d+\.\d+)\]/g;

export function parseTurnText(text: string): TurnSegment[] {
  const out: TurnSegment[] = [];
  let last = 0;
  for (const m of text.matchAll(CITE)) {
    if (m.index > last) out.push({ type: "text", value: text.slice(last, m.index) });
    out.push({ type: "cite", ref: m[1] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", value: text.slice(last) });
  return out;
}

/** Distinct Slide refs cited in `text`, in first-cited order. */
export function citationsIn(text: string): string[] {
  return [...new Set(Array.from(text.matchAll(CITE), (m) => m[1]))];
}
