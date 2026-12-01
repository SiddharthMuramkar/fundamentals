import type { TutorSource } from "./source";

/**
 * Which TutorSource drives a Lesson. None yet: the scripted Lesson 7 source
 * lands in #19 (register it here); other Lessons show the placeholder.
 */
const SOURCES: Partial<Record<number, TutorSource>> = {};

export function tutorSourceFor(lesson: number): TutorSource | null {
  return SOURCES[lesson] ?? null;
}
