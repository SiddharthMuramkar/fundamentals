import { describe, expect, it } from "vitest";
import {
  BOND_PRICER_DEFAULTS,
  BOND_PRICER_PRESETS,
  BOND_PRICER_RATINGS,
  bondPricer,
  bondPricerSchema,
  DAMODARAN_BOND_PRESET,
  defaultSpread,
} from "@/lib/widget-math";

const cents = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.01);

describe("rating → default spread (Slide 7.9)", () => {
  it("transcribes the BBB row for each year", () => {
    expect(defaultSpread("BBB", 2015)).toBe(0.0175);
    expect(defaultSpread("BBB", 2016)).toBe(0.0225);
    expect(defaultSpread("BBB", 2017)).toBe(0.016);
  });

  it("transcribes the ends of the selector range", () => {
    expect(defaultSpread("AAA", 2015)).toBe(0.004);
    expect(defaultSpread("BB", 2016)).toBe(0.0425);
  });

  it("the selector offers AAA through BB, best to worst", () => {
    expect(BOND_PRICER_RATINGS).toEqual(["AAA", "AA", "A+", "A", "A-", "BBB", "BB+", "BB"]);
  });
});

describe("bond-pricer Widget math", () => {
  it("defaults price the Slide 7.3 Treasury: $1,089.83", () => {
    cents(bondPricer(BOND_PRICER_DEFAULTS).price, 1089.83);
  });

  it("BBB 3%/10y at 2.5% + 1.75% → $899.87 (Slide 7.10)", () => {
    const out = bondPricer({ ...BOND_PRICER_DEFAULTS, rf: 0.025, rating: "BBB", spreadYear: 2015 });
    expect(out.spread).toBe(0.0175);
    cents(out.price, 899.87);
    expect(out.ytm).toBeCloseTo(0.0425, 8);
  });

  it("a downgrade BBB → BB lowers the price at the same risk-free rate (Slide 7.11)", () => {
    for (const spreadYear of [2015, 2016, 2017] as const) {
      const base = { ...BOND_PRICER_DEFAULTS, rf: 0.025, spreadYear };
      const bbb = bondPricer({ ...base, rating: "BBB" });
      const bb = bondPricer({ ...base, rating: "BB" });
      expect(bb.price).toBeLessThan(bbb.price);
      expect(bb.riskFreePrice).toBe(bbb.riskFreePrice);
    }
  });

  it("no rating means no spread: the yield is the risk-free rate", () => {
    const out = bondPricer({ ...BOND_PRICER_DEFAULTS, rating: "none" });
    expect(out.spread).toBe(0);
    expect(out.price).toBe(out.riskFreePrice);
  });

  it("shock is off at 0 and reports both legs when on", () => {
    expect(bondPricer({ ...BOND_PRICER_DEFAULTS, shock: 0 }).shock).toBeNull();
    const s = bondPricer({ ...BOND_PRICER_DEFAULTS, rf: 0.025, shock: 0.01 }).shock!;
    expect(Number((s.ratesDown.pctChange * 100).toFixed(2))).toBe(9.06);
    expect(Number((s.ratesUp.pctChange * 100).toFixed(2))).toBe(-8.18);
  });
});

describe("bond-pricer Presets (golden values from the Slides)", () => {
  it("Damodaran's example is the BBB bond with the 2015 spread (1.75%)", () => {
    const preset = BOND_PRICER_PRESETS[DAMODARAN_BOND_PRESET];
    expect(preset.inputs.rating).toBe("BBB");
    expect(preset.inputs.spreadYear).toBe(2015);
    expect(bondPricer(preset.inputs).spread).toBe(0.0175);
  });

  for (const [id, preset] of Object.entries(BOND_PRICER_PRESETS)) {
    it(`${id} reproduces its Slide's stated price`, () => {
      cents(bondPricer(preset.inputs).price, preset.expect.price);
    });
  }
});

describe("bond-pricer input schema", () => {
  it("declares type/min/max/step for every numeric input", () => {
    expect(bondPricerSchema.rf).toMatchObject({ type: "number", min: 0.005, max: 0.08, step: 0.0005 });
    expect(bondPricerSchema.coupon).toMatchObject({ type: "number", min: 0, max: 0.12 });
    expect(bondPricerSchema.maturity).toMatchObject({ type: "number", min: 1, max: 30, step: 1, options: [1, 5, 10, 30] });
    expect(bondPricerSchema.shock).toMatchObject({ type: "number", min: 0, max: 0.03 });
    expect(bondPricerSchema.rating).toMatchObject({ type: "enum" });
    expect(bondPricerSchema.spreadYear).toMatchObject({ type: "enum", options: [2015, 2016, 2017] });
  });

  it("defaults sit inside the schema ranges", () => {
    for (const key of ["rf", "coupon", "maturity", "shock"] as const) {
      const f = bondPricerSchema[key];
      expect(BOND_PRICER_DEFAULTS[key]).toBeGreaterThanOrEqual(f.min);
      expect(BOND_PRICER_DEFAULTS[key]).toBeLessThanOrEqual(f.max);
    }
  });
});
