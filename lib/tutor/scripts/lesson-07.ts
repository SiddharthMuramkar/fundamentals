import { pct, signedPct, usd } from "@/lib/format";
import { applyStageOps, type StageOp, type StageState } from "@/lib/stage/stage";
import {
  BOND_PRICER_DEFAULTS,
  BOND_PRICER_PRESETS,
  bondPricer,
  defaultSpread,
  gradeQuiz,
  LESSON_07_DEFAULT_QUIZ,
  LESSON_07_PRICING_QUIZ,
  QUIZ_DEFAULTS,
  type BondPricerInputs,
  type QuizProps,
} from "@/lib/widget-math";
import type { TutorRequest, WidgetSnapshot } from "../source";
import type { ScriptEntry, TutorScript } from "../scripted";

/*
 * Lesson 7 script: all 12 Steps for the Lesson screen (#19), plus the hero's
 * one-Step variant (#12). Every number is computed from the inputs on the
 * Stage (Widget Snapshot) through the math module, never hardcoded.
 *
 * Each Step has an `enter` Turn (its Stage operations + opening text).
 * `continue` on Step N is Step N+1's `enter`, carrying its `stepId`: one Turn
 * that spans the Step change. Detours never set `stepId` or Stage operations.
 */

type Detour = { id: string; text: string };

/** Hero Detour chip (id → text). */
export const LESSON_07_DETOURS = {
  "lower-coupon": "Wait — why does a lower coupon move more?",
} as const;

/** Suggested Detour chips per Step, in display order. */
export const LESSON_07_STEP_DETOURS: Record<string, readonly Detour[]> = {
  "s07-promise": [{ id: "who-promises", text: "Does it matter who makes the promise?" }],
  "s07-contractual-default": [{ id: "print-currency", text: "Why can't every government be default-free?" }],
  "s07-risk-free-bond": [{ id: "above-par", text: "Why does it sell for more than $1,000?" }],
  "s07-ytm": [{ id: "which-yield", text: "Which yield should I trust?" }],
  "s07-convexity": [{ id: "lower-coupon", text: LESSON_07_DETOURS["lower-coupon"] }],
  "s07-propositions": [{ id: "zero-coupon", text: "What about a bond with no coupon at all?" }],
  "s07-quiz-pricing": [{ id: "hint", text: "Can I get a hint?" }],
  "s07-default-spread": [{ id: "spreads-move", text: "Why do spreads change from year to year?" }],
  "s07-bbb-bond": [{ id: "high-yield", text: "What makes a bond “high yield”?" }],
  "s07-floating": [{ id: "imperfect-reset", text: "What if the rate doesn't reset perfectly?" }],
  "s07-quiz-default": [{ id: "hint", text: "Can I get a hint?" }],
  "s07-recap": [{ id: "lesson-8", text: "What's different about equity?" }],
};

const CONVEXITY = BOND_PRICER_PRESETS["7.5-convexity"].inputs;
const TREASURY = BOND_PRICER_PRESETS["7.3-treasury"].inputs;
const BBB = BOND_PRICER_PRESETS["7.10-bbb"].inputs;

function bondInputs(request: TutorRequest): BondPricerInputs {
  return { ...BOND_PRICER_DEFAULTS, ...(request.snapshot?.inputs as Partial<BondPricerInputs> | undefined) };
}

function bondFacts(request: TutorRequest) {
  const inputs = bondInputs(request);
  const out = bondPricer({ ...inputs, shock: 0.01 });
  const shock = out.shock!;
  return {
    inputs,
    out,
    yield: pct(out.yield),
    price: usd(out.price),
    coupon: pct(inputs.coupon),
    maturity: `${inputs.maturity}-year`,
    up: signedPct(shock.ratesUp.pctChange),
    down: signedPct(shock.ratesDown.pctChange),
  };
}

/** Price change for a +1% rate move on the learner's bond, at another maturity or coupon. */
function upMove(inputs: BondPricerInputs, patch: Partial<BondPricerInputs>) {
  return signedPct(bondPricer({ ...inputs, ...patch, shock: 0.01 }).shock!.ratesUp.pctChange);
}

const showBond = (props: Record<string, unknown>, inputs: BondPricerInputs, preset?: string): StageOp => ({
  op: "show_widget",
  widget: "bond-pricer",
  props,
  inputs: { ...inputs },
  ...(preset ? { preset } : {}),
});
const showQuiz = (props: QuizProps): StageOp => ({ op: "show_widget", widget: "quiz", props, inputs: { ...QUIZ_DEFAULTS } });
const CLEAR: StageOp[] = [{ op: "clear_stage" }];

/** Shared quiz replies: grade with the same grader the Widget uses, never change Step. */
function quizEntries(quiz: QuizProps, explain: Record<string, string>): Record<string, ScriptEntry> {
  return {
    submit_quiz: ({ request }) => {
      const action = request.trigger.kind === "widget_action" ? request.trigger.action : null;
      const answers = action?.type === "submit_quiz" ? action.answers : (request.snapshot?.inputs as Record<string, string>) ?? {};
      const grade = gradeQuiz(quiz.questions, answers);
      const misses = grade.results.filter((r) => r.status === "incorrect").map((r) => r.id);
      return {
        text: grade.allCorrect
          ? `${grade.correct} of ${grade.graded} correct. Nicely done; that's the material from ${quiz.questions.map((q) => `[Slide ${q.slide}]`).join(" and ")} locked in. Press Continue when you're ready.`
          : `${grade.correct} of ${grade.graded} correct. Have another look at ${misses.join(" and ")}: open Explain this for the worked answer, change your answer and submit again.`,
      };
    },
    ...Object.fromEntries(Object.entries(explain).map(([qid, text]) => [`explain:question:${qid}`, () => ({ text })])),
    "explain:*": () => ({ text: `Submit your answers first; then Explain this opens the worked answer for each question.` }),
    "detour:hint": () => ({
      text: `A nudge, not the answer: work each question from the Slide it cites, ${quiz.questions.map((q) => `[Slide ${q.slide}]`).join(" and ")}. We're still on this check.`,
    }),
  };
}

/** Opening Turn per Step: Stage operations, then text templated from the Stage those operations produce. */
const ENTER: Record<string, ScriptEntry> = {
  "s07-promise": () => ({
    stageOps: CLEAR,
    text:
      `Welcome to Lesson 7. Someone promises you $30 a year for 10 years, plus $1,000 at the end [Slide 7.1]. ` +
      `What would you pay for that promise today? And does it matter who is making it? Hold on to your answer and press Continue when you're ready.`,
  }),
  "s07-contractual-default": () => ({
    stageOps: CLEAR,
    text:
      `That promise is a contractual claim: the cash flows are fixed in advance, either as set coupons or tied to an index [Slide 7.1]. ` +
      `If the promise can't be broken, it's risk-free. Only a government that prints its own currency can make that kind of promise, and not every such government does [Slide 7.2]. ` +
      `Anyone else's promise carries default risk, which we'll price later in the Lesson.`,
  }),
  "s07-risk-free-bond": ({ request }) => {
    const f = bondFacts(request);
    return {
      stageOps: [showBond({ credit: "off", damodaranPreset: "7.3-treasury" }, TREASURY, "7.3-treasury")],
      text:
        `Here's the promise as a bond: a ${f.coupon} coupon, ${f.maturity} Treasury [Slide 7.3]. Price it as an annuity of $30 plus the $1,000 at maturity, discounted at the ${f.yield} risk-free rate: ${f.price}. ` +
        `Notice it sells above $1,000. Why do you think that is? Drag the yield and watch the price cross par.`,
    };
  },
  "s07-ytm": ({ request }) => {
    const f = bondFacts(request);
    return {
      stageOps: [{ op: "patch_widget", inputs: { ...CONVEXITY, shock: 0 }, props: { damodaranPreset: "7.5-convexity" } }],
      text:
        `Now flip it around [Slide 7.4]. The bond trades at ${f.price}. What rate makes the promised cash flows worth exactly that? That rate is the yield to maturity. ` +
        `Drag the market yield until the price matches, then compare it with the simpler current yield: the $30 coupon ÷ price = ${pct(f.out.currentYield)}.`,
    };
  },
  "s07-convexity": ({ request }) => {
    const f = bondFacts(request);
    return {
      stageOps: [{ op: "patch_widget", inputs: { ...CONVEXITY }, props: { damodaranPreset: "7.5-convexity" } }],
      text:
        `Here's the idea behind convexity [Slide 7.5]. Take the ${f.coupon}, ${f.maturity} Treasury from [Slide 7.3]: at a ${f.yield} yield it's worth ${f.price}. ` +
        `If rates rise 1%, the price falls ${f.up.replace("−", "")}. If they fall 1%, it climbs ${f.down.replace("+", "")}. ` +
        `Same-sized move, bigger gain than loss. That lopsided response is convexity. Turn on the ±1% Rate Shock and drag the yield to watch it.`,
    };
  },
  "s07-propositions": ({ request }) => {
    const f = bondFacts(request);
    const m = (maturity: number) => upMove(f.inputs, { maturity });
    return {
      stageOps: [{ op: "patch_widget", inputs: { ...CONVEXITY } }],
      text:
        `Two rules of thumb. First, the longer the maturity, the more a rate change moves the price [Slide 7.6]. Predict before you look, then tap 1y, 5y, 10y and 30y: ` +
        `a 1% rise moves the price ${m(1)}, ${m(5)}, ${m(10)} and ${m(30)}. ` +
        `Second, the lower the coupon, the more sensitive the bond [Slide 7.7]: at ${f.maturity}, a 0% coupon moves ${upMove(f.inputs, { coupon: 0 })} against ${upMove(f.inputs, { coupon: 0.06 })} for a 6% coupon.`,
    };
  },
  "s07-quiz-pricing": () => ({
    stageOps: [showQuiz(LESSON_07_PRICING_QUIZ)],
    text: `Time for a quick check: one ranking question on rate sensitivity [Slide 7.6] and one pricing calculation [Slide 7.10]. Answer both and submit; grading is instant.`,
  }),
  "s07-default-spread": ({ request }) => {
    const f = bondFacts(request);
    const s = (r: "AAA" | "BBB" | "BB") => pct(defaultSpread(r, f.inputs.spreadYear));
    return {
      stageOps: [showBond({ credit: "on", damodaranPreset: "7.10-bbb" }, { ...CONVEXITY, shock: 0, rating: "AAA", spreadYear: 2015 })],
      text:
        `Most promises can be broken. To price that, discount at the risk-free rate plus a default spread [Slide 7.8]. ` +
        `The spread climbs as the rating falls [Slide 7.9]: in ${f.inputs.spreadYear}, AAA paid ${s("AAA")}, BBB ${s("BBB")} and BB ${s("BB")}. ` +
        `I've put the rating selector on the Stage at AAA, where the bond is worth ${f.price}. Walk it down the ladder and switch years to see spreads move.`,
    };
  },
  "s07-bbb-bond": ({ request }) => {
    const f = bondFacts(request);
    const downgraded = bondPricer({ ...f.inputs, rating: "BB+" });
    return {
      stageOps: [{ op: "patch_widget", inputs: { ...BBB }, props: { damodaranPreset: "7.10-bbb" } }],
      text:
        `Damodaran's BBB bond [Slide 7.10]: the same 3% coupon, 10-year promise, discounted at ${pct(f.inputs.rf)} + ${pct(f.out.spread)} = ${f.yield}. It's worth ${f.price}. ` +
        `Now let it slip to BB+, below investment grade [Slide 7.11]. Market rates haven't moved, yet the price drops to ${usd(downgraded.price)}. Try it with the rating selector.`,
    };
  },
  "s07-floating": () => ({
    stageOps: CLEAR,
    text:
      `One more kind of promise. A floating rate bond resets its coupon to the market rate each period, so there's nothing left to discount differently: it trades at par [Slide 7.12]. ` +
      `Even with imperfect resets it stays far closer to par than the fixed-rate bonds you've been shocking.`,
  }),
  "s07-quiz-default": () => ({
    stageOps: [showQuiz(LESSON_07_DEFAULT_QUIZ)],
    text: `Last check: price a downgraded bond with a rating lookup [Slide 7.9], and one question on floaters [Slide 7.12].`,
  }),
  "s07-recap": () => {
    const t = bondPricer({ ...TREASURY, shock: 0 });
    const c = bondPricer(CONVEXITY).shock!;
    const b = bondPricer(BBB);
    return {
      stageOps: CLEAR,
      text:
        `To recap: a bond is a promise priced by discounting its cash flows, ${usd(t.price)} for the 3% Treasury at ${pct(TREASURY.rf)} [Slide 7.3]. ` +
        `Prices move more when rates fall than when they rise, ${signedPct(c.ratesDown.pctChange)} against ${signedPct(c.ratesUp.pctChange)} [Slide 7.5], and longer maturities and lower coupons move most. ` +
        `Default risk adds a spread: the BBB bond is worth ${usd(b.price)} [Slide 7.10]. Next, Lesson 8: what if the cash flow isn't promised at all?`,
    };
  },
};

export const LESSON_07_STEPS = Object.keys(ENTER);

/** The Stage as the learner sees it, rebuilt from the Snapshot (props aren't in it; enter texts only read inputs). */
function stageFrom(snapshot: WidgetSnapshot | null): StageState {
  return { live: snapshot ? { widget: snapshot.widget, props: {}, inputs: { ...snapshot.inputs } } : null, version: snapshot?.stageVersion ?? 0 };
}

/** Step `stepId`'s enter Turn, with text templated from the Stage its operations produce. */
function arrive(stepId: string, request: TutorRequest) {
  const ops = ENTER[stepId]({ request }).stageOps ?? [];
  const stage = applyStageOps(stageFrom(request.snapshot), ops);
  const snapshot: WidgetSnapshot | null = stage.live
    ? { widget: stage.live.widget, stageVersion: stage.version, inputs: stage.live.inputs, log: [], dropped: 0 }
    : null;
  const { text } = ENTER[stepId]({ request: { ...request, stepId, trigger: { kind: "enter" }, snapshot } });
  return { text, stageOps: ops };
}

/** Bridge from the Step being left into the next one, templated from the learner's inputs. */
const BRIDGE: Partial<Record<string, ScriptEntry>> = {
  "s07-convexity": ({ request }) => ({ text: `Good. You've seen convexity at a ${bondFacts(request).yield} yield.` }),
};

function continueFrom(i: number): ScriptEntry {
  const next = LESSON_07_STEPS[i + 1];
  if (!next) {
    return () => ({
      text: `That's Lesson 7 complete: you can price a promise, read its yield and price its default risk [Slide 7.10]. Lesson 8 picks up with claims that aren't promised at all.`,
    });
  }
  return ({ request }) => {
    const bridge = BRIDGE[LESSON_07_STEPS[i]]?.({ request }).text;
    const { text, stageOps } = arrive(next, request);
    return { text: bridge ? `${bridge} ${text}` : text, stageOps, stepId: next };
  };
}

const bondExplain: ScriptEntry = ({ request }) => {
  const f = bondFacts(request);
  return {
    text:
      `You've set the yield to ${f.yield}, so the bond is worth ${f.price}. The curve bends: each extra 1% of yield takes off less than the 1% before it. ` +
      `From here, a 1% rise moves the price ${f.up} and a 1% fall moves it ${f.down}. The gain beats the loss, which is convexity [Slide 7.5].`,
  };
};

/** Per-Step replies besides enter/continue: Explain this and Detours. */
const EXTRA: Record<string, Record<string, ScriptEntry>> = {
  "s07-promise": {
    "detour:who-promises": () => ({
      text: `It matters a lot. The same $30 a year is worth less if the promiser might not pay [Slide 7.1]; we'll put a number on that with default spreads later. We're still on the opening question.`,
    }),
  },
  "s07-contractual-default": {
    "detour:print-currency": () => ({
      text: `A government that borrows in a currency it can't print can run out of money, and even one that can print may choose to default rather than inflate [Slide 7.2]. We're still on contractual claims.`,
    }),
  },
  "s07-risk-free-bond": {
    "explain:*": ({ request }) => {
      const f = bondFacts(request);
      return {
        text: `At a ${f.yield} yield the bond is worth ${f.price}: $30 a year discounted for ${f.inputs.maturity} years plus $1,000 discounted back from year ${f.inputs.maturity} [Slide 7.3]. Raise the yield and every cash flow is worth less today.`,
      };
    },
    "detour:above-par": ({ request }) => {
      const f = bondFacts(request);
      return {
        text: `Because the coupon (${f.coupon}) pays more than the market rate (${pct(f.inputs.rf)}). Buyers bid the price above $1,000 until the extra coupon is paid for [Slide 7.3]. Set the yield equal to the coupon and it trades exactly at par. Still on this Step.`,
      };
    },
  },
  "s07-ytm": {
    "explain:*": ({ request }) => {
      const f = bondFacts(request);
      return {
        text: `At ${f.yield} the bond is worth ${f.price}, so its yield to maturity is ${pct(f.out.ytm)} and its current yield is ${pct(f.out.currentYield)} [Slide 7.4]. Current yield ignores the pull back to $1,000 at maturity; yield to maturity counts every cash flow.`,
      };
    },
    "detour:which-yield": () => ({
      text: `Yield to maturity: it's the rate that discounts every promised cash flow back to the price [Slide 7.4]. Current yield is a quick read of the coupon alone. Still on yield to maturity.`,
    }),
  },
  "s07-convexity": {
    "explain:*": bondExplain,
    "detour:lower-coupon": ({ request }) => {
      const f = bondFacts(request);
      return {
        text:
          `Quick detour. A lower coupon means more of the bond's value sits in the $1,000 paid at the very end, and the furthest cash flows are the ones a rate change hits hardest [Slide 7.7]. ` +
          `Try it: drop the coupon below ${f.coupon} and watch the ±1% swings widen. We're still on convexity.`,
      };
    },
  },
  "s07-propositions": {
    "explain:*": ({ request }) => {
      const f = bondFacts(request);
      return {
        text: `Your ${f.coupon}, ${f.maturity} bond moves ${f.up} if rates rise 1%. Longer maturities [Slide 7.6] and lower coupons [Slide 7.7] push more of its value further out, where discounting bites hardest.`,
      };
    },
    "detour:zero-coupon": ({ request }) => {
      const f = bondFacts(request);
      return {
        text: `A zero-coupon bond is the extreme case of Proposition 2: all its value sits at maturity, so it's the most sensitive of all. At ${f.maturity} it moves ${upMove(f.inputs, { coupon: 0 })} for a 1% rise [Slide 7.7]. Still on the propositions.`,
      };
    },
  },
  "s07-quiz-pricing": quizEntries(LESSON_07_PRICING_QUIZ, {
    q1: `Both 30-year bonds fall more than the 5-year: longer maturity, more sensitivity [Slide 7.6]. Between them, the 3% coupon falls most because more of its value comes at the end [Slide 7.7].`,
    q2: `Discount the promised cash flows at 2.5% + 1.75% = 4.25%: 30 × PV(A, 10, 4.25%) + 1,000 / 1.0425^10 [Slide 7.10].`,
  }),
  "s07-default-spread": {
    "explain:*": ({ request }) => {
      const f = bondFacts(request);
      return {
        text: `At ${f.inputs.rating === "none" ? "no rating" : f.inputs.rating} the spread is ${pct(f.out.spread)}, so the bond is discounted at ${f.yield} and worth ${f.price} [Slide 7.9]. Lower ratings mean wider spreads and lower prices [Slide 7.8].`,
      };
    },
    "detour:spreads-move": () => ({
      text: `Spreads are the market's price of default risk, and that price rises when investors get nervous and falls when they relax. Compare the BBB row across 2015, 2016 and 2017 [Slide 7.9]. Still on default spreads.`,
    }),
  },
  "s07-bbb-bond": {
    "explain:*": ({ request }) => {
      const f = bondFacts(request);
      return {
        text: `The bond is discounted at ${pct(f.inputs.rf)} + ${pct(f.out.spread)} = ${f.yield}, so it's worth ${f.price} against ${usd(f.out.riskFreePrice)} for the same promise from the Treasury [Slide 7.10]. The gap is the price of default risk.`,
      };
    },
    "detour:high-yield": () => ({
      text: `Anything rated below BBB is below investment grade; the lower classes get called high yield, because their prices are low enough to promise high yields [Slide 7.11]. Still on the BBB bond.`,
    }),
  },
  "s07-floating": {
    "detour:imperfect-reset": () => ({
      text: `Then it drifts a little from par between resets, but far less than a fixed-rate bond would, because the coupon catches up at the next reset [Slide 7.12]. Still on floating rate bonds.`,
    }),
  },
  "s07-quiz-default": quizEntries(LESSON_07_DEFAULT_QUIZ, {
    q1: `Look up BB+ in the 2015 column: 2.75% [Slide 7.9]. Discount at 2.5% + 2.75% = 5.25%. The price falls with no change in market rates [Slide 7.11].`,
    q2: `Each reset pays the market rate, so discounting at that same rate gives back the face value [Slide 7.12].`,
  }),
  "s07-recap": {
    "detour:lesson-8": () => ({
      text: `A bond's cash flows are promised; equity's are whatever is left after everyone else is paid. That changes how you value it, and it's where Lesson 8 starts [Slide 7.1]. Still on the recap.`,
    }),
  },
};

export const LESSON_07_SCRIPT: TutorScript = Object.fromEntries(
  LESSON_07_STEPS.map((id, i) => [id, { enter: ENTER[id], continue: continueFrom(i), ...EXTRA[id] }]),
);

/**
 * The hero demos one Step (convexity) with a fixed Stage, so its Continue
 * points to the full Lesson instead of changing Step.
 */
export const LESSON_07_HERO_SCRIPT: TutorScript = {
  ...LESSON_07_SCRIPT,
  "s07-convexity": {
    ...LESSON_07_SCRIPT["s07-convexity"],
    enter: ({ request }) => ({ text: ENTER["s07-convexity"]({ request }).text }),
    continue: ({ request }) => {
      const f = bondFacts(request);
      return {
        text:
          `Good. You've seen convexity at a ${f.yield} yield. Next in the Lesson: why longer maturities [Slide 7.6] and lower coupons [Slide 7.7] make a bond more sensitive to the same rate move. ` +
          `Open the full Lesson to keep going.`,
      };
    },
  },
};
