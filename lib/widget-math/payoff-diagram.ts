/**
 * `payoff-diagram` Widget: inputs → outputs, schema and Presets. Pure TS (ADR 0001).
 * Catalog inputs (`type`, `strike`, `premium`, `priceAtExpiry`) plus spec #8's
 * Buyer/Seller toggle (`position`).
 */
import {
  optionBreakEven,
  optionMaxGainLoss,
  optionPayoff,
  optionPnl,
  type OptionPosition,
  type OptionType,
} from "./options";
import type { EnumField, NumberField, Preset } from "./schema";

export type PayoffDiagramInputs = {
  type: OptionType;
  position: OptionPosition;
  strike: number;
  premium: number;
  /** S_T, the underlying's price at expiry. */
  priceAtExpiry: number;
};

export type PayoffOutcome = "gain" | "loss" | "breakeven";

export type PayoffDiagramOutputs = {
  /** Gross payoff to the holder at S_T. */
  payoff: number;
  /** P&L net of premium from the chosen side. */
  pnl: number;
  breakEven: number;
  /** `Infinity` where unbounded. */
  maxGain: number;
  /** Positive amount; `Infinity` where unbounded. */
  maxLoss: number;
  outcome: PayoffOutcome;
};

export const payoffDiagramSchema = {
  type: { type: "enum", options: ["call", "put"] },
  position: { type: "enum", options: ["buyer", "seller"] },
  strike: { type: "number", min: 1, max: 200, step: 1, unit: "currency" },
  premium: { type: "number", min: 0, max: 50, step: 0.5, unit: "currency" },
  priceAtExpiry: { type: "number", min: 0, max: 300, step: 1, unit: "currency" },
} as const satisfies { [K in keyof PayoffDiagramInputs]: NumberField | EnumField };

export function payoffDiagram(inputs: PayoffDiagramInputs): PayoffDiagramOutputs {
  const pnl = optionPnl(inputs);
  return {
    payoff: optionPayoff(inputs),
    pnl,
    breakEven: optionBreakEven(inputs),
    ...optionMaxGainLoss(inputs),
    outcome: pnl > 0 ? "gain" : pnl < 0 ? "loss" : "breakeven",
  };
}

/** Starting inputs: a long call held to expiry right at the strike (a loss of the premium). */
export const PAYOFF_DIAGRAM_DEFAULTS: PayoffDiagramInputs = {
  type: "call",
  position: "buyer",
  strike: 100,
  premium: 10,
  priceAtExpiry: 100,
};

/**
 * Slides 9.3 and 9.5 are diagrams without figures, so these Presets use
 * illustrative numbers; `expect` is worked by hand from the Slides' rules.
 */
export const PAYOFF_DIAGRAM_PRESETS = {
  "9.3-call": {
    label: "Buying a call",
    slide: "9.3",
    inputs: { type: "call", position: "buyer", strike: 50, premium: 5, priceAtExpiry: 70 },
    expect: { pnl: 15, breakEven: 55, maxLoss: 5 },
  },
  "9.5-put": {
    label: "Buying a put",
    slide: "9.5",
    inputs: { type: "put", position: "buyer", strike: 50, premium: 5, priceAtExpiry: 30 },
    expect: { pnl: 15, breakEven: 45, maxLoss: 5 },
  },
} as const satisfies Record<string, Preset<PayoffDiagramInputs, Partial<PayoffDiagramOutputs>>>;

export type PayoffDiagramPresetId = keyof typeof PAYOFF_DIAGRAM_PRESETS;

/** What `Load Damodaran's Example` loads. */
export const DAMODARAN_PAYOFF_PRESET: PayoffDiagramPresetId = "9.3-call";

/** Explainable target ids (#3): catalog ids plus the P&L and bound readouts. */
export const PAYOFF_DIAGRAM_TARGETS = [
  "point:current",
  "point:breakeven",
  "segment:floor",
  "curve:payoff",
  "stat:pnl",
  "stat:max-gain",
  "stat:max-loss",
] as const;
