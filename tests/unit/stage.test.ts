import { describe, expect, it } from "vitest";
import { applyStageOps, EMPTY_STAGE, learnerEditedInputs, stageReducer } from "@/lib/stage/stage";

describe("Stage reducer (#3 Stage operations)", () => {
  it("starts empty", () => {
    expect(EMPTY_STAGE.live).toBeNull();
    expect(EMPTY_STAGE.version).toBe(0);
  });

  it("show_widget places a live Widget with its props and inputs", () => {
    const s = stageReducer(EMPTY_STAGE, {
      op: "show_widget",
      widget: "bond-pricer",
      props: { mode: "price" },
      inputs: { coupon: 0.03, maturity: 10 },
    });
    expect(s.live).toEqual({ widget: "bond-pricer", props: { mode: "price" }, inputs: { coupon: 0.03, maturity: 10 } });
    expect(s.version).toBe(1);
  });

  it("show_widget carries an optional Preset", () => {
    const s = stageReducer(EMPTY_STAGE, {
      op: "show_widget",
      widget: "bond-pricer",
      props: {},
      inputs: {},
      preset: "7.3-treasury",
    });
    expect(s.live?.preset).toBe("7.3-treasury");
  });

  it("show_widget replaces the live Widget: at most one Widget on the Stage", () => {
    const a = stageReducer(EMPTY_STAGE, { op: "show_widget", widget: "bond-pricer", props: { mode: "ytm" }, inputs: { rf: 0.02 } });
    const b = stageReducer(a, { op: "show_widget", widget: "quiz", props: { questions: [] }, inputs: {} });
    expect(b.live).toEqual({ widget: "quiz", props: { questions: [] }, inputs: {} });
    expect(b.version).toBe(2);
  });

  it("patch_widget merges inputs and props into the live Widget", () => {
    const a = stageReducer(EMPTY_STAGE, {
      op: "show_widget",
      widget: "bond-pricer",
      props: { mode: "price", panel: "single" },
      inputs: { coupon: 0.03, rf: 0.025 },
    });
    const b = stageReducer(a, { op: "patch_widget", inputs: { rf: 0.035 }, props: { panel: "maturities" } });
    expect(b.live).toEqual({
      widget: "bond-pricer",
      props: { mode: "price", panel: "maturities" },
      inputs: { coupon: 0.03, rf: 0.035 },
    });
    expect(b.version).toBe(2);
    expect(a.live?.inputs).toEqual({ coupon: 0.03, rf: 0.025 });
  });

  it("patch_widget on an empty Stage changes nothing", () => {
    expect(stageReducer(EMPTY_STAGE, { op: "patch_widget", inputs: { rf: 0.03 } })).toBe(EMPTY_STAGE);
  });

  it("clear_stage removes the live Widget", () => {
    const a = stageReducer(EMPTY_STAGE, { op: "show_widget", widget: "quiz", props: {}, inputs: {} });
    const b = stageReducer(a, { op: "clear_stage" });
    expect(b.live).toBeNull();
    expect(b.version).toBe(2);
  });

  it("clear_stage on an empty Stage changes nothing", () => {
    expect(stageReducer(EMPTY_STAGE, { op: "clear_stage" })).toBe(EMPTY_STAGE);
  });

  it("applyStageOps applies a turn's operations in order", () => {
    const s = applyStageOps(EMPTY_STAGE, [
      { op: "show_widget", widget: "bond-pricer", props: {}, inputs: { rf: 0.02 } },
      { op: "patch_widget", inputs: { rf: 0.03 } },
    ]);
    expect(s.live?.inputs).toEqual({ rf: 0.03 });
    expect(s.version).toBe(2);
  });

  it("learner edits change the live Widget's inputs without counting as a Stage change", () => {
    const a = stageReducer(EMPTY_STAGE, { op: "show_widget", widget: "bond-pricer", props: {}, inputs: { rf: 0.02, coupon: 0.03 } });
    const b = learnerEditedInputs(a, { rf: 0.03 });
    expect(b.live?.inputs).toEqual({ rf: 0.03, coupon: 0.03 });
    expect(b.version).toBe(a.version);
    expect(learnerEditedInputs(EMPTY_STAGE, { rf: 0.03 })).toBe(EMPTY_STAGE);
  });
});
