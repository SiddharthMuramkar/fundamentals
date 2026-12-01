/**
 * `bond-pricer` Widget: inputs → outputs, plus its schema, Dataset and Presets.
 * Pure TS (ADR 0001). Every displayed number is computed here; Presets hold
 * inputs plus the Slide's stated figures for golden tests only.
 */
import { bondPrice, currentYield, rateShock, solveYtm, type ShockLeg } from "./bond";
import type { EnumField, NumberField, Preset } from "./schema";

/** Face value is fixed for this Widget (catalog). */
export const BOND_FACE = 1000;

export const SPREAD_YEARS = [2015, 2016, 2017] as const;
export type SpreadYear = (typeof SPREAD_YEARS)[number];

/**
 * Dataset `7.9-default-spreads`: 10-year corporate default spreads by rating,
 * transcribed from Slide 7.9 (values read from the slide image).
 */
export const DEFAULT_SPREADS = {
  AAA: { 2017: 0.006, 2016: 0.0075, 2015: 0.004 },
  AA: { 2017: 0.008, 2016: 0.01, 2015: 0.007 },
  "A+": { 2017: 0.01, 2016: 0.011, 2015: 0.009 },
  A: { 2017: 0.011, 2016: 0.0125, 2015: 0.01 },
  "A-": { 2017: 0.0125, 2016: 0.0175, 2015: 0.012 },
  BBB: { 2017: 0.016, 2016: 0.0225, 2015: 0.0175 },
  "BB+": { 2017: 0.025, 2016: 0.0325, 2015: 0.0275 },
  BB: { 2017: 0.03, 2016: 0.0425, 2015: 0.0325 },
  "B+": { 2017: 0.0375, 2016: 0.055, 2015: 0.04 },
  B: { 2017: 0.045, 2016: 0.065, 2015: 0.05 },
  "B-": { 2017: 0.055, 2016: 0.075, 2015: 0.06 },
  CCC: { 2017: 0.065, 2016: 0.09, 2015: 0.07 },
  CC: { 2017: 0.08, 2016: 0.12, 2015: 0.08 },
  C: { 2017: 0.105, 2016: 0.16, 2015: 0.1 },
  D: { 2017: 0.14, 2016: 0.2, 2015: 0.12 },
} as const satisfies Record<string, Record<SpreadYear, number>>;

export type CreditRating = keyof typeof DEFAULT_SPREADS;

/** Ratings the Widget's selector offers (spec: AAA through BB). */
export const BOND_PRICER_RATINGS = ["AAA", "AA", "A+", "A", "A-", "BBB", "BB+", "BB"] as const satisfies readonly CreditRating[];
export type BondPricerRating = (typeof BOND_PRICER_RATINGS)[number] | "none";

export function defaultSpread(rating: CreditRating, year: SpreadYear): number {
  return DEFAULT_SPREADS[rating][year];
}

export type BondPricerInputs = {
  /** Annual coupon rate, decimal. */
  coupon: number;
  /** Years to maturity. */
  maturity: number;
  /** Market (risk-free) yield, decimal. */
  rf: number;
  /** "none" prices a Treasury: no default spread. */
  rating: BondPricerRating;
  spreadYear: SpreadYear;
  /** Rate shock size, decimal; 0 = off. */
  shock: number;
};

export type BondPricerOutputs = {
  spread: number;
  /** Yield used to discount: rf + spread. */
  yield: number;
  price: number;
  /** Same bond priced at the risk-free rate (no spread). */
  riskFreePrice: number;
  /** Solved back from `price`. */
  ytm: number;
  currentYield: number;
  shock: { ratesUp: ShockLeg; ratesDown: ShockLeg } | null;
};

export const bondPricerSchema = {
  coupon: { type: "number", min: 0, max: 0.12, step: 0.0025, unit: "rate" },
  maturity: { type: "number", min: 1, max: 30, step: 1, unit: "years", options: [1, 5, 10, 30] },
  rf: { type: "number", min: 0.005, max: 0.08, step: 0.0005, unit: "rate" },
  rating: { type: "enum", options: ["none", ...BOND_PRICER_RATINGS] },
  spreadYear: { type: "enum", options: SPREAD_YEARS },
  shock: { type: "number", min: 0, max: 0.03, step: 0.0025, unit: "rate" },
} as const satisfies { [K in keyof BondPricerInputs]: NumberField | EnumField };

/** Short input names for the Widget Snapshot readout ("yield: 2.00% → 3.00%"). */
export const BOND_PRICER_INPUT_LABELS: Record<keyof BondPricerInputs, string> = {
  coupon: "coupon",
  maturity: "maturity",
  rf: "yield",
  rating: "rating",
  spreadYear: "spread year",
  shock: "rate shock",
};

export function bondPricer(inputs: BondPricerInputs): BondPricerOutputs {
  const { coupon, maturity, rf, rating, spreadYear, shock } = inputs;
  const terms = { coupon, face: BOND_FACE, maturity };
  const spread = rating === "none" ? 0 : defaultSpread(rating, spreadYear);
  const y = rf + spread;
  const price = bondPrice({ ...terms, yield: y });
  const riskFreePrice = spread === 0 ? price : bondPrice({ ...terms, yield: rf });
  const shocked = shock > 0 ? rateShock({ ...terms, yield: y, shock }) : null;
  return {
    spread,
    yield: y,
    price,
    riskFreePrice,
    ytm: solveYtm({ ...terms, price }),
    currentYield: currentYield({ coupon, face: BOND_FACE, price }),
    shock: shocked ? { ratesUp: shocked.ratesUp, ratesDown: shocked.ratesDown } : null,
  };
}

/** Starting inputs: the Slide 7.3 Treasury at the hero's 2% yield. */
export const BOND_PRICER_DEFAULTS: BondPricerInputs = {
  coupon: 0.03,
  maturity: 10,
  rf: 0.02,
  rating: "none",
  spreadYear: 2017,
  shock: 0,
};

export const BOND_PRICER_PRESETS = {
  "7.3-treasury": {
    label: "Risk-free Treasury",
    slide: "7.3",
    inputs: { ...BOND_PRICER_DEFAULTS },
    expect: { price: 1089.83 },
  },
  "7.5-convexity": {
    label: "Convexity at 2.5%",
    slide: "7.5",
    inputs: { ...BOND_PRICER_DEFAULTS, rf: 0.025, shock: 0.01 },
    expect: { price: 1043.76 },
  },
  /** Slide 7.10 says January 2017 but uses 1.75%, the 2015 BBB row of 7.9. */
  "7.10-bbb": {
    label: "BBB corporate bond",
    slide: "7.10",
    inputs: { ...BOND_PRICER_DEFAULTS, rf: 0.025, rating: "BBB", spreadYear: 2015, shock: 0.01 },
    expect: { price: 899.87 },
  },
} as const satisfies Record<string, Preset<BondPricerInputs, { price: number }>>;

export type BondPricerPresetId = keyof typeof BOND_PRICER_PRESETS;

/** What `Load Damodaran's Example` loads. */
export const DAMODARAN_BOND_PRESET: BondPricerPresetId = "7.10-bbb";

/** Explainable target ids (#3): catalog ids plus spec's `curve:price-yield`. */
export const BOND_PRICER_TARGETS = [
  "stat:price",
  "stat:ytm",
  "stat:current-yield",
  "stat:shock-up",
  "stat:shock-down",
  "curve:price-yield",
  ...BOND_PRICER_RATINGS.map((r) => `rating:${r}` as const),
] as const;

/** Human labels for explainable targets (learner chips; the server will resolve the same ids). */
export const BOND_PRICER_TARGET_LABELS: Record<(typeof BOND_PRICER_TARGETS)[number], string> = {
  "stat:price": "price",
  "stat:ytm": "yield to maturity",
  "stat:current-yield": "current yield",
  "stat:shock-up": "rates +1%",
  "stat:shock-down": "rates −1%",
  "curve:price-yield": "price vs yield",
  ...(Object.fromEntries(BOND_PRICER_RATINGS.map((r) => [`rating:${r}`, `${r} rating`])) as Record<`rating:${(typeof BOND_PRICER_RATINGS)[number]}`, string>),
};
