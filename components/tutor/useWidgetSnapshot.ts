"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WidgetId, WidgetInputs } from "@/lib/stage/stage";
import type { WidgetSnapshot } from "@/lib/tutor/source";
import { afterTurn, commitInputs, startSnapshotLog, toSnapshot, type SnapshotLog } from "@/lib/tutor/snapshot";

type Options = {
  /** Stage version the learner is looking at (0 outside a Stage). */
  stageVersion?: number;
  /** Settle time before a change is logged (#3: ~600ms). */
  delay?: number;
};

/**
 * Widget Snapshot for one live Widget: its inputs plus a debounced change log
 * (last 10 entries + dropped count) since the tutor's last Turn.
 *
 * - `log` / `dropped`: what the readout shows (input diffs only).
 * - `beginTurn()`: flushes pending edits, returns the Snapshot to send with a
 *   Turn (null with no Widget), and restarts the log (edits during streaming
 *   ride the next Turn).
 * - `commitTutorInputs(inputs)`: log a tutor patch_widget, tagged "(tutor)".
 * - `reset(inputs)`: a new Widget (show_widget): fresh baseline, empty log.
 */
export function useWidgetSnapshot(widget: WidgetId | null, inputs: WidgetInputs, { stageVersion = 0, delay = 600 }: Options = {}) {
  const [state, setState] = useState<SnapshotLog>(() => startSnapshotLog(inputs));
  const stateRef = useRef(state);
  const inputsRef = useRef(inputs);
  inputsRef.current = inputs;

  const update = useCallback((next: SnapshotLog) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const key = JSON.stringify(inputs);
  useEffect(() => {
    const id = setTimeout(() => update(commitInputs(stateRef.current, inputsRef.current)), delay);
    return () => clearTimeout(id);
  }, [key, delay, update]);

  const beginTurn = useCallback((): WidgetSnapshot | null => {
    if (widget === null) return null;
    const flushed = commitInputs(stateRef.current, inputsRef.current);
    const snapshot = toSnapshot(flushed, { widget, stageVersion, inputs: inputsRef.current });
    update(afterTurn(flushed));
    return snapshot;
  }, [widget, stageVersion, update]);

  const commitTutorInputs = useCallback(
    (next: WidgetInputs) => update(commitInputs(commitInputs(stateRef.current, inputsRef.current), next, "tutor")),
    [update],
  );

  const reset = useCallback((next: WidgetInputs) => update(startSnapshotLog(next)), [update]);

  return { log: state.log, dropped: state.dropped, beginTurn, commitTutorInputs, reset };
}
