/*
 * Slide index: SLIDES.md -> `N.M -> {title, excerpt}`. Pure and client-safe;
 * the fs loader lives in ./load.ts (server only). Excerpts are verbatim
 * Markdown so Citations show course text exactly.
 */

/** A Slide ref "N.M", always a string ("7.10" is not 7.1). */
export type SlideRef = `${number}.${number}`;

export type Slide = {
  ref: SlideRef;
  title: string;
  /** Verbatim Markdown body, trimmed. */
  excerpt: string;
};

export type SlideIndex = Record<string, Slide>;

const SLIDE_HEADING = /^### (\d+\.\d+) (.+)$/;
const BLOCK_END = /^(##\s|<a id=|---\s*$)/;

export function parseSlides(markdown: string): SlideIndex {
  const index: SlideIndex = {};
  let current: { ref: SlideRef; title: string; lines: string[] } | null = null;
  const flush = () => {
    if (current) index[current.ref] = { ref: current.ref, title: current.title, excerpt: current.lines.join("\n").trim() };
    current = null;
  };
  for (const line of markdown.split(/\r?\n/)) {
    const m = SLIDE_HEADING.exec(line);
    if (m) {
      flush();
      current = { ref: m[1] as SlideRef, title: m[2].trim(), lines: [] };
    } else if (BLOCK_END.test(line)) {
      flush();
    } else if (current) {
      current.lines.push(line);
    }
  }
  flush();
  return index;
}

/** Session number of a Slide ref: "7.10" -> 7. */
export function slideSession(ref: string): number {
  return Number(ref.split(".")[0]);
}
