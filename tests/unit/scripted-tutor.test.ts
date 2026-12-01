import { describe, expect, it } from "vitest";
import { triggerKey, type TutorRequest } from "@/lib/tutor/source";
import { createScriptedTutor, resolveScriptedTurn, type TutorScript } from "@/lib/tutor/scripted";
import { parseTurnText, spokenTurnText } from "@/lib/tutor/turn-text";
import { LESSON_07_SCRIPT } from "@/lib/tutor/scripts/lesson-07";
import { BOND_PRICER_DEFAULTS } from "@/lib/widget-math";

const snapshotAt = (rf: number): TutorRequest["snapshot"] => ({
  widget: "bond-pricer",
  stageVersion: 0,
  inputs: { ...BOND_PRICER_DEFAULTS, rf },
  log: [{ input: "rf", from: 0.02, to: rf }],
  dropped: 0,
});

const req = (trigger: TutorRequest["trigger"], rf = 0.02): TutorRequest => ({
  lesson: 7,
  stepId: "s07-convexity",
  trigger,
  snapshot: snapshotAt(rf),
});

describe("triggerKey", () => {
  it("maps triggers to the script keys from spec #8", () => {
    expect(triggerKey({ kind: "enter" })).toBe("enter");
    expect(triggerKey({ kind: "detour", id: "lower-coupon" })).toBe("detour:lower-coupon");
    expect(triggerKey({ kind: "widget_action", action: { type: "explain", targetId: "stat:price" } })).toBe("explain:stat:price");
    expect(triggerKey({ kind: "widget_action", action: { type: "continue" } })).toBe("continue");
    expect(triggerKey({ kind: "widget_action", action: { type: "submit_quiz", answers: {} } })).toBe("submit_quiz");
    expect(triggerKey({ kind: "widget_action", action: { type: "choose", optionId: "b" } })).toBe("choose:b");
  });
});

describe("spokenTurnText", () => {
  it("reads Citation markers as plain Slide refs for screen readers", () => {
    expect(spokenTurnText("See [Slide 7.5] and [Slide 7.10].")).toBe("See Slide 7.5 and Slide 7.10.");
  });
});

describe("parseTurnText", () => {
  it("splits [Slide N.M] markers into Citation segments", () => {
    expect(parseTurnText("See [Slide 7.5] and [Slide 7.10].")).toEqual([
      { type: "text", value: "See " },
      { type: "cite", ref: "7.5" },
      { type: "text", value: " and " },
      { type: "cite", ref: "7.10" },
      { type: "text", value: "." },
    ]);
  });
});

describe("resolveScriptedTurn (deterministic script keyed by stepId + trigger)", () => {
  const script: TutorScript = {
    "s-a": {
      enter: () => ({ text: "Hello [Slide 1.1]." }),
      "explain:*": ({ request }) => ({ text: `wild ${triggerKey(request.trigger)}` }),
      "explain:stat:price": () => ({ text: "exact" }),
      continue: () => ({ text: "on", stepId: "s-b", stageOps: [{ op: "clear_stage" }] }),
    },
  };
  const at = (trigger: TutorRequest["trigger"], stepId = "s-a"): TutorRequest => ({ lesson: 1, stepId, trigger, snapshot: null });

  it("collects Citations from the text", () => {
    expect(resolveScriptedTurn(script, at({ kind: "enter" }))).toEqual({ text: "Hello [Slide 1.1].", citations: ["1.1"], stageOps: [] });
  });

  it("prefers an exact key over the explain:* wildcard", () => {
    expect(resolveScriptedTurn(script, at({ kind: "widget_action", action: { type: "explain", targetId: "stat:price" } })).text).toBe("exact");
    expect(resolveScriptedTurn(script, at({ kind: "widget_action", action: { type: "explain", targetId: "stat:ytm" } })).text).toBe(
      "wild explain:stat:ytm",
    );
  });

  it("passes Step changes and Stage operations through", () => {
    expect(resolveScriptedTurn(script, at({ kind: "widget_action", action: { type: "continue" } }))).toMatchObject({
      stepId: "s-b",
      stageOps: [{ op: "clear_stage" }],
    });
  });

  it("answers an unscripted trigger with a fallback that keeps the Step", () => {
    const turn = resolveScriptedTurn(script, at({ kind: "detour", id: "nope" }, "s-z"));
    expect(turn.text).toMatch(/scripted/i);
    expect(turn.stepId).toBeUndefined();
  });
});

describe("Lesson 7 hero script (s07-convexity)", () => {
  it("opens on convexity, citing Slides 7.5 and 7.3", () => {
    const turn = resolveScriptedTurn(LESSON_07_SCRIPT, req({ kind: "enter" }));
    expect(turn.text).toMatch(/convexity/i);
    expect(turn.citations).toEqual(expect.arrayContaining(["7.5", "7.3"]));
  });

  it("templates the learner's current yield and price through the math module", () => {
    const turn = resolveScriptedTurn(LESSON_07_SCRIPT, req({ kind: "widget_action", action: { type: "explain", targetId: "curve:price-yield" } }, 0.03));
    expect(turn.text).toContain("3.00%");
    expect(turn.text).toContain("$1,000.00"); // 3% coupon at a 3% yield prices at par
  });

  it("answers the Detour without changing Step", () => {
    const turn = resolveScriptedTurn(LESSON_07_SCRIPT, req({ kind: "detour", id: "lower-coupon" }));
    expect(turn.text).toMatch(/coupon/i);
    expect(turn.stepId).toBeUndefined();
    expect(turn.citations).toContain("7.7");
  });

  it("mentions the current yield on Continue too", () => {
    const turn = resolveScriptedTurn(LESSON_07_SCRIPT, req({ kind: "widget_action", action: { type: "continue" } }, 0.045));
    expect(turn.text).toContain("4.50%");
  });
});

describe("createScriptedTutor (TutorSource with simulated streaming)", () => {
  const script: TutorScript = { s: { enter: () => ({ text: "one two three [Slide 7.5]" }) } };
  const request: TutorRequest = { lesson: 7, stepId: "s", trigger: { kind: "enter" }, snapshot: null };

  it("streams growing text, then resolves the full Turn", async () => {
    const seen: string[] = [];
    const turn = await createScriptedTutor(script, { chunkMs: 0 }).send(request, { onText: (t) => seen.push(t) });
    expect(turn).toEqual({ text: "one two three [Slide 7.5]", citations: ["7.5"], stageOps: [] });
    expect(seen.length).toBeGreaterThan(1);
    expect(seen[0].length).toBeLessThan(seen.at(-1)!.length);
    expect(seen.at(-1)).toBe(turn.text);
  });

  it("rejects when aborted", async () => {
    const ctl = new AbortController();
    const p = createScriptedTutor(script, { chunkMs: 5 }).send(request, { signal: ctl.signal });
    ctl.abort();
    await expect(p).rejects.toThrow(/abort/i);
  });
});
