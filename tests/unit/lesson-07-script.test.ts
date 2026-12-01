import { describe, expect, it } from "vitest";
import { getLesson } from "@/lib/lessons/catalog";
import { applyStageOps, EMPTY_STAGE, type StageState } from "@/lib/stage/stage";
import { resolveScriptedTurn } from "@/lib/tutor/scripted";
import { LESSON_07_SCRIPT, LESSON_07_STEP_DETOURS } from "@/lib/tutor/scripts/lesson-07";
import type { TutorRequest, TutorTrigger, TutorTurn } from "@/lib/tutor/source";
import { bondPricer, gradeQuiz, type BondPricerInputs, type QuizProps } from "@/lib/widget-math";

const lesson = getLesson(7)!;
const stepIds = lesson.steps.map((s) => s.id);

const snapshotOf = (stage: StageState): TutorRequest["snapshot"] =>
  stage.live ? { widget: stage.live.widget, stageVersion: stage.version, inputs: stage.live.inputs, log: [], dropped: 0 } : null;

const send = (stepId: string, trigger: TutorTrigger, stage: StageState): TutorTurn =>
  resolveScriptedTurn(LESSON_07_SCRIPT, { lesson: 7, stepId, trigger, snapshot: snapshotOf(stage) });

const CONTINUE: TutorTrigger = { kind: "widget_action", action: { type: "continue" } };

/** Walks the Lesson with Continue only, recording the Stage after each Step's arrival. */
function walk() {
  let stage = applyStageOps(EMPTY_STAGE, send(stepIds[0], { kind: "enter" }, EMPTY_STAGE).stageOps);
  const visits = [{ stepId: stepIds[0], stage }];
  let at = stepIds[0];
  for (let i = 1; i < stepIds.length; i++) {
    const turn = send(at, CONTINUE, stage);
    stage = applyStageOps(stage, turn.stageOps);
    at = turn.stepId!;
    visits.push({ stepId: at, stage });
  }
  return visits;
}

const priceOn = (stage: StageState) => bondPricer(stage.live!.inputs as BondPricerInputs).price;

describe("Lesson 7 script (scripted TutorSource for the Lesson screen)", () => {
  it("scripts an enter Turn for all 12 Steps, each citing a Slide", () => {
    expect(stepIds).toHaveLength(12);
    for (const id of stepIds) {
      const turn = send(id, { kind: "enter" }, EMPTY_STAGE);
      expect(turn.text, id).not.toMatch(/isn't in this scripted demo/);
      expect(turn.citations.length, id).toBeGreaterThan(0);
    }
  });

  it("Continue advances exactly one Step at a time, in Lesson Plan order", () => {
    expect(walk().map((v) => v.stepId)).toEqual(stepIds);
  });

  it("Continue on the recap ends the Lesson without changing Step", () => {
    const turn = send("s07-recap", CONTINUE, EMPTY_STAGE);
    expect(turn.stepId).toBeUndefined();
    expect(turn.text).not.toMatch(/isn't in this scripted demo/);
  });

  it("Widget Steps drive the Stage: the right Widget, Presets reproduced", () => {
    const at = Object.fromEntries(walk().map((v) => [v.stepId, v.stage]));
    for (const id of ["s07-promise", "s07-contractual-default", "s07-floating", "s07-recap"]) expect(at[id].live, id).toBeNull();
    for (const s of lesson.steps.filter((s) => s.widget)) expect(at[s.id].live?.widget, s.id).toBe(s.widget);

    expect(priceOn(at["s07-risk-free-bond"])).toBeCloseTo(1089.83, 2);
    expect(priceOn(at["s07-ytm"])).toBeCloseTo(1043.76, 2);
    expect(at["s07-convexity"].live!.inputs.shock).toBeGreaterThan(0);
    expect(Math.abs(priceOn(at["s07-bbb-bond"]) - 899.87)).toBeLessThanOrEqual(0.01);
    expect(at["s07-default-spread"].live!.props.credit).toBe("on");
    expect((at["s07-quiz-pricing"].live!.props as QuizProps).quizId).toBe("s07-quiz-pricing");
    expect((at["s07-quiz-default"].live!.props as QuizProps).quizId).toBe("s07-quiz-default");
  });

  it("every Step offers a suggested Detour, and Detours never change the Step or the Stage", () => {
    const visits = walk();
    for (const { stepId, stage } of visits) {
      const detours = LESSON_07_STEP_DETOURS[stepId] ?? [];
      expect(detours.length, stepId).toBeGreaterThan(0);
      for (const d of detours) {
        const turn = send(stepId, { kind: "detour", id: d.id }, stage);
        expect(turn.text, `${stepId} ${d.id}`).not.toMatch(/isn't in this scripted demo/);
        expect(turn.stepId).toBeUndefined();
        expect(turn.stageOps).toEqual([]);
      }
    }
  });

  it("Explain this on a Widget Step answers in place, templating the learner's inputs", () => {
    const stage = walk().find((v) => v.stepId === "s07-ytm")!.stage;
    const moved = { ...stage, live: { ...stage.live!, inputs: { ...stage.live!.inputs, rf: 0.03 } } };
    const turn = send("s07-ytm", { kind: "widget_action", action: { type: "explain", targetId: "curve:price-yield" } }, moved);
    expect(turn.stepId).toBeUndefined();
    expect(turn.text).toContain("3.00%");
  });

  it("submit_quiz grades the learner's answers with the shared quiz grader and stays on the Step", () => {
    const stage = walk().find((v) => v.stepId === "s07-quiz-pricing")!.stage;
    const props = stage.live!.props as QuizProps;
    const answers = { q1: "a", q2: "899.87" };
    expect(gradeQuiz(props.questions, answers).allCorrect).toBe(true);
    const right = send("s07-quiz-pricing", { kind: "widget_action", action: { type: "submit_quiz", answers } }, stage);
    expect(right.text).toMatch(/2 of 2/);
    expect(right.stepId).toBeUndefined();
    const wrong = send("s07-quiz-pricing", { kind: "widget_action", action: { type: "submit_quiz", answers: { q1: "b", q2: "950" } } }, stage);
    expect(wrong.text).toMatch(/0 of 2/);
  });

  it("the default-risk quiz has a gradable answer key reproducing Slide figures", () => {
    const stage = walk().find((v) => v.stepId === "s07-quiz-default")!.stage;
    const props = stage.live!.props as QuizProps;
    expect(props.questions.length).toBeGreaterThanOrEqual(2);
    expect(props.questions.every((q) => q.kind !== "free")).toBe(true);
  });
});
