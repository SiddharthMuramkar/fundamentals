import { describe, expect, it } from "vitest";
import {
  DAMODARAN_PAYOFF_PRESET,
  PAYOFF_DIAGRAM_DEFAULTS,
  PAYOFF_DIAGRAM_PRESETS,
  payoffDiagram,
  payoffDiagramSchema,
} from "@/lib/widget-math";

describe("payoff-diagram Widget math", () => {
  it("long call in the money: payoff, P&L, break-even and bounds", () => {
    const out = payoffDiagram({ type: "call", position: "buyer", strike: 50, premium: 5, priceAtExpiry: 70 });
    expect(out).toMatchObject({ payoff: 20, pnl: 15, breakEven: 55, maxGain: Infinity, maxLoss: 5, outcome: "gain" });
  });

  it("short put below break-even is a loss", () => {
    const out = payoffDiagram({ type: "put", position: "seller", strike: 50, premium: 5, priceAtExpiry: 40 });
    expect(out).toMatchObject({ payoff: 10, pnl: -5, breakEven: 45, maxGain: 5, maxLoss: 45, outcome: "loss" });
  });

  it("exactly at break-even the outcome is neither gain nor loss", () => {
    const out = payoffDiagram({ type: "call", position: "seller", strike: 50, premium: 5, priceAtExpiry: 55 });
    expect(out.pnl).toBe(0);
    expect(out.outcome).toBe("breakeven");
  });

  it("schema keeps the catalog input names and ranges", () => {
    expect(payoffDiagramSchema.strike).toMatchObject({ min: 1, max: 200 });
    expect(payoffDiagramSchema.premium).toMatchObject({ min: 0, max: 50 });
    expect(payoffDiagramSchema.priceAtExpiry).toMatchObject({ min: 0, max: 300 });
    expect(payoffDiagramSchema.type.options).toEqual(["call", "put"]);
    expect(payoffDiagramSchema.position.options).toEqual(["buyer", "seller"]);
  });

  it("defaults and Presets sit inside the schema ranges", () => {
    for (const inputs of [PAYOFF_DIAGRAM_DEFAULTS, ...Object.values(PAYOFF_DIAGRAM_PRESETS).map((p) => p.inputs)]) {
      for (const key of ["strike", "premium", "priceAtExpiry"] as const) {
        expect(inputs[key]).toBeGreaterThanOrEqual(payoffDiagramSchema[key].min);
        expect(inputs[key]).toBeLessThanOrEqual(payoffDiagramSchema[key].max);
      }
    }
  });

  it("Damodaran's Example is a long call (the Slide 9.3 diagram), unlike the defaults", () => {
    const preset = PAYOFF_DIAGRAM_PRESETS[DAMODARAN_PAYOFF_PRESET];
    expect(preset.slide).toBe("9.3");
    expect(preset.inputs).toMatchObject({ type: "call", position: "buyer" });
    expect(preset.inputs).not.toEqual(PAYOFF_DIAGRAM_DEFAULTS);
  });

  for (const [id, preset] of Object.entries(PAYOFF_DIAGRAM_PRESETS)) {
    it(`Preset ${id} reproduces its stated figures`, () => {
      expect(payoffDiagram(preset.inputs)).toMatchObject(preset.expect);
    });
  }
});
