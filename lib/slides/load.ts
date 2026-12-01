import { readFileSync } from "node:fs";
import path from "node:path";
import { parseSlides, slideSession, type Slide, type SlideIndex } from "./parse";

/*
 * Build-time Slide index from process.cwd()/SLIDES.md. SERVER ONLY (node:fs):
 * call from Server Components, then pass a `pickSlides` subset to client
 * components (SlideIndexProvider).
 */

let cached: SlideIndex | null = null;

export function loadSlideIndex(): SlideIndex {
  cached ??= parseSlides(readFileSync(path.join(process.cwd(), "SLIDES.md"), "utf8"));
  return cached;
}

export function getSlide(ref: string): Slide | undefined {
  return loadSlideIndex()[ref];
}

/** A small subset for the client: a whole Session, or named refs (unknown refs throw). */
export function pickSlides(by: { session: number } | { refs: readonly string[] }): SlideIndex {
  const index = loadSlideIndex();
  if ("session" in by) {
    return Object.fromEntries(Object.entries(index).filter(([ref]) => slideSession(ref) === by.session));
  }
  return Object.fromEntries(
    by.refs.map((ref) => {
      const slide = index[ref];
      if (!slide) throw new Error(`Unknown Slide ${ref}`);
      return [ref, slide];
    }),
  );
}
