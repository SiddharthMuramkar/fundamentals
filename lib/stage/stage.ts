/*
 * The Stage: right half of the Lesson screen. Holds at most one live Widget.
 * Only the tutor (via a TutorSource turn) changes it, through the three Stage
 * operations from #3 / ADR 0001. Pure and client/server-safe.
 */

import type { WidgetId } from "@/components/widgets/registry";

export type { WidgetId };

export type WidgetProps = Record<string, unknown>;
export type WidgetInputs = Record<string, unknown>;

/** A Widget as the tutor places it: shared by `show_widget` and the live Stage. */
export type WidgetMount = {
  widget: WidgetId;
  props: WidgetProps;
  inputs: WidgetInputs;
  /** Optional named Preset (#4). */
  preset?: string;
};

export type ShowWidget = { op: "show_widget" } & WidgetMount;
export type PatchWidget = { op: "patch_widget"; inputs?: WidgetInputs; props?: WidgetProps };
export type ClearStage = { op: "clear_stage" };
export type StageOp = ShowWidget | PatchWidget | ClearStage;

export type LiveWidget = WidgetMount;

export type StageState = {
  live: LiveWidget | null;
  /** Bumps on every effective change; stale-Snapshot checks and the mobile Stage-tab badge key off it. */
  version: number;
};

export const EMPTY_STAGE: StageState = { live: null, version: 0 };

export function stageReducer(state: StageState, op: StageOp): StageState {
  switch (op.op) {
    case "show_widget": {
      const live: LiveWidget = { widget: op.widget, props: { ...op.props }, inputs: { ...op.inputs } };
      if (op.preset !== undefined) live.preset = op.preset;
      return { live, version: state.version + 1 };
    }
    case "patch_widget": {
      if (!state.live) return state;
      return {
        live: {
          ...state.live,
          props: { ...state.live.props, ...op.props },
          inputs: { ...state.live.inputs, ...op.inputs },
        },
        version: state.version + 1,
      };
    }
    case "clear_stage":
      return state.live ? { live: null, version: state.version + 1 } : state;
  }
}

/**
 * The learner dragging a Widget's own controls. Updates the live inputs but is
 * not a Stage change (version unchanged): only the tutor changes the Stage.
 */
export function learnerEditedInputs(state: StageState, inputs: WidgetInputs): StageState {
  if (!state.live) return state;
  return { ...state, live: { ...state.live, inputs: { ...state.live.inputs, ...inputs } } };
}

export function applyStageOps(state: StageState, ops: readonly StageOp[]): StageState {
  return ops.reduce(stageReducer, state);
}
