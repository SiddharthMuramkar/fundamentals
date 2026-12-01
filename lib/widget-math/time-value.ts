/**
 * Time value of money (Session 6). Pure functions; rates are decimals,
 * times are in years, cash flows fall at the end of year `t`.
 */

export const FREQUENCIES = ["annual", "semiannual", "monthly", "continuous"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

/** Compounding periods per year; `null` for continuous. */
export const PERIODS_PER_YEAR: Record<Frequency, number | null> = {
  annual: 1,
  semiannual: 2,
  monthly: 12,
  continuous: null,
};

/** Stated annual rate → effective annual rate (Slide 6.8). */
export function effectiveAnnualRate(rate: number, frequency: Frequency): number {
  const m = PERIODS_PER_YEAR[frequency];
  return m === null ? Math.expm1(rate) : Math.pow(1 + rate / m, m) - 1;
}

/** Value today of $1 received at year `t`: (1 + r/m)^(−mt), or e^(−rt) when continuous. */
export function discountFactor(rate: number, t: number, frequency: Frequency): number {
  if (t === 0 || rate === 0) return 1;
  const m = PERIODS_PER_YEAR[frequency];
  return m === null ? Math.exp(-rate * t) : Math.pow(1 + rate / m, -m * t);
}

export type CashFlow = { t: number; amount: number };
export type DiscountedFlow = CashFlow & { df: number; pv: number };

/** PV of a cash-flow schedule: each flow's discount factor and PV, and their sum. */
export function presentValue(
  flows: readonly CashFlow[],
  rate: number,
  frequency: Frequency,
): { flows: DiscountedFlow[]; total: number } {
  const rows = flows.map(({ t, amount }) => {
    const df = discountFactor(rate, t, frequency);
    return { t, amount, df, pv: amount * df };
  });
  return { flows: rows, total: rows.reduce((s, r) => s + r.pv, 0) };
}

/**
 * Annuity shortcut (Slide 6.10): PV of `amount` at the end of each of the next
 * `n` years, at annual effective rate `rate`: A × [1 − (1+r)^−n] / r.
 */
export function annuityPv(amount: number, rate: number, n: number): number {
  if (rate === 0) return amount * n;
  return (amount * (1 - Math.pow(1 + rate, -n))) / rate;
}
