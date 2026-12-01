import { describe, expect, it } from "vitest";
import {
  DAMODARAN_QUIZ_PRESET,
  gradeMc,
  gradeNumeric,
  gradeQuiz,
  gradingHint,
  LESSON_07_PRICING_QUIZ,
  QUIZ_DEFAULTS,
  QUIZ_PRESETS,
  QUIZ_TARGETS,
  quizAnswered,
  quizGrade,
  quizSubmitted,
  rateShock,
  type QuizQuestion,
} from "@/lib/widget-math";

const q7a: QuizQuestion[] = [
  { id: "q1", kind: "mc", prompt: "Pick one", options: [{ id: "a", label: "A" }, { id: "b", label: "B" }], key: "b" },
  { id: "q2", kind: "numeric", prompt: "Rate?", key: { value: 0.0631, tol: 0.0003 } },
  { id: "q3", kind: "free", prompt: "Why?" },
];

describe("quiz grading: whole quiz", () => {
  it("grades each question by kind and counts the auto-graded ones", () => {
    const grade = gradeQuiz(q7a, { q1: "b", q2: "0.06", q3: "because" });
    expect(grade.results.map((r) => [r.id, r.status])).toEqual([
      ["q1", "correct"],
      ["q2", "incorrect"],
      ["q3", "ungraded"],
    ]);
    expect(grade).toMatchObject({ correct: 1, graded: 2, allCorrect: false });
  });

  it("treats a missing answer as incorrect", () => {
    expect(gradeQuiz(q7a, {}).results.map((r) => r.status)).toEqual(["incorrect", "incorrect", "ungraded"]);
  });

  it("is allCorrect when every auto-graded question is right", () => {
    expect(gradeQuiz(q7a, { q1: "b", q2: 0.0632 })).toMatchObject({ correct: 2, graded: 2, allCorrect: true });
  });

  it("writes the server grading hint line (docs/spec/tutor-turn-pipeline.md)", () => {
    const grade = gradeQuiz(q7a, { q1: "b", q2: 0.06, q3: "x" });
    expect(gradingHint(grade, { quizId: "q-7a", scored: true, firstSubmit: true })).toBe(
      "Grading hint (server, quiz q-7a, scored, first submit): q1 ✓ (mc b); q2 ✗ (got 0.06, key 0.0631±0.0003); q3 free-text — you grade",
    );
  });
});

describe("quiz grading: multiple choice", () => {
  it("is correct only on an exact option-id match", () => {
    expect(gradeMc("b", "b")).toBe(true);
    expect(gradeMc("a", "b")).toBe(false);
    expect(gradeMc("B", "b")).toBe(false);
    expect(gradeMc("", "b")).toBe(false);
  });
});

describe("quiz grading: numeric tolerance", () => {
  it("accepts answers within an explicit tolerance (spec hint: key 0.0631±0.0003)", () => {
    const key = { value: 0.0631, tol: 0.0003 };
    expect(gradeNumeric(0.0633, key)).toMatchObject({ correct: true, got: 0.0633, value: 0.0631, tol: 0.0003 });
    expect(gradeNumeric(0.0628, key).correct).toBe(true);
    expect(gradeNumeric(0.06, key).correct).toBe(false);
    expect(gradeNumeric(0.0635, key).correct).toBe(false);
  });

  it("defaults to max(0.5% relative, 0.005 absolute)", () => {
    // $899.86: 0.5% relative = $4.4993
    const bbb = gradeNumeric(904.3, { value: 899.86 });
    expect(bbb.correct).toBe(true);
    expect(bbb.tol).toBeCloseTo(4.4993, 10);
    expect(gradeNumeric(904.4, { value: 899.86 }).correct).toBe(false);
    // 0.04: 0.5% relative is 0.0002, so the 0.005 absolute floor applies
    expect(gradeNumeric(0.044, { value: 0.04 })).toMatchObject({ correct: true, tol: 0.005 });
    expect(gradeNumeric(0.045, { value: 0.04 }).correct).toBe(true); // boundary is inclusive
    expect(gradeNumeric(0.046, { value: 0.04 }).correct).toBe(false);
  });

  it("reads typed answers like \"$899.87\" or \"1,089.83\"; non-numbers are wrong", () => {
    expect(gradeNumeric("$899.87", { value: 899.86, tol: 0.5 })).toMatchObject({ correct: true, got: 899.87 });
    expect(gradeNumeric(" 1,089.83 ", { value: 1089.83, tol: 0.01 }).correct).toBe(true);
    expect(gradeNumeric("abc", { value: 1, tol: 1 })).toMatchObject({ correct: false, got: null });
    expect(gradeNumeric("", { value: 0, tol: 1 })).toMatchObject({ correct: false, got: null });
  });
});

describe("quiz Widget: Lesson 7 pricing check (s07-quiz-pricing)", () => {
  const [ranking, pricing] = LESSON_07_PRICING_QUIZ.questions;

  it("keys the ranking item to Propositions 1 and 2: longest, lowest-coupon bond falls most", () => {
    expect(ranking.kind).toBe("mc");
    if (ranking.kind !== "mc") return;
    const key = ranking.options.find((o) => o.id === ranking.key);
    expect(key?.label).toBe("30-year 3% → 30-year 6% → 5-year 3%");
    // Independent check with the bond math at Slide 7.5's 2.5% base, rates +1%.
    const drop = (maturity: number, coupon: number) =>
      rateShock({ face: 1000, maturity, coupon, yield: 0.025, shock: 0.01 }).ratesUp.pctChange;
    expect(drop(30, 0.03)).toBeLessThan(drop(30, 0.06));
    expect(drop(30, 0.06)).toBeLessThan(drop(5, 0.03));
  });

  it("keys the pricing item to the computed Slide 7.10 BBB price, within ±0.01 of $899.87", () => {
    expect(pricing.kind).toBe("numeric");
    if (pricing.kind !== "numeric") return;
    expect(Math.abs(pricing.key.value - 899.87)).toBeLessThanOrEqual(0.01);
  });

  it("starts blank and grades blank answers wrong", () => {
    expect(gradeQuiz(LESSON_07_PRICING_QUIZ.questions, QUIZ_DEFAULTS)).toMatchObject({ correct: 0, graded: 2 });
  });

  it("golden: Damodaran's worked answers (the Slides' own figures) all grade correct", () => {
    for (const preset of Object.values(QUIZ_PRESETS)) {
      expect(gradeQuiz(LESSON_07_PRICING_QUIZ.questions, preset.inputs).correct).toBe(preset.expect.correct);
    }
    expect(QUIZ_PRESETS[DAMODARAN_QUIZ_PRESET].inputs).toEqual({ q1: "a", q2: "899.87" });
  });

  it("is right inside the $0.50 tolerance and wrong outside it", () => {
    const grade = (a: Record<string, string>) => gradeQuiz(LESSON_07_PRICING_QUIZ.questions, a).results;
    expect(grade({ q1: "a", q2: "899.40" })[1].status).toBe("correct");
    expect(grade({ q1: "a", q2: "899.30" })[1].status).toBe("incorrect");
    expect(grade({ q1: "b", q2: "899.87" })[0].status).toBe("incorrect");
  });

  it("declares one explainable target per question", () => {
    expect(QUIZ_TARGETS).toEqual(["question:q1", "question:q2"]);
  });
});

describe("quiz Widget: feedback is a pure function of inputs", () => {
  const questions = LESSON_07_PRICING_QUIZ.questions;

  it("shows no grade until the inputs record a submit", () => {
    expect(quizGrade(questions, { q1: "a", q2: "899.87" })).toBeNull();
  });

  it("replaying submitted inputs reproduces the grade", () => {
    const submitted = quizSubmitted({ q1: "a", q2: "899.30" });
    expect(quizGrade(questions, submitted)).toMatchObject({ correct: 1, graded: 2 });
    expect(quizGrade(questions, JSON.parse(JSON.stringify(submitted)))).toMatchObject({ correct: 1, graded: 2 });
  });

  it("editing an answer after submitting clears the stale grade", () => {
    const edited = quizAnswered(quizSubmitted({ q1: "b", q2: "899.87" }), "q1", "a");
    expect(edited).toMatchObject({ q1: "a", q2: "899.87", submitted: "no" });
    expect(quizGrade(questions, edited)).toBeNull();
  });
});
