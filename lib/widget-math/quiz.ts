/**
 * Quiz grading, shared by the client demo and (later) the server grading
 * hint (docs/spec/tutor-turn-pipeline.md, "Grading hint").
 */

import { bondPrice } from "./bond";
import type { SlideRef } from "@/lib/slides/parse";
import type { Preset } from "./schema";

/** Multiple choice: exact option-id match. */
export function gradeMc(answer: string, key: string): boolean {
  return answer === key;
}

/** Numeric key: the answer and its ± tolerance (default: see `numericTolerance`). */
export type NumericKey = { value: number; tol?: number };

export type NumericGrade = { correct: boolean; got: number | null; value: number; tol: number };

/** Default tolerance from the Widget catalog: max(0.5% relative, 0.005 absolute). */
export function numericTolerance(key: NumericKey): number {
  return key.tol ?? Math.max(0.005 * Math.abs(key.value), 0.005);
}

/** "$1,089.83" → 1089.83; blanks and non-numbers → null. */
export function parseNumericAnswer(answer: string | number): number | null {
  if (typeof answer === "number") return Number.isFinite(answer) ? answer : null;
  const cleaned = answer.replace(/[$,\s]/g, "");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** Numeric: correct when |answer − key| ≤ tol (inclusive, float-safe). */
export function gradeNumeric(answer: string | number, key: NumericKey): NumericGrade {
  const tol = numericTolerance(key);
  const got = parseNumericAnswer(answer);
  const correct = got !== null && Math.abs(got - key.value) <= tol * (1 + 1e-9) + 1e-12;
  return { correct, got, value: key.value, tol };
}

/*
 * Questions follow the Widget catalog (`quiz` props). `key` is server-held in
 * production and stripped before the client sees it; the scripted demo keeps
 * it client-side so feedback is instant.
 */
export type QuizOption = { id: string; label: string };
type QuestionBase = {
  id: string;
  prompt: string;
  /** Slide ref the worked answer cites, e.g. "7.6". */
  slide?: SlideRef;
  /** Worked answer shown by `Explain this` after grading. */
  explanation?: string;
  /** Short name for learner chips ("▸ Explain this: <label>"). */
  label?: string;
};
export type McQuestion = QuestionBase & { kind: "mc"; options: readonly QuizOption[]; key: string };
export type NumericQuestion = QuestionBase & { kind: "numeric"; unit?: "currency" | "rate"; key: NumericKey };
export type FreeQuestion = QuestionBase & { kind: "free" };
export type QuizQuestion = McQuestion | NumericQuestion | FreeQuestion;

/** `submit_quiz` answers: question id → option id, number or typed text. */
export type QuizAnswers = Partial<Record<string, string | number>>;

export type QuestionResult =
  | { id: string; kind: "mc"; status: "correct" | "incorrect"; answer: string; key: string }
  | ({ id: string; kind: "numeric"; status: "correct" | "incorrect" } & NumericGrade)
  | { id: string; kind: "free"; status: "ungraded"; answer: string };

export type QuizGrade = {
  results: QuestionResult[];
  /** Auto-graded questions answered correctly. */
  correct: number;
  /** Auto-graded (mc + numeric) questions; free text is the tutor's call. */
  graded: number;
  allCorrect: boolean;
};

const status = (ok: boolean): "correct" | "incorrect" => (ok ? "correct" : "incorrect");

export function gradeQuiz(questions: readonly QuizQuestion[], answers: QuizAnswers): QuizGrade {
  const results = questions.map((q): QuestionResult => {
    const answer = answers[q.id];
    switch (q.kind) {
      case "mc": {
        const a = answer === undefined ? "" : String(answer);
        return { id: q.id, kind: "mc", status: status(gradeMc(a, q.key)), answer: a, key: q.key };
      }
      case "numeric": {
        const g = gradeNumeric(answer ?? "", q.key);
        return { id: q.id, kind: "numeric", status: status(g.correct), ...g };
      }
      case "free":
        return { id: q.id, kind: "free", status: "ungraded", answer: answer === undefined ? "" : String(answer) };
    }
  });
  const graded = results.filter((r) => r.status !== "ungraded").length;
  const correct = results.filter((r) => r.status === "correct").length;
  return { results, correct, graded, allCorrect: correct === graded };
}

/** Prints a number without float noise (0.30000000000000004 → 0.3). */
const num = (n: number) => String(Number(n.toPrecision(12)));

/**
 * The line the server appends to the learner message on `submit_quiz`
 * (docs/spec/tutor-turn-pipeline.md, "Grading hint").
 */
export function gradingHint(grade: QuizGrade, at: { quizId: string; scored: boolean; firstSubmit: boolean }): string {
  const parts = grade.results.map((r) => {
    if (r.kind === "free") return `${r.id} free-text — you grade`;
    const mark = r.status === "correct" ? "✓" : "✗";
    if (r.kind === "mc") return `${r.id} ${mark} (mc ${r.answer || "blank"}${r.status === "correct" ? "" : `, key ${r.key}`})`;
    return `${r.id} ${mark} (got ${r.got === null ? "blank" : num(r.got)}, key ${num(r.value)}±${num(r.tol)})`;
  });
  const head = `quiz ${at.quizId}, ${at.scored ? "scored" : "practice"}, ${at.firstSubmit ? "first submit" : "resubmit"}`;
  return `Grading hint (server, ${head}): ${parts.join("; ")}`;
}

/* ---------- `quiz` Widget ---------- */

/** Tutor-owned props (catalog): the questions, and whether this check counts toward mastery. */
export type QuizProps = { quizId: string; questions: readonly QuizQuestion[]; scored: boolean };

/**
 * Learner-owned inputs: one answer per question id (option id or typed number
 * text; "" = blank), plus `submitted: "yes"` once the learner submits. The
 * grade shows only while `submitted` is "yes", so a host replaying inputs
 * reproduces the feedback; editing an answer sets it back to "no" (explicitly,
 * since hosts merge input patches). `submitted` is a reserved key, never a
 * question id.
 */
export type QuizInputs = Record<string, string> & { submitted?: "yes" | "no" };

/** The inputs after Submit quiz: the same answers, marked submitted. */
export function quizSubmitted(inputs: QuizInputs): QuizInputs {
  return { ...inputs, submitted: "yes" };
}

/** The inputs after the learner answers `questionId`: any previous submit no longer applies. */
export function quizAnswered(inputs: QuizInputs, questionId: string, answer: string): QuizInputs {
  return { ...inputs, [questionId]: answer, submitted: "no" };
}

/** The grade the Widget shows: null until the inputs record a submit. */
export function quizGrade(questions: readonly QuizQuestion[], inputs: QuizInputs): QuizGrade | null {
  if (inputs.submitted !== "yes") return null;
  const { submitted: _, ...answers } = inputs;
  return gradeQuiz(questions, answers);
}

/** Slide 7.10's BBB bond: 3% coupon, 10 years, 2.5% risk-free + 1.75% spread (computed, not copied). */
const BBB_PRICE = bondPrice({ coupon: 0.03, face: 1000, maturity: 10, yield: 0.025 + 0.0175 });

/** Lesson 7 Step `s07-quiz-pricing`: one ranking item, one pricing calculation. */
export const LESSON_07_PRICING_QUIZ = {
  quizId: "s07-quiz-pricing",
  scored: false,
  questions: [
    {
      id: "q1",
      kind: "mc",
      prompt:
        "Three bonds are priced at 2.5%: a 5-year 3% coupon, a 30-year 6% coupon and a 30-year 3% coupon. Rates jump 1%. Rank them from the biggest price drop to the smallest.",
      options: [
        { id: "a", label: "30-year 3% → 30-year 6% → 5-year 3%" },
        { id: "b", label: "30-year 6% → 30-year 3% → 5-year 3%" },
        { id: "c", label: "5-year 3% → 30-year 3% → 30-year 6%" },
        { id: "d", label: "30-year 3% → 5-year 3% → 30-year 6%" },
      ],
      key: "a",
      slide: "7.6",
      explanation:
        "Longer maturity means more sensitivity (Proposition 1), so both 30-year bonds fall more than the 5-year. Between the two, the lower coupon pays more of its value later, so the 3% coupon falls most (Proposition 2, Slide 7.7).",
    },
    {
      id: "q2",
      kind: "numeric",
      unit: "currency",
      prompt:
        "Price Damodaran's BBB bond: 3% annual coupon, 10 years, $1,000 face, risk-free rate 2.5% plus a 1.75% default spread. Answer to the nearest cent.",
      key: { value: BBB_PRICE, tol: 0.5 },
      slide: "7.10",
      explanation:
        "Discount the promised cash flows at the default-adjusted rate 2.5% + 1.75% = 4.25%: 30 × PV(A, 10, 4.25%) + 1,000 / 1.0425^10.",
    },
  ],
} as const satisfies QuizProps;

export const QUIZ_DEFAULTS: QuizInputs = { q1: "", q2: "", submitted: "no" };

/** Slide 7.9's 2015 BB+ spread (2.75%) on the same 3% 10-year bond: a rating lookup, then pricing. */
const BB_PLUS_PRICE = bondPrice({ coupon: 0.03, face: 1000, maturity: 10, yield: 0.025 + 0.0275 });

/** Lesson 7 Step `s07-quiz-default`: one risky-bond pricing item with a rating lookup, one on floaters. */
export const LESSON_07_DEFAULT_QUIZ = {
  quizId: "s07-quiz-default",
  scored: false,
  questions: [
    {
      id: "q1",
      kind: "numeric",
      unit: "currency",
      label: "BB+ bond price",
      prompt:
        "The 3% annual coupon, 10-year, $1,000 bond is downgraded to BB+. Using a 2.5% risk-free rate and the 2015 default spread for BB+ from Slide 7.9, what is it worth? Answer to the nearest cent.",
      key: { value: BB_PLUS_PRICE, tol: 0.5 },
      slide: "7.9",
      explanation:
        "Slide 7.9 puts the 2015 BB+ spread at 2.75%, so discount at 2.5% + 2.75% = 5.25%: 30 × PV(A, 10, 5.25%) + 1,000 / 1.0525^10. The market rate never moved; the downgrade alone cut the price (Slide 7.11).",
    },
    {
      id: "q2",
      kind: "mc",
      label: "floating rate bonds",
      prompt: "A floating rate bond resets its coupon to the market interest rate every period. Why should it trade at par?",
      options: [
        { id: "a", label: "Its coupon always matches the rate it is discounted at" },
        { id: "b", label: "It can never default" },
        { id: "c", label: "Its maturity is always short" },
        { id: "d", label: "Its price is fixed in the contract" },
      ],
      key: "a",
      slide: "7.12",
      explanation:
        "Each reset pays exactly the market rate, so discounting the promised cash flows at that rate gives back the face value. Imperfect resets still keep it much closer to par than a fixed-rate bond (Slide 7.12).",
    },
  ],
} as const satisfies QuizProps;

export const QUIZ_PRESETS = {
  /** Damodaran's own answers: the ranking from Slides 7.6–7.7 and the price Slide 7.10 states. */
  "7.10-worked": {
    label: "Damodaran's worked answers",
    slide: "7.10",
    inputs: { q1: "a", q2: "899.87" },
    expect: { correct: 2 },
  },
} as const satisfies Record<string, Preset<QuizInputs, { correct: number }>>;

export type QuizPresetId = keyof typeof QUIZ_PRESETS;

/** What `Load Damodaran's Example` loads. */
export const DAMODARAN_QUIZ_PRESET: QuizPresetId = "7.10-worked";

/** Explainable targets (catalog `question:<id>`, available only after grading). */
export const QUIZ_TARGETS = LESSON_07_PRICING_QUIZ.questions.map((q) => `question:${q.id}` as const);

export const QUIZ_TARGET_LABELS: Record<string, string> = { "question:q1": "rate-sensitivity ranking", "question:q2": "BBB bond price" };

/** Widget Snapshot readout names. */
export const QUIZ_INPUT_LABELS: Record<string, string> = { q1: "ranking", q2: "BBB price", submitted: "submitted" };
