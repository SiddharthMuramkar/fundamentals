import { createScriptedTutor } from "./scripted";
import { LESSON_07_SCRIPT, LESSON_07_STEP_DETOURS } from "./scripts/lesson-07";
import type { SuggestedDetour, TutorSource } from "./source";

type LessonTutor = { source: TutorSource; detours: Record<string, readonly SuggestedDetour[]> };

/**
 * Which TutorSource drives a Lesson. Lesson 7 runs the scripted demo; the
 * Tutor turn pipeline (#5) replaces it here. Other Lessons show the placeholder.
 */
const TUTORS: Partial<Record<number, LessonTutor>> = {
  7: { source: createScriptedTutor(LESSON_07_SCRIPT), detours: LESSON_07_STEP_DETOURS },
};

export function tutorSourceFor(lesson: number): TutorSource | null {
  return TUTORS[lesson]?.source ?? null;
}

/** Suggested Detour chips for a Step (empty when the source offers none). */
export function suggestedDetours(lesson: number, stepId: string): readonly SuggestedDetour[] {
  return TUTORS[lesson]?.detours[stepId] ?? [];
}
