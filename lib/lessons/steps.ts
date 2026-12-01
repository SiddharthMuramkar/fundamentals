import type { Step, StepType } from "./catalog";

/** A run of consecutive Steps sharing a type (one hero Step pill). Client-safe. */
export type StepTypeGroup = { type: StepType; stepIds: string[] };

/** Lesson Steps -> consecutive same-type runs, in order. */
export function collapseStepTypes(steps: readonly Pick<Step, "id" | "type">[]): StepTypeGroup[] {
  const groups: StepTypeGroup[] = [];
  for (const s of steps) {
    const last = groups.at(-1);
    if (last?.type === s.type) last.stepIds.push(s.id);
    else groups.push({ type: s.type, stepIds: [s.id] });
  }
  return groups;
}
