/**
 * Option payoffs at expiry (Slides 9.2–9.5). Pure TS (ADR 0001).
 * A seller's P&L mirrors the buyer's: whatever one side gains the other loses.
 */

export type OptionType = "call" | "put";
export type OptionPosition = "buyer" | "seller";

type Contract = { type: OptionType; strike: number };
type Position = Contract & { position: OptionPosition; premium: number };

/** Gross payoff to the holder at expiry: max(S−K,0) for a call, max(K−S,0) for a put. */
export function optionPayoff({ type, strike, priceAtExpiry }: Contract & { priceAtExpiry: number }): number {
  return Math.max(type === "call" ? priceAtExpiry - strike : strike - priceAtExpiry, 0);
}

/** Profit or loss at expiry net of the premium, from the given side. */
export function optionPnl(p: Position & { priceAtExpiry: number }): number {
  const buyer = optionPayoff(p) - p.premium;
  // `0 - x` rather than `-x` so a break-even seller reads 0, never -0.
  return p.position === "buyer" ? buyer : 0 - buyer;
}

/** S_T at which P&L is zero: K + premium (call), K − premium (put). Same for both sides. */
export function optionBreakEven({ type, strike, premium }: Contract & { premium: number }): number {
  return type === "call" ? strike + premium : strike - premium;
}

/**
 * Best and worst outcomes over all S_T ≥ 0. `maxLoss` is a positive amount;
 * `Infinity` where unbounded (call buyer's gain, call seller's loss).
 */
export function optionMaxGainLoss(p: Position): { maxGain: number; maxLoss: number } {
  // A put's best case for the buyer is the stock going to zero.
  // A premium above the strike means the buyer can't come out ahead: floor at 0.
  const buyerGain = p.type === "call" ? Infinity : Math.max(0, p.strike - p.premium);
  const buyerLoss = p.premium;
  return p.position === "buyer" ? { maxGain: buyerGain, maxLoss: buyerLoss } : { maxGain: buyerLoss, maxLoss: buyerGain };
}

/** `points` evenly spaced S_T values from `from` to `to` inclusive, with P&L at each. */
export function samplePayoffCurve(p: Position & { from: number; to: number; points: number }): { price: number; pnl: number }[] {
  const out: { price: number; pnl: number }[] = [];
  for (let i = 0; i < p.points; i++) {
    const price = p.from + ((p.to - p.from) * i) / (p.points - 1);
    out.push({ price, pnl: optionPnl({ ...p, priceAtExpiry: price }) });
  }
  return out;
}
