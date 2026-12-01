/**
 * `balance-sheet` Widget: the four-box financial balance sheet (Slide 2.1).
 * Pure TS (ADR 0001). Money in $ millions, rates as decimals.
 */
import type { NumberField, Preset } from "./schema";

export type BalanceSheetInputs = {
  /** Earning power: annual cash flow from assets in place. */
  aipCashFlow: number;
  /** New investment the firm will make. */
  growthInvestment: number;
  /** Return on new investment (ROIC), decimal. */
  growthReturn: number;
  costOfCapital: number;
  debt: number;
};

export type BalanceSheetOutputs = {
  assetsInPlace: number;
  /** ROIC − cost of capital. */
  excessReturn: number;
  /** Simplified: new investment × (ROIC − r) ÷ r. Negative when ROIC < r. */
  growthAssets: number;
  /** Total value = assets in place + growth assets = debt + equity. */
  firmValue: number;
  debt: number;
  /** Residual claim: firm value − debt. May go negative. */
  equity: number;
  debtExceedsValue: boolean;
};

export function balanceSheet(inputs: BalanceSheetInputs): BalanceSheetOutputs {
  const { aipCashFlow, growthInvestment, growthReturn, costOfCapital: r, debt } = inputs;
  const excessReturn = growthReturn - r;
  const assetsInPlace = aipCashFlow / r;
  const growthAssets = (growthInvestment * excessReturn) / r;
  const firmValue = assetsInPlace + growthAssets;
  const equity = firmValue - debt;
  return { assetsInPlace, excessReturn, growthAssets, firmValue, debt, equity, debtExceedsValue: equity < 0 };
}

export const balanceSheetSchema = {
  aipCashFlow: { type: "number", min: 0, max: 500, step: 5, unit: "currency" },
  growthInvestment: { type: "number", min: 0, max: 2000, step: 10, unit: "currency" },
  growthReturn: { type: "number", min: 0, max: 0.4, step: 0.0025, unit: "rate" },
  costOfCapital: { type: "number", min: 0.04, max: 0.2, step: 0.0025, unit: "rate" },
  debt: { type: "number", min: 0, max: 5000, step: 50, unit: "currency" },
} as const satisfies { [K in keyof BalanceSheetInputs]: NumberField };

export const BALANCE_SHEET_DEFAULTS: BalanceSheetInputs = {
  aipCashFlow: 100,
  growthInvestment: 500,
  growthReturn: 0.12,
  costOfCapital: 0.08,
  debt: 500,
};

/** The Slide 2.7 column a life-cycle preset illustrates (verbatim cells). */
export type LifeCycleStage = { stage: string; assetsInPlace: string; growthAssets: string };

/**
 * Life-cycle presets (spec #8). The Slides give no numbers (2.6–2.7 are
 * qualitative), so the inputs are illustrative; `expect` holds the Slide 2.7
 * stage each one stands for, which the UI quotes.
 */
export const BALANCE_SHEET_PRESETS = {
  "garage-start-up": {
    label: "Garage Start-up",
    slide: "2.7",
    inputs: { aipCashFlow: 0, growthInvestment: 400, growthReturn: 0.3, costOfCapital: 0.12, debt: 0 },
    expect: { stage: "1 Start-up", assetsInPlace: "None", growthAssets: "All & unproven" },
  },
  "scaling-platform": {
    label: "Scaling Platform",
    slide: "2.7",
    inputs: { aipCashFlow: 20, growthInvestment: 1500, growthReturn: 0.22, costOfCapital: 0.1, debt: 100 },
    expect: { stage: "3 High Growth", assetsInPlace: "Building substance", growthAssets: "Most of the value" },
  },
  "mature-utility": {
    label: "Mature Utility",
    slide: "2.7",
    inputs: { aipCashFlow: 150, growthInvestment: 300, growthReturn: 0.075, costOfCapital: 0.06, debt: 1250 },
    expect: { stage: "5 Mature Stable", assetsInPlace: "Primary component", growthAssets: "Tough to find" },
  },
  "declining-retailer": {
    label: "Declining Retailer",
    slide: "2.7",
    inputs: { aipCashFlow: 60, growthInvestment: 200, growthReturn: 0.05, costOfCapital: 0.08, debt: 400 },
    expect: { stage: "6 Decline", assetsInPlace: "All & declining", growthAssets: "What growth assets?" },
  },
} as const satisfies Record<string, Preset<BalanceSheetInputs, LifeCycleStage>>;

export type BalanceSheetPresetId = keyof typeof BALANCE_SHEET_PRESETS;

/** Preset buttons, in life-cycle order. */
export const LIFE_CYCLE_PRESETS: readonly BalanceSheetPresetId[] = [
  "garage-start-up",
  "scaling-platform",
  "mature-utility",
  "declining-retailer",
];

/**
 * What `Load Damodaran's Example` loads. No Slide prices a balance sheet, so it
 * loads the case the Session stresses (Slide 2.3): growth that destroys value.
 */
export const DAMODARAN_BALANCE_SHEET_PRESET: BalanceSheetPresetId = "declining-retailer";

/** Explainable target ids (#3): catalog ids. */
export const BALANCE_SHEET_TARGETS = ["box:aip", "box:growth", "box:debt", "box:equity"] as const;
