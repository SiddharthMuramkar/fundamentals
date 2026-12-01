import { describe, expect, it } from "vitest";
import { optionBreakEven, optionMaxGainLoss, optionPayoff, optionPnl, samplePayoffCurve } from "@/lib/widget-math";

// Slides 9.3 and 9.5: a call pays max(S_T − K, 0), a put max(K − S_T, 0);
// net of the premium the loss floor is the premium. Seller = mirror of buyer.
const K = 100;
const premium = 10;

describe("payoff at expiry (Slides 9.3, 9.5)", () => {
  it("call pays nothing below or at the strike and one-for-one above it", () => {
    expect(optionPayoff({ type: "call", strike: K, priceAtExpiry: 80 })).toBe(0);
    expect(optionPayoff({ type: "call", strike: K, priceAtExpiry: 100 })).toBe(0);
    expect(optionPayoff({ type: "call", strike: K, priceAtExpiry: 130 })).toBe(30);
  });

  it("put pays one-for-one below the strike and nothing at or above it", () => {
    expect(optionPayoff({ type: "put", strike: K, priceAtExpiry: 80 })).toBe(20);
    expect(optionPayoff({ type: "put", strike: K, priceAtExpiry: 100 })).toBe(0);
    expect(optionPayoff({ type: "put", strike: K, priceAtExpiry: 130 })).toBe(0);
  });
});

describe("P&L net of premium: call/put × buyer/seller at S_T below, at and above K", () => {
  const cases = [
    // type, position, S_T, expected P&L
    ["call", "buyer", 80, -10],
    ["call", "buyer", 100, -10],
    ["call", "buyer", 130, 20],
    ["call", "seller", 80, 10],
    ["call", "seller", 100, 10],
    ["call", "seller", 130, -20],
    ["put", "buyer", 80, 10],
    ["put", "buyer", 100, -10],
    ["put", "buyer", 130, -10],
    ["put", "seller", 80, -10],
    ["put", "seller", 100, 10],
    ["put", "seller", 130, 10],
  ] as const;

  for (const [type, position, priceAtExpiry, expected] of cases) {
    it(`${type} ${position} at S_T ${priceAtExpiry} → ${expected}`, () => {
      expect(optionPnl({ type, position, strike: K, premium, priceAtExpiry })).toBe(expected);
    });
  }
});

describe("break-even = K ± premium", () => {
  it("call: K + premium, for buyer and seller alike", () => {
    expect(optionBreakEven({ type: "call", strike: K, premium })).toBe(110);
    expect(optionPnl({ type: "call", position: "seller", strike: K, premium, priceAtExpiry: 110 })).toBe(0);
  });

  it("put: K − premium", () => {
    expect(optionBreakEven({ type: "put", strike: K, premium })).toBe(90);
    expect(optionPnl({ type: "put", position: "buyer", strike: K, premium, priceAtExpiry: 90 })).toBe(0);
  });
});

describe("max gain / max loss (loss as a positive amount)", () => {
  it("call buyer: unlimited gain, loss capped at the premium", () => {
    expect(optionMaxGainLoss({ type: "call", position: "buyer", strike: K, premium })).toEqual({ maxGain: Infinity, maxLoss: 10 });
  });

  it("call seller: gain capped at the premium, unlimited loss", () => {
    expect(optionMaxGainLoss({ type: "call", position: "seller", strike: K, premium })).toEqual({ maxGain: 10, maxLoss: Infinity });
  });

  it("put buyer: gain capped at K − premium (stock to zero), loss = premium", () => {
    expect(optionMaxGainLoss({ type: "put", position: "buyer", strike: K, premium })).toEqual({ maxGain: 90, maxLoss: 10 });
  });

  it("put seller: gain = premium, loss capped at K − premium", () => {
    expect(optionMaxGainLoss({ type: "put", position: "seller", strike: K, premium })).toEqual({ maxGain: 10, maxLoss: 90 });
  });

  it("put buyer whose premium exceeds the strike can never gain: max gain 0, never negative", () => {
    // K 5, premium 10: even at S_T = 0 the payoff (5) doesn't cover the premium.
    expect(optionMaxGainLoss({ type: "put", position: "buyer", strike: 5, premium: 10 })).toEqual({ maxGain: 0, maxLoss: 10 });
  });

  it("put seller whose premium exceeds the strike can never lose: max loss 0, never negative", () => {
    expect(optionMaxGainLoss({ type: "put", position: "seller", strike: 5, premium: 10 })).toEqual({ maxGain: 10, maxLoss: 0 });
  });
});

describe("payoff curve sampler", () => {
  it("samples evenly from → to, including both ends, with P&L at each price", () => {
    const pts = samplePayoffCurve({ type: "call", position: "buyer", strike: K, premium, from: 0, to: 200, points: 5 });
    expect(pts).toEqual([
      { price: 0, pnl: -10 },
      { price: 50, pnl: -10 },
      { price: 100, pnl: -10 },
      { price: 150, pnl: 40 },
      { price: 200, pnl: 90 },
    ]);
  });
});
