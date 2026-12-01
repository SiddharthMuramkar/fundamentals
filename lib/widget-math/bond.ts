/**
 * Bond math (Session 7). Pure: no React, DOM or I/O, so the server can import
 * it for recomputation (ADR 0001). Rates are decimals (0.025 = 2.5%), coupons
 * are annual, cash flows fall at the end of each year.
 */

export type BondTerms = {
  /** Annual coupon rate as a decimal of face. */
  coupon: number;
  face: number;
  /** Whole years to maturity. */
  maturity: number;
};

/** P = C·PV(A, n, y) + F/(1+y)^n */
export function bondPrice({ coupon, face, maturity, yield: y }: BondTerms & { yield: number }): number {
  const c = coupon * face;
  const disc = Math.pow(1 + y, -maturity);
  const annuity = y === 0 ? maturity : (1 - disc) / y;
  return c * annuity + face * disc;
}

/** dP/dy, used for the Newton refinement. */
function priceSlope({ coupon, face, maturity }: BondTerms, y: number): number {
  const c = coupon * face;
  let d = 0;
  for (let t = 1; t <= maturity; t++) d -= (t * c) / Math.pow(1 + y, t + 1);
  return d - (maturity * face) / Math.pow(1 + y, maturity + 1);
}

/** Yield search bounds: price is strictly decreasing in y on this interval. */
export const YTM_BOUNDS = { min: -0.5, max: 2 } as const;
const YTM_TOLERANCE = 1e-10;

/**
 * Yield to maturity: bisection (monotonic, bounded) to get close, then Newton
 * refinement kept inside the bracket. Converges well inside 1e-8. Prices
 * outside what the bounds can produce clamp to the nearest bound.
 */
export function solveYtm(terms: BondTerms & { price: number }): number {
  const { price } = terms;
  let lo: number = YTM_BOUNDS.min;
  let hi: number = YTM_BOUNDS.max;
  if (price >= bondPrice({ ...terms, yield: lo })) return lo;
  if (price <= bondPrice({ ...terms, yield: hi })) return hi;

  for (let i = 0; i < 60 && hi - lo > 1e-6; i++) {
    const mid = (lo + hi) / 2;
    if (bondPrice({ ...terms, yield: mid }) > price) lo = mid;
    else hi = mid;
  }

  let y = (lo + hi) / 2;
  for (let i = 0; i < 50; i++) {
    const f = bondPrice({ ...terms, yield: y }) - price;
    const step = f / priceSlope(terms, y);
    const next = Math.min(hi, Math.max(lo, y - step));
    if (Math.abs(next - y) < YTM_TOLERANCE) return next;
    y = next;
  }
  return y;
}

export type ShockLeg = { yield: number; price: number; pctChange: number };

/** Price change when the yield moves ±shock. `ratesUp` loses, `ratesDown` gains. */
export function rateShock(
  terms: BondTerms & { yield: number; shock: number },
): { base: number; ratesUp: ShockLeg; ratesDown: ShockLeg } {
  const base = bondPrice(terms);
  const leg = (y: number): ShockLeg => {
    const price = bondPrice({ ...terms, yield: y });
    return { yield: y, price, pctChange: price / base - 1 };
  };
  return { base, ratesUp: leg(terms.yield + terms.shock), ratesDown: leg(terms.yield - terms.shock) };
}

/** Evenly spaced points on the price–yield curve, inclusive of both ends. */
export function samplePriceYieldCurve(
  terms: BondTerms & { from: number; to: number; points: number },
): Array<{ yield: number; price: number }> {
  const { from, to, points } = terms;
  return Array.from({ length: points }, (_, i) => {
    const y = from + ((to - from) * i) / (points - 1);
    return { yield: y, price: bondPrice({ ...terms, yield: y }) };
  });
}

/** Current yield = annual coupon / price. */
export function currentYield({ coupon, face, price }: { coupon: number; face: number; price: number }): number {
  return (coupon * face) / price;
}
