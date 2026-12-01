import { describe, expect, it } from "vitest";
import { getLesson, loadLessonCatalog } from "@/lib/lessons/catalog";
import { collapseStepTypes } from "@/lib/lessons/steps";

// Reference counts from spec #8 (derived from lessons/session-NN.yaml).
const STEP_COUNTS = [9, 10, 9, 10, 12, 12, 12, 11, 12, 11, 11, 11];

describe("loadLessonCatalog (Lesson Plan YAMLs -> typed catalog)", () => {
  const catalog = loadLessonCatalog();

  it("loads all 12 Lessons in order", () => {
    expect(catalog.map((l) => l.lesson)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it("reproduces the pinned Step counts (130 total)", () => {
    expect(catalog.map((l) => l.stepCount)).toEqual(STEP_COUNTS);
    expect(catalog.reduce((n, l) => n + l.stepCount, 0)).toBe(130);
  });

  it("reads Lesson 7's Steps in order with id, title, type, slides and widget", () => {
    const l7 = getLesson(7)!;
    expect(l7.title).toBe("Valuing a Contractual Claim (Bonds)");
    expect(l7.steps[0]).toEqual({
      id: "s07-promise",
      title: "What is a promise worth?",
      type: "hook",
      slides: ["7.1"],
    });
    expect(l7.steps[3]).toMatchObject({ id: "s07-ytm", type: "interactive", widget: "bond-pricer" });
    expect(l7.steps[8].slides).toEqual(["7.10", "7.11"]);
    expect(l7.steps.at(-1)!.type).toBe("recap");
  });

  it("lists unique Widget tags in first-use order", () => {
    expect(getLesson(7)!.widgets).toEqual(["bond-pricer", "quiz"]);
    expect(getLesson(6)!.widgets).toEqual(["cash-flow-timeline", "compounding-explorer", "quiz"]);
    expect(getLesson(9)!.widgets).toEqual([
      "payoff-diagram",
      "option-levers",
      "binomial-tree",
      "quiz",
      "black-scholes",
    ]);
  });

  it("counts distinct Slides referenced by a Lesson", () => {
    expect(getLesson(7)!.slideCount).toBe(12);
    expect(getLesson(11)!.slideCount).toBe(17);
  });

  it("attaches the hand-authored category and hook", () => {
    const cats = catalog.map((l) => l.category);
    expect(cats.slice(0, 3)).toEqual(Array(3).fill("Business & Cash Flows"));
    expect(cats.slice(3, 6)).toEqual(Array(3).fill("Risk & Time Value"));
    expect(cats.slice(6, 9)).toEqual(Array(3).fill("Valuation"));
    expect(cats.slice(9, 12)).toEqual(Array(3).fill("Macro & Markets"));
    for (const l of catalog) expect(l.hook.length).toBeGreaterThan(10);
  });

  it("returns undefined for a Lesson that does not exist", () => {
    expect(getLesson(13)).toBeUndefined();
  });
});

describe("collapseStepTypes (hero Step pills)", () => {
  it("collapses Lesson 7's consecutive Step types in order", () => {
    const groups = collapseStepTypes(getLesson(7)!.steps);
    expect(groups.map((g) => g.type)).toEqual([
      "hook", "concept", "example", "interactive", "quiz", "concept", "example", "concept", "quiz", "recap",
    ]);
    expect(groups[3].stepIds).toEqual(["s07-ytm", "s07-convexity", "s07-propositions"]);
  });
});
