import { describe, expect, it } from "vitest";
import {
  BALANCE_SHEET_DEFAULTS,
  BALANCE_SHEET_PRESETS,
  BALANCE_SHEET_TARGETS,
  balanceSheet,
  balanceSheetSchema,
  DAMODARAN_BALANCE_SHEET_PRESET,
  LIFE_CYCLE_PRESETS,
} from "@/lib/widget-math";

const base = { ...BALANCE_SHEET_DEFAULTS, aipCashFlow: 100, growthInvestment: 500, growthReturn: 0.12, costOfCapital: 0.08, debt: 500 };

describe("balance-sheet: assets in place", () => {
  it("is earning power ÷ cost of capital ($100 at 8% → $1,250)", () => {
    expect(balanceSheet(base).assetsInPlace).toBeCloseTo(1250, 8);
  });
});

describe("balance-sheet: growth assets (simplified)", () => {
  it("is new investment × (ROIC − r) ÷ r ($500 × 4% ÷ 8% → $250)", () => {
    const out = balanceSheet(base);
    expect(out.growthAssets).toBeCloseTo(250, 8);
    expect(out.excessReturn).toBeCloseTo(0.04, 12);
  });

  it("is worth nothing when ROIC equals the cost of capital", () => {
    expect(balanceSheet({ ...base, growthReturn: 0.08 }).growthAssets).toBe(0);
  });

  it("goes negative when ROIC < r ($500 × −3% ÷ 8% → −$187.50)", () => {
    expect(balanceSheet({ ...base, growthReturn: 0.05 }).growthAssets).toBeCloseTo(-187.5, 8);
  });

  it("is negative iff ROIC < cost of capital, across a grid", () => {
    for (const r of [0.04, 0.08, 0.12, 0.2]) {
      for (const roic of [0, 0.03, 0.08, 0.1, 0.25, 0.4]) {
        for (const inv of [10, 500, 2000]) {
          const g = balanceSheet({ ...base, costOfCapital: r, growthReturn: roic, growthInvestment: inv }).growthAssets;
          expect(g < 0).toBe(roic < r);
        }
      }
    }
  });
});

describe("balance-sheet: financing side", () => {
  it("firm value is assets in place + growth assets; equity is the residual", () => {
    const out = balanceSheet(base);
    expect(out.firmValue).toBeCloseTo(1500, 8);
    expect(out.debt).toBe(500);
    expect(out.equity).toBeCloseTo(1000, 8);
    expect(out.debtExceedsValue).toBe(false);
  });

  it("Assets = Debt + Equity, whatever the inputs", () => {
    for (const debt of [0, 400, 5000]) {
      for (const roic of [0, 0.08, 0.4]) {
        const out = balanceSheet({ ...base, debt, growthReturn: roic });
        expect(out.debt + out.equity).toBeCloseTo(out.assetsInPlace + out.growthAssets, 8);
      }
    }
  });

  it("flags debt exceeding value with negative equity", () => {
    const out = balanceSheet({ ...base, debt: 2000 });
    expect(out.equity).toBeCloseTo(-500, 8);
    expect(out.debtExceedsValue).toBe(true);
  });
});

describe("balance-sheet life-cycle Presets (Slides 2.6–2.7, illustrative numbers)", () => {
  it("offers the four life-cycle presets in order", () => {
    expect(LIFE_CYCLE_PRESETS.map((id) => BALANCE_SHEET_PRESETS[id].label)).toEqual([
      "Garage Start-up",
      "Scaling Platform",
      "Mature Utility",
      "Declining Retailer",
    ]);
  });

  it("Garage Start-up has no assets in place: all value is growth (Slide 2.7 'None' / 'All & unproven')", () => {
    const out = balanceSheet(BALANCE_SHEET_PRESETS["garage-start-up"].inputs);
    expect(out.assetsInPlace).toBe(0);
    expect(out.growthAssets).toBeGreaterThan(0);
  });

  it("Scaling Platform: growth assets are most of the value", () => {
    const out = balanceSheet(BALANCE_SHEET_PRESETS["scaling-platform"].inputs);
    expect(out.growthAssets / out.firmValue).toBeGreaterThan(0.5);
  });

  it("Mature Utility: assets in place are the primary component", () => {
    const out = balanceSheet(BALANCE_SHEET_PRESETS["mature-utility"].inputs);
    expect(out.assetsInPlace / out.firmValue).toBeGreaterThan(0.8);
    expect(out.growthAssets).toBeGreaterThanOrEqual(0);
  });

  it("Declining Retailer: growth destroys value (ROIC below the cost of capital)", () => {
    const out = balanceSheet(BALANCE_SHEET_PRESETS["declining-retailer"].inputs);
    expect(out.growthAssets).toBeLessThan(0);
    expect(out.firmValue).toBeGreaterThan(0);
  });

  for (const [id, preset] of Object.entries(BALANCE_SHEET_PRESETS)) {
    it(`${id} sits inside the schema ranges`, () => {
      for (const [key, field] of Object.entries(balanceSheetSchema)) {
        const v = preset.inputs[key as keyof typeof preset.inputs];
        expect(v).toBeGreaterThanOrEqual(field.min);
        expect(v).toBeLessThanOrEqual(field.max);
      }
    });
  }

  it("Damodaran's example is one of the presets and differs from the defaults", () => {
    expect(BALANCE_SHEET_PRESETS[DAMODARAN_BALANCE_SHEET_PRESET]).toBeDefined();
    expect(BALANCE_SHEET_PRESETS[DAMODARAN_BALANCE_SHEET_PRESET].inputs).not.toEqual(BALANCE_SHEET_DEFAULTS);
  });
});

describe("balance-sheet input schema and targets", () => {
  it("declares type/min/max/step, with the cost of capital never zero", () => {
    expect(balanceSheetSchema.costOfCapital).toMatchObject({ type: "number", unit: "rate" });
    expect(balanceSheetSchema.costOfCapital.min).toBeGreaterThan(0);
    expect(balanceSheetSchema.growthReturn).toMatchObject({ type: "number", min: 0, max: 0.4, unit: "rate" });
  });

  it("defaults sit inside the schema ranges", () => {
    for (const [key, field] of Object.entries(balanceSheetSchema)) {
      const v = BALANCE_SHEET_DEFAULTS[key as keyof typeof BALANCE_SHEET_DEFAULTS];
      expect(v).toBeGreaterThanOrEqual(field.min);
      expect(v).toBeLessThanOrEqual(field.max);
    }
  });

  it("explainable targets are the four boxes", () => {
    expect(BALANCE_SHEET_TARGETS).toEqual(["box:aip", "box:growth", "box:debt", "box:equity"]);
  });
});
