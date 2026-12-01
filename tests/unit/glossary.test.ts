import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// GLOSSARY.md "avoid" words, checked over UI copy and code identifiers.
const ROOT = new URL("../../", import.meta.url).pathname;

function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((name) => {
    const rel = join(dir, name);
    if (statSync(join(ROOT, rel)).isDirectory()) return sources(rel);
    return /\.(tsx?|css)$/.test(name) ? [rel] : [];
  });
}

function hits(files: string[], pattern: RegExp) {
  return files.flatMap((f) =>
    readFileSync(join(ROOT, f), "utf8")
      .split("\n")
      .flatMap((line, i) => (pattern.test(line) ? [`${f}:${i + 1}: ${line.trim()}`] : [])),
  );
}

describe("glossary terms in code and copy", () => {
  it("the Lesson-screen right pane is the Stage: no canvas/board/panel in Lesson-screen, tutor or Stage code", () => {
    const files = ["components/lesson", "components/tutor", "lib/stage", "lib/tutor", "lib/lesson-screen", "app/lesson"].flatMap(sources);
    expect(files.length).toBeGreaterThan(0);
    expect(hits(files, /canvas|board(?!ing)|panel/i).filter((l) => !/keyboard|tabpanel/i.test(l))).toEqual([]);
  });

  it("no avoided synonyms anywhere in app/components/lib", () => {
    const files = ["app", "components", "lib"].flatMap(sources);
    // Tangent → Detour, gadget → Widget, footnote → Citation, syllabus → Lesson Plan, phase → Step.
    expect(hits(files, /\b(tangents?|gadgets?|footnotes?|syllabus|phases?)\b/i)).toEqual([]);
  });
});
