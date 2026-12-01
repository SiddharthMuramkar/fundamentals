import { pct, signedPct, usd } from "@/lib/format";
import { BOND_PRICER_DEFAULTS, bondPricer, type BondPricerInputs } from "@/lib/widget-math";
import type { TutorRequest } from "../source";
import type { TutorScript } from "../scripted";

/*
 * Lesson 7 script. #12 scripts the hero's Step (s07-convexity); #19 adds the
 * other Steps for the Lesson screen. Every number is computed from the
 * learner's current inputs (Widget Snapshot), never hardcoded.
 */

/** Detour ids offered as suggestion chips. */
export const LESSON_07_DETOURS = {
  "lower-coupon": "Wait — why does a lower coupon move more?",
} as const;

function bondFacts(request: TutorRequest) {
  const inputs = { ...BOND_PRICER_DEFAULTS, ...(request.snapshot?.inputs as Partial<BondPricerInputs> | undefined) };
  const out = bondPricer({ ...inputs, shock: 0.01 });
  const shock = out.shock!;
  return {
    inputs,
    yield: pct(out.yield),
    price: usd(out.price),
    coupon: pct(inputs.coupon),
    maturity: `${inputs.maturity}-year`,
    up: signedPct(shock.ratesUp.pctChange),
    down: signedPct(shock.ratesDown.pctChange),
  };
}

export const LESSON_07_SCRIPT: TutorScript = {
  "s07-convexity": {
    enter: ({ request }) => {
      const f = bondFacts(request);
      return {
        text:
          `Here's the idea behind convexity [Slide 7.5]. Take the ${f.coupon}, ${f.maturity} Treasury from [Slide 7.3]: at a ${f.yield} yield it's worth ${f.price}. ` +
          `If rates rise 1%, the price falls ${f.up.replace("−", "")}. If they fall 1%, it climbs ${f.down.replace("+", "")}. ` +
          `Same-sized move, bigger gain than loss. That lopsided response is convexity. Turn on the ±1% Rate Shock and drag the yield to watch it.`,
      };
    },
    "explain:*": ({ request }) => {
      const f = bondFacts(request);
      return {
        text:
          `You've set the yield to ${f.yield}, so the bond is worth ${f.price}. The curve bends: each extra 1% of yield takes off less than the 1% before it. ` +
          `From here, a 1% rise moves the price ${f.up} and a 1% fall moves it ${f.down}. The gain beats the loss, which is convexity [Slide 7.5].`,
      };
    },
    continue: ({ request }) => {
      const f = bondFacts(request);
      return {
        text:
          `Good. You've seen convexity at a ${f.yield} yield. Next in the Lesson: why longer maturities [Slide 7.6] and lower coupons [Slide 7.7] make a bond more sensitive to the same rate move. ` +
          `Open the full Lesson to keep going.`,
      };
    },
    "detour:lower-coupon": ({ request }) => {
      const f = bondFacts(request);
      return {
        text:
          `Quick detour. A lower coupon means more of the bond's value sits in the $1,000 paid at the very end, and the furthest cash flows are the ones a rate change hits hardest [Slide 7.7]. ` +
          `Try it: drop the coupon below ${f.coupon} and watch the ±1% swings widen. We're still on convexity.`,
      };
    },
  },
};
