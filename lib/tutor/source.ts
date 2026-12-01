import type { WidgetAction } from "@/components/widgets/types";
import type { SlideRef } from "@/lib/slides/parse";
import type { StageOp, WidgetId, WidgetInputs } from "@/lib/stage/stage";

export type { WidgetAction };

/*
 * TutorSource: the single seam between the Lesson screen and whatever produces
 * tutor Turns. The scripted demo (#19) implements it now; the Tutor turn
 * pipeline (#5) swaps in a real implementation later. Client-safe types only.
 */

/** What starts a Turn. */
export type TutorTrigger =
  | { kind: "enter" }
  | { kind: "detour"; id: string }
  /** One of the four Widget Actions (#3), defined with the Widget contract. */
  | { kind: "widget_action"; action: WidgetAction };

/** A suggested Detour chip: trigger id + the learner's question. */
export type SuggestedDetour = { id: string; text: string };

/** Learner inputs + changes since the tutor's last Turn. Never computed results. */
export type WidgetSnapshot = {
  widget: WidgetId;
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
  citations: SlideRef[];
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

/**
 * Flat trigger key (spec #8): `enter`, `explain:<targetId>`, `continue`,
 * `detour:<id>`, `submit_quiz`, plus `choose:<optionId>`.
 * The scripted tutor keys its script on these.
 */
export function triggerKey(trigger: TutorTrigger): string {
  switch (trigger.kind) {
    case "enter":
      return trigger.kind;
    case "detour":
      return `detour:${trigger.id}`;
    case "widget_action": {
      const a = trigger.action;
      if (a.type === "explain") return `explain:${a.targetId}`;
      if (a.type === "choose") return `choose:${a.optionId}`;
      return a.type;
    }
  }
}
