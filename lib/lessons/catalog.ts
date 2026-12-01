import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { LESSON_META, type Category } from "./meta";

/*
 * Build-time Lesson catalog. Reads lessons/session-NN.yaml (server only:
 * call from Server Components / route handlers, then pass the plain data
 * to client components). Lesson Plans fail hard on malformed input.
 */

export const STEP_TYPES = ["hook", "concept", "interactive", "example", "quiz", "recap"] as const;
export type StepType = (typeof STEP_TYPES)[number];

export type Step = {
  id: string;
  title: string;
  type: StepType;
  /** Slide refs "N.M", always strings ("7.10" is not 7.1). */
  slides: string[];
  /** Widget id from the Lesson Plan; absent on Steps without one. */
  widget?: string;
};

export type Lesson = {
  lesson: number;
  title: string;
  steps: Step[];
  stepCount: number;
  /** Unique Widget tags in first-use order. */
  widgets: string[];
  /** Distinct Slide refs across all Steps. */
  slideCount: number;
  category: Category;
  hook: string;
};

const LESSONS_DIR = path.join(process.cwd(), "lessons");
const SLIDE_REF = /^\d+\.\d+$/;

function fail(file: string, msg: string): never {
  throw new Error(`Lesson Plan ${file}: ${msg}`);
}

function parseStep(raw: unknown, file: string, i: number): Step {
  const s = raw as Record<string, unknown>;
  const where = `step ${i + 1}`;
  if (typeof s?.id !== "string") fail(file, `${where} has no id`);
  if (typeof s.title !== "string") fail(file, `${where} (${s.id}) has no title`);
  if (!STEP_TYPES.includes(s.type as StepType)) fail(file, `${where} (${s.id}) has bad type ${String(s.type)}`);
  if (!Array.isArray(s.slides) || !s.slides.every((r) => typeof r === "string" && SLIDE_REF.test(r)))
    fail(file, `${where} (${s.id}) has bad slides`);
  const step: Step = { id: s.id, title: s.title, type: s.type as StepType, slides: s.slides as string[] };
  if (s.widget !== undefined) {
    if (typeof s.widget !== "string") fail(file, `${where} (${s.id}) has bad widget`);
    step.widget = s.widget;
  }
  return step;
}

function parseLessonPlan(text: string, file: string): Lesson {
  const doc = parse(text) as Record<string, unknown>;
  if (typeof doc?.lesson !== "number") fail(file, "missing lesson number");
  if (typeof doc.title !== "string") fail(file, "missing title");
  if (!Array.isArray(doc.steps) || doc.steps.length === 0) fail(file, "missing steps");
  const meta = LESSON_META[doc.lesson] ?? fail(file, `no hand-authored metadata for Lesson ${doc.lesson}`);
  const steps = doc.steps.map((s, i) => parseStep(s, file, i));
  return {
    lesson: doc.lesson,
    title: doc.title,
    steps,
    stepCount: steps.length,
    widgets: [...new Set(steps.flatMap((s) => (s.widget ? [s.widget] : [])))],
    slideCount: new Set(steps.flatMap((s) => s.slides)).size,
    category: meta.category,
    hook: meta.hook,
  };
}

let cache: Lesson[] | undefined;

/** All Lessons, ordered by Lesson number. */
export function loadLessonCatalog(): Lesson[] {
  if (cache) return cache;
  const files = readdirSync(LESSONS_DIR).filter((f) => /^session-\d{2}\.yaml$/.test(f));
  cache = files
    .map((f) => parseLessonPlan(readFileSync(path.join(LESSONS_DIR, f), "utf8"), f))
    .sort((a, b) => a.lesson - b.lesson);
  return cache;
}

export function getLesson(n: number): Lesson | undefined {
  return loadLessonCatalog().find((l) => l.lesson === n);
}
