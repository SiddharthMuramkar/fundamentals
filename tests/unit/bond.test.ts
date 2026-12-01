import { describe, expect, it } from "vitest";
import { bondPrice, currentYield, rateShock, samplePriceYieldCurve, solveYtm } from "@/lib/widget-math";

// Pinned numbers come from the Slides (Session 7). Exact math may differ from
// the Slide's rounding by one cent; tolerance is ±0.01 (decisions.md).
const cents = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.01);

describe("bond price (Slide 7.3)", () => {
  it("3% coupon, 10y, 2% yield → $1,089.83", () => {
    cents(bondPrice({ coupon: 0.03, face: 1000, maturity: 10, yield: 0.02 }), 1089.83);
  });
});

describe("rate shock and convexity (Slides 7.5–7.7)", () => {
  const pct2 = (x: number) => Number((x * 100).toFixed(2));

  it("±1% around 2.5% on the 3%/10y bond → +9.06% if rates fall, −8.18% if they rise", () => {
    const s = rateShock({ coupon: 0.03, face: 1000, maturity: 10, yield: 0.025, shock: 0.01 });
    expect(pct2(s.ratesDown.pctChange)).toBe(9.06);
    expect(pct2(s.ratesUp.pctChange)).toBe(-8.18);
    cents(s.ratesDown.price, 1138.33);
    cents(s.ratesUp.price, 958.41);
  });

  const spread = (coupon: number, maturity: number) => {
    const s = rateShock({ coupon, face: 1000, maturity, yield: 0.025, shock: 0.01 });
    return s.ratesDown.pctChange - s.ratesUp.pctChange;
  };

  it("longer maturity → larger sensitivity (1 < 5 < 10 < 30 years)", () => {
    const [m1, m5, m10, m30] = [1, 5, 10, 30].map((m) => spread(0.03, m));
    expect(m1).toBeLessThan(m5);
    expect(m5).toBeLessThan(m10);
    expect(m10).toBeLessThan(m30);
  });

  it("lower coupon → larger sensitivity", () => {
    const bySensitivity = [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06].map((c) => spread(c, 10));
    for (let i = 1; i < bySensitivity.length; i++) expect(bySensitivity[i]).toBeLessThan(bySensitivity[i - 1]);
  });

  it("price–yield curve sampler is decreasing and convex", () => {
    const pts = samplePriceYieldCurve({ coupon: 0.03, face: 1000, maturity: 10, from: 0.005, to: 0.08, points: 41 });
    expect(pts).toHaveLength(41);
    expect(pts[0].yield).toBeCloseTo(0.005, 12);
    expect(pts[40].yield).toBeCloseTo(0.08, 12);
    for (let i = 1; i < pts.length; i++) expect(pts[i].price).toBeLessThan(pts[i - 1].price);
    for (let i = 1; i < pts.length - 1; i++) {
      expect(pts[i - 1].price + pts[i + 1].price - 2 * pts[i].price).toBeGreaterThan(0);
    }
  });
});

describe("yield to maturity and current yield (Slide 7.4)", () => {
  it("price $1,043.76 → YTM 2.50%", () => {
    const ytm = solveYtm({ coupon: 0.03, face: 1000, maturity: 10, price: 1043.76 });
    expect(ytm).toBeCloseTo(0.025, 5);
  });

  it("current yield = 30 / 1,043.76 = 2.87%", () => {
    expect(Number((currentYield({ coupon: 0.03, face: 1000, price: 1043.76 }) * 100).toFixed(2))).toBe(2.87);
  });

  it("YTM round-trips price → YTM → price across the input ranges", () => {
    for (const coupon of [0, 0.01, 0.03, 0.06, 0.12]) {
      for (const maturity of [1, 5, 10, 30]) {
        for (const y of [0.005, 0.02, 0.045, 0.08, 0.15]) {
          const price = bondPrice({ coupon, face: 1000, maturity, yield: y });
          const ytm = solveYtm({ coupon, face: 1000, maturity, price });
          expect(Math.abs(ytm - y)).toBeLessThan(1e-8);
        }
      }
    }
  });
});
