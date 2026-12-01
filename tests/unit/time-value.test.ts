import { describe, expect, it } from "vitest";
import { annuityPv, discountFactor, effectiveAnnualRate, presentValue } from "@/lib/widget-math";

const cents = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.01);

describe("effective annual rate (Slide 6.8, 10% stated rate)", () => {
  it("annual 10.00%, semi-annual 10.25%, monthly 10.47%, continuous 10.5171%", () => {
    expect((effectiveAnnualRate(0.1, "annual") * 100).toFixed(2)).toBe("10.00");
    expect((effectiveAnnualRate(0.1, "semiannual") * 100).toFixed(2)).toBe("10.25");
    expect((effectiveAnnualRate(0.1, "monthly") * 100).toFixed(2)).toBe("10.47");
    expect((effectiveAnnualRate(0.1, "continuous") * 100).toFixed(4)).toBe("10.5171");
  });
});

describe("discount factors", () => {
  it("annual: 1/(1+r)^t (Slide 6.6)", () => {
    expect(discountFactor(0.1, 2, "annual")).toBeCloseTo(1 / 1.21, 12);
  });

  it("continuous: e^(−rt)", () => {
    expect(discountFactor(0.1, 2, "continuous")).toBeCloseTo(0.8187307531, 9);
    expect(discountFactor(0.05, 10, "continuous")).toBeCloseTo(0.6065306597, 9);
  });

  it("semi-annual and monthly compound within the year", () => {
    expect(discountFactor(0.1, 1, "semiannual")).toBeCloseTo(1 / 1.1025, 12);
    cents(100 * discountFactor(0.1, 1, "monthly"), 90.52);
  });

  it("today is worth itself and a zero rate never discounts", () => {
    expect(discountFactor(0.1, 0, "monthly")).toBe(1);
    expect(discountFactor(0, 7, "continuous")).toBe(1);
  });
});

describe("present value of a cash-flow schedule", () => {
  it("$1000 a year for 5 years at 10% → $3,790.79 (Slide 6.10: $3,791)", () => {
    const flows = [1, 2, 3, 4, 5].map((t) => ({ t, amount: 1000 }));
    cents(presentValue(flows, 0.1, "annual").total, 3790.79);
  });

  it("3% coupon 10-year bond at 2% → $1,089.83 (Slides 6.5, 7.3)", () => {
    const flows = Array.from({ length: 10 }, (_, i) => ({ t: i + 1, amount: i === 9 ? 1030 : 30 }));
    cents(presentValue(flows, 0.02, "annual").total, 1089.83);
  });

  it("reports each flow's discount factor and PV, and the PVs sum to the total", () => {
    const flows = [
      { t: 1, amount: 100 },
      { t: 3, amount: 250 },
      { t: 4, amount: -40 },
    ];
    for (const f of ["annual", "semiannual", "monthly", "continuous"] as const) {
      const out = presentValue(flows, 0.08, f);
      expect(out.flows).toHaveLength(3);
      for (const row of out.flows) expect(row.pv).toBeCloseTo(row.amount * row.df, 12);
      expect(out.flows.reduce((s, r) => s + r.pv, 0)).toBeCloseTo(out.total, 10);
    }
  });

  it("more frequent compounding means a lower PV at the same stated rate", () => {
    const flows = [{ t: 5, amount: 1000 }];
    const pv = (f: "annual" | "semiannual" | "monthly" | "continuous") => presentValue(flows, 0.1, f).total;
    expect(pv("annual")).toBeGreaterThan(pv("semiannual"));
    expect(pv("semiannual")).toBeGreaterThan(pv("monthly"));
    expect(pv("monthly")).toBeGreaterThan(pv("continuous"));
  });
});

describe("annuity shortcut (Slide 6.10)", () => {
  it("PV(A=1000, r=10%, n=5) = $3,790.79", () => {
    cents(annuityPv(1000, 0.1, 5), 3790.79);
  });

  it("a zero rate is just the nominal sum", () => {
    expect(annuityPv(250, 0, 4)).toBe(1000);
  });
});
