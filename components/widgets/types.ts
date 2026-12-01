import type { ComponentType } from "react";
import type { SnapshotFormat } from "@/lib/tutor/snapshot";

/**
 * The 4 Widget Actions (#3). Each starts a tutor Turn; adding one is a spec
 * change. Snapshots are attached by whoever handles `onAction`.
 */
export type WidgetAction =
  | { type: "explain"; targetId: string }
  | { type: "continue" }
  | { type: "choose"; optionId: string }
  | { type: "submit_quiz"; answers: Record<string, string | number> };

/**
 * Every Widget component has this shape. It is props-driven and owns no
 * hidden derived state: outputs are computed from `inputs` via the math
 * module on every render. `props` are tutor-owned (fixed per show_widget),
 * `inputs` are learner-owned (A2UI `/inputs/*` later).
 */
export type WidgetComponentProps<P, I> = {
  props: P;
  inputs: I;
  onInputsChange: (next: I) => void;
  onAction?: (action: WidgetAction) => void;
  /**
   * True while a tutor Turn streams (#3): Widget Action buttons disable,
   * inputs stay live. Widgets render action buttons only when `onAction` is set.
   */
  actionsDisabled?: boolean;
};

export type WidgetDefinition<P = unknown, I = unknown> = {
  id: string;
  /** Tab / heading label. */
  title: string;
  component: ComponentType<WidgetComponentProps<P, I>>;
  defaultProps: P;
  defaultInputs: I;
  /** Inputs `Load Damodaran's Example` applies. */
  damodaranInputs: I;
  /** Stable explainable target ids (`kind:id`). */
  targets: readonly string[];
  /** Learner chip labels for Widget Actions ("▸ Explain this: <label>"), by target or option id. */
  actionLabels?: (props: P) => Partial<Record<string, string>>;
  /** How the Widget Snapshot readout names and formats this Widget's inputs. */
  snapshotFormat?: SnapshotFormat;
};
