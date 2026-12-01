import type { InputField } from "@/lib/widget-math/schema";
import type { WidgetId, WidgetInputs } from "@/lib/stage/stage";
import type { WidgetSnapshot } from "./source";

/*
 * Widget Snapshot change log (demo of #3's `/log`). Pure: the React hook
 * (components/tutor/useWidgetSnapshot) debounces inputs ~600ms and calls
 * `commitInputs` when they settle. Holds input diffs only, never outputs.
 */

export type SnapshotLogEntry = WidgetSnapshot["log"][number];

export const SNAPSHOT_LOG_CAP = 10;

export type SnapshotLog = {
  /** Inputs as of the last committed entry. */
  baseline: WidgetInputs;
  /** Changes since the tutor's last Turn, oldest first, at most SNAPSHOT_LOG_CAP. */
  log: SnapshotLogEntry[];
  /** Entries pushed out of `log` since the tutor's last Turn. */
  dropped: number;
};

export function startSnapshotLog(inputs: WidgetInputs): SnapshotLog {
  return { baseline: { ...inputs }, log: [], dropped: 0 };
}

/** Settled inputs -> one entry per input that differs from the baseline. */
export function commitInputs(state: SnapshotLog, inputs: WidgetInputs, by?: "tutor"): SnapshotLog {
  const added: SnapshotLogEntry[] = [];
  for (const key of new Set([...Object.keys(state.baseline), ...Object.keys(inputs)])) {
    const from = state.baseline[key];
    const to = inputs[key];
    if (Object.is(from, to)) continue;
    added.push(by ? { input: key, from, to, by } : { input: key, from, to });
  }
  if (added.length === 0) return state;
  const all = [...state.log, ...added];
  const overflow = Math.max(0, all.length - SNAPSHOT_LOG_CAP);
  return { baseline: { ...inputs }, log: all.slice(overflow), dropped: state.dropped + overflow };
}

/** The tutor has answered: the log restarts, the baseline stays. */
export function afterTurn(state: SnapshotLog): SnapshotLog {
  return { ...state, log: [], dropped: 0 };
}

export function toSnapshot(
  state: SnapshotLog,
  at: { widget: WidgetId; stageVersion: number; inputs: WidgetInputs },
): WidgetSnapshot {
  return { widget: at.widget, stageVersion: at.stageVersion, inputs: { ...at.inputs }, log: [...state.log], dropped: state.dropped };
}

export type SnapshotFormat = {
  schema: Partial<Record<string, InputField>>;
  /** Short readout names, e.g. { rf: "yield" }; defaults to the input key. */
  labels?: Partial<Record<string, string>>;
};

function formatValue(value: unknown, field: InputField | undefined): string {
  if (typeof value === "number" && field?.type === "number") {
    if (field.unit === "rate") return `${(value * 100).toFixed(2)}%`;
    if (field.unit === "years") return `${value}y`;
  }
  return String(value);
}

/** "yield: 2.00% → 3.00%" (plus " (tutor)" for tutor-made changes). */
export function formatLogEntry(entry: SnapshotLogEntry, { schema, labels }: SnapshotFormat): string {
  const field = schema[entry.input];
  const text = `${labels?.[entry.input] ?? entry.input}: ${formatValue(entry.from, field)} → ${formatValue(entry.to, field)}`;
  return entry.by === "tutor" ? `${text} (tutor)` : text;
}
