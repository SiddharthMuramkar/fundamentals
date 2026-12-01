/** Display formatters for Widget numbers. Rates are decimals in, percent out. */

const usdFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1089.8259 → "$1,089.83" */
export function usd(n: number): string {
  return usdFmt.format(n);
}

/** 0.025 → "2.50%" */
export function pct(rate: number, digits = 2): string {
  return `${(rate * 100).toFixed(digits)}%`;
}

/** 0.0906 → "+9.06%", -0.0818 → "−8.18%" (true minus sign). */
export function signedPct(rate: number, digits = 2): string {
  const s = (Math.abs(rate) * 100).toFixed(digits);
  if (Number(s) === 0) return `${s}%`;
  return `${rate > 0 ? "+" : "−"}${s}%`;
}

/** 15 → "+$15.00", -10 → "−$10.00" (true minus sign), 0 → "$0.00". */
export function signedUsd(n: number): string {
  const s = usd(Math.abs(n));
  if (s === "$0.00") return s;
  return `${n > 0 ? "+" : "−"}${s}`;
}

/** Unbounded amounts (`Infinity`) read "Unlimited". */
export function usdOrUnlimited(n: number): string {
  return Number.isFinite(n) ? usd(n) : "Unlimited";
}
