import { describe, expect, it } from "vitest";
import {
  CASH_FLOW_TIMELINE_DEFAULTS,
  CASH_FLOW_TIMELINE_PRESETS,
  CASH_FLOW_TIMELINE_TARGETS,
  cashFlowTimeline,
  cashFlowTimelineSchema,
  DAMODARAN_TIMELINE_PRESET,
  FREQUENCIES,
  type CashFlowTimelineInputs,
} from "@/lib/widget-math";

const cents = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.01);

const bond: CashFlowTimelineInputs = {
  r: 0.02,
  frequency: "annual",
  parts: [
    { type: "annuity", amount: 30, start: 1, n: 10 },
    { type: "simple", amount: 1000, start: 10, n: 1 },
  ],
};

describe("cash-flow-timeline Widget math", () => {
  it("lays every year from 1 to the last flow on the timeline, summing parts that share a year", () => {
    const out = cashFlowTimeline(bond);
    expect(out.flows.map((f) => f.t)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(out.flows[0].amount).toBe(30);
    expect(out.flows[9].amount).toBe(1030);
    expect(out.nominal).toBe(1300);
  });

  it("a bond is an annuity plus a simple cash flow: $1,089.83 (Slides 6.5, 7.3)", () => {
    const out = cashFlowTimeline(bond);
    cents(out.total, 1089.83);
    expect(out.parts).toHaveLength(2);
    cents(out.parts[1].pv, 1000 / Math.pow(1.02, 10));
  });

  it("the shortcut equals payment-by-payment discounting under every frequency", () => {
    for (const frequency of FREQUENCIES) {
      const out = cashFlowTimeline({ ...bond, r: 0.07, frequency });
      expect(out.shortcut).toBeCloseTo(out.total, 8);
      expect(out.flows.reduce((s, f) => s + f.pv, 0)).toBeCloseTo(out.total, 10);
    }
  });

  it("continuous compounding discounts each flow by e^(−rt)", () => {
    const out = cashFlowTimeline({ ...bond, r: 0.1, frequency: "continuous" });
    expect(out.flows[1].df).toBeCloseTo(0.8187307531, 9);
    expect(out.ear * 100).toBeCloseTo(10.5171, 4);
  });

  it("a gap year shows as a zero flow, and annuities starting later are deferred", () => {
    const out = cashFlowTimeline({
      r: 0.1,
      frequency: "annual",
      parts: [{ type: "annuity", amount: 100, start: 3, n: 2 }],
    });
    expect(out.flows.map((f) => f.amount)).toEqual([0, 0, 100, 100]);
    cents(out.total, 100 / 1.1 ** 3 + 100 / 1.1 ** 4);
    expect(out.shortcut).toBeCloseTo(out.total, 8);
  });

  it("clamps flows to the last year on the timeline", () => {
    const out = cashFlowTimeline({ r: 0.05, frequency: "annual", parts: [{ type: "annuity", amount: 10, start: 25, n: 30 }] });
    expect(out.flows.at(-1)!.t).toBe(30);
  });
});

describe("cash-flow-timeline Presets (golden values from the Slides)", () => {
  it("Damodaran's example is the Slide 6.10 annuity", () => {
    expect(DAMODARAN_TIMELINE_PRESET).toBe("6.10-annuity");
  });

  it("defaults are the Slide 6.4 timeline: $100 a year for 4 years", () => {
    const out = cashFlowTimeline(CASH_FLOW_TIMELINE_DEFAULTS);
    expect(out.flows.map((f) => f.amount)).toEqual([100, 100, 100, 100]);
  });

  for (const [id, preset] of Object.entries(CASH_FLOW_TIMELINE_PRESETS)) {
    it(`${id} reproduces its Slide's stated figures`, () => {
      const out = cashFlowTimeline(preset.inputs);
      const e = preset.expect as { total?: number; ear?: number; tolerance: number };
      if (e.total !== undefined) expect(Math.abs(out.total - e.total)).toBeLessThanOrEqual(e.tolerance);
      if (e.ear !== undefined) expect(Math.abs(out.ear - e.ear)).toBeLessThanOrEqual(e.tolerance);
    });
  }

  it("6.10 annuity is $3,791 to the dollar", () => {
    expect(Math.round(cashFlowTimeline(CASH_FLOW_TIMELINE_PRESETS["6.10-annuity"].inputs).total)).toBe(3791);
  });
});

describe("cash-flow-timeline schema and targets", () => {
  it("declares ranges for the rate, the frequency and up to 3 parts", () => {
    expect(cashFlowTimelineSchema.r).toMatchObject({ type: "number", min: 0, max: 0.25 });
    expect(cashFlowTimelineSchema.frequency).toMatchObject({ type: "enum", options: ["annual", "semiannual", "monthly", "continuous"] });
    expect(cashFlowTimelineSchema.parts).toMatchObject({ type: "list", maxItems: 3 });
    expect(cashFlowTimelineSchema.parts.item.type).toMatchObject({ type: "enum", options: ["simple", "annuity"] });
  });

  it("declares the catalog's explainable targets", () => {
    expect(CASH_FLOW_TIMELINE_TARGETS).toEqual(expect.arrayContaining(["stat:sum", "stat:shortcut", "stat:ear", "bar:t1", "part:0"]));
  });
});
