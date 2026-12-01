import type { StageOp, WidgetInputs } from "@/lib/stage/stage";

/*
 * TutorSource: the single seam between the Lesson screen and whatever produces
 * tutor Turns. The scripted demo (#19) implements it now; the Tutor turn
 * pipeline (#5) swaps in a real implementation later. Client-safe types only.
 */

/** The four Widget Actions (#3). Adding one is a spec change. */
export type WidgetAction =
  | { action: "submit_quiz"; answers: Record<string, string | number> }
  | { action: "explain"; targetId: string }
  | { action: "choose"; optionId: string }
  | { action: "continue" };

/** What starts a Turn. */
export type TutorTrigger =
  | { kind: "enter" }
  | { kind: "detour"; id: string }
  | { kind: "message"; text: string }
  | ({ kind: "widget_action" } & WidgetAction);

/** Learner inputs + changes since the tutor's last Turn. Never computed results. */
export type WidgetSnapshot = {
  widget: string;
  /** Stage version the learner was looking at; a mismatch means a replaced Widget. */
  stageVersion: number;
  inputs: WidgetInputs;
  log: { input: string; from: unknown; to: unknown; by?: "tutor" }[];
  dropped: number;
};

export type TutorRequest = {
  lesson: number;
  stepId: string;
  trigger: TutorTrigger;
  snapshot: WidgetSnapshot | null;
};

export type TutorTurn = {
  text: string;
  /** Slide refs "N.M". */
  citations: string[];
  stageOps: StageOp[];
  /** Step id after the Turn, when the Turn changes Step (e.g. Continue). Detours never set it. */
  stepId?: string;
};

export type TutorSendOptions = {
  signal?: AbortSignal;
  /** Streamed text so far; lets the UI render a Turn while it "streams". */
  onText?: (textSoFar: string) => void;
};

export interface TutorSource {
  send(request: TutorRequest, options?: TutorSendOptions): Promise<TutorTurn>;
}
