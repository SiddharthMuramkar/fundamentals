/**
 * `cash-flow-timeline` Widget: inputs → outputs, plus its schema and Presets.
 * Pure TS (ADR 0001). The stream is built from up to 3 parts (simple cash
 * flows and annuities, Slides 6.6 and 6.10); the compounding frequency control
 * (Slide 6.8) is folded in per spec #8. Every displayed number is computed here.
 */
import type { EnumField, ListField, NumberField, Preset } from "./schema";
import { annuityPv, effectiveAnnualRate, FREQUENCIES, presentValue, type DiscountedFlow, type Frequency } from "./time-value";

/** Last year the timeline draws. */
export const TIMELINE_MAX_YEAR = 30;
export const MAX_PARTS = 3;

export const PART_TYPES = ["simple", "annuity"] as const;
export type PartType = (typeof PART_TYPES)[number];

/** A simple cash flow (`amount` at year `start`; `n` ignored) or an annuity (`amount` each year for `n` years from `start`). */
export type CashFlowPart = { type: PartType; amount: number; start: number; n: number };

export type CashFlowTimelineInputs = {
  /** Stated annual discount rate, decimal. */
  r: number;
  frequency: Frequency;
  parts: CashFlowPart[];
};

export type CashFlowTimelineOutputs = {
  /** Effective annual rate for `r` at `frequency`. */
  ear: number;
  /** Every year from 1 to the last flow: future value (`amount`), discount factor, PV at Today. */
  flows: DiscountedFlow[];
  /** Sum of per-flow PVs. */
  total: number;
  /** Undiscounted sum of the flows. */
  nominal: number;
  /** Each part's PV by its shortcut formula. */
  parts: { pv: number; first: number; last: number }[];
  /** Sum of part shortcuts; equals `total` (Slide 6.10's point). */
  shortcut: number;
};

export const cashFlowTimelineSchema = {
  r: { type: "number", min: 0, max: 0.25, step: 0.0025, unit: "rate" },
  frequency: { type: "enum", options: FREQUENCIES },
  parts: {
    type: "list",
    maxItems: MAX_PARTS,
    item: {
      type: { type: "enum", options: PART_TYPES },
      amount: { type: "number", min: 0, max: 10000, step: 10, unit: "currency" },
      start: { type: "number", min: 1, max: TIMELINE_MAX_YEAR, step: 1, unit: "years" },
      n: { type: "number", min: 1, max: TIMELINE_MAX_YEAR, step: 1, unit: "years" },
    },
  },
} as const satisfies { r: NumberField; frequency: EnumField; parts: ListField };

/** Years a part pays in, clamped to the timeline. */
function span(part: CashFlowPart): { first: number; last: number } {
  const first = Math.min(Math.max(1, Math.round(part.start)), TIMELINE_MAX_YEAR);
  const n = part.type === "simple" ? 1 : Math.max(1, Math.round(part.n));
  return { first, last: Math.min(first + n - 1, TIMELINE_MAX_YEAR) };
}

export function cashFlowTimeline(inputs: CashFlowTimelineInputs): CashFlowTimelineOutputs {
  const { r, frequency } = inputs;
  const parts = inputs.parts.slice(0, MAX_PARTS);
  const ear = effectiveAnnualRate(r, frequency);
  const spans = parts.map(span);
  const horizon = Math.max(1, ...spans.map((s) => s.last));

  const amounts = new Array<number>(horizon).fill(0);
  parts.forEach((p, i) => {
    for (let t = spans[i].first; t <= spans[i].last; t++) amounts[t - 1] += p.amount;
  });
  const { flows, total } = presentValue(
    amounts.map((amount, i) => ({ t: i + 1, amount })),
    r,
    frequency,
  );

  // Shortcut per part, discounting by the effective annual rate: an annuity
  // starting at year s is worth PV(A, ear, n) one year before s.
  const partPvs = parts.map((p, i) => {
    const { first, last } = spans[i];
    const pv = annuityPv(p.amount, ear, last - first + 1) * Math.pow(1 + ear, -(first - 1));
    return { pv, first, last };
  });

  return {
    ear,
    flows,
    total,
    nominal: amounts.reduce((s, a) => s + a, 0),
    parts: partPvs,
    shortcut: partPvs.reduce((s, p) => s + p.pv, 0),
  };
}

/** Starting inputs: the Slide 6.4 timeline, $100 a year for 4 years, at an illustrative 10%. */
export const CASH_FLOW_TIMELINE_DEFAULTS: CashFlowTimelineInputs = {
  r: 0.1,
  frequency: "annual",
  parts: [{ type: "annuity", amount: 100, start: 1, n: 4 }],
};

type TimelineExpect = { total?: number; ear?: number; tolerance: number };

export const CASH_FLOW_TIMELINE_PRESETS = {
  /** No rate on the Slide: 10% is illustrative. */
  "6.4-timeline": {
    label: "$100 a year for 4 years",
    slide: "6.4",
    inputs: CASH_FLOW_TIMELINE_DEFAULTS,
    expect: { tolerance: 0 },
  },
  "6.10-annuity": {
    label: "$1,000 a year for 5 years",
    slide: "6.10",
    inputs: { r: 0.1, frequency: "annual", parts: [{ type: "annuity", amount: 1000, start: 1, n: 5 }] },
    expect: { total: 3791, tolerance: 1 },
  },
  "6.5-bond": {
    label: "Bond: coupons + face value",
    slide: "6.5",
    inputs: {
      r: 0.02,
      frequency: "annual",
      parts: [
        { type: "annuity", amount: 30, start: 1, n: 10 },
        { type: "simple", amount: 1000, start: 10, n: 1 },
      ],
    },
    expect: { total: 1089.83, tolerance: 0.01 },
  },
  "6.8-semiannual": {
    label: "10% compounded semi-annually",
    slide: "6.8",
    inputs: { ...CASH_FLOW_TIMELINE_DEFAULTS, frequency: "semiannual" },
    expect: { ear: 0.1025, tolerance: 0.00005 },
  },
} as const satisfies Record<string, Preset<CashFlowTimelineInputs, TimelineExpect>>;

export type CashFlowTimelinePresetId = keyof typeof CASH_FLOW_TIMELINE_PRESETS;

/** What `Load Damodaran's Example` loads. */
export const DAMODARAN_TIMELINE_PRESET: CashFlowTimelinePresetId = "6.10-annuity";

/** Explainable target ids (#3): catalog ids plus `stat:ear` for the frequency control. */
export const CASH_FLOW_TIMELINE_TARGETS = [
  "stat:sum",
  "stat:shortcut",
  "stat:ear",
  ...Array.from({ length: MAX_PARTS }, (_, i) => `part:${i}` as const),
  ...Array.from({ length: TIMELINE_MAX_YEAR }, (_, i) => `bar:t${i + 1}` as const),
] as const;
