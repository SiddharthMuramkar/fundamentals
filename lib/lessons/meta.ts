/**
 * Hand-authored front-end metadata: one record per Lesson. Everything else
 * about a Lesson (title, Steps, Widgets, Slides) comes from the Lesson Plan
 * YAMLs via the catalog loader and is never copied here.
 */

export const CATEGORIES = [
  "Business & Cash Flows",
  "Risk & Time Value",
  "Valuation",
  "Macro & Markets",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type LessonMeta = { category: Category; hook: string };

export const LESSON_META: Record<number, LessonMeta> = {
  1: { category: "Business & Cash Flows", hook: "Every business question, however qualitative, ends in cash flows." },
  2: { category: "Business & Cash Flows", hook: "The accounting balance sheet won't tell you what a business is worth." },
  3: { category: "Business & Cash Flows", hook: "Reported profit and cash in the bank are not the same thing." },
  4: { category: "Risk & Time Value", hook: "What would you pay to play a coin-flip game that never stops doubling?" },
  5: { category: "Risk & Time Value", hook: "Not all of a stock's risk deserves to be rewarded." },
  6: { category: "Risk & Time Value", hook: "Money now or more money later: what decides it?" },
  7: { category: "Valuation", hook: "Put a price on a promise, and see what that price depends on." },
  8: { category: "Valuation", hook: "Can a stock price be checked against the cash flows behind it?" },
  9: { category: "Valuation", hook: "Options are everywhere, and they have value even when unused." },
  10: { category: "Macro & Markets", hook: "How much inflation hides inside a long-run return." },
  11: { category: "Macro & Markets", hook: "Do central banks really set interest rates?" },
  12: { category: "Macro & Markets", hook: "Switching currency changes the numbers, not the value." },
};
