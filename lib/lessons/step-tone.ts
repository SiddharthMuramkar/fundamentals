import type { Tone } from "@/components/ui";
import type { StepType } from "./catalog";

/** Pill tone per Step type, shared by the Curriculum drawer and the Lesson screen Step rail. */
export const STEP_TONE: Record<StepType, Tone> = {
  hook: "amber",
  concept: "neutral",
  interactive: "blue",
  example: "green",
  quiz: "red",
  recap: "neutral",
};
