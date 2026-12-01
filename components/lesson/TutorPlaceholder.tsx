import Link from "next/link";
import { Pill } from "@/components/ui";
import type { Lesson, Step } from "@/lib/lessons/catalog";
import { STEP_TONE } from "@/lib/lessons/step-tone";

/** Tutor pane for Lessons without a TutorSource: the current Step plus a pointer to the Lesson 7 demo. */
export function TutorPlaceholder({ lesson, step, stepIndex }: { lesson: Lesson; step: Step; stepIndex: number }) {
  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <div>
        <p className="num text-xs text-muted">
          Step {stepIndex + 1} of {lesson.stepCount}
        </p>
        <h2 className="display mt-1 text-xl font-semibold tracking-[-0.015em]">{step.title}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Pill tone={STEP_TONE[step.type]} className="num">
            {step.type}
          </Pill>
          {step.slides.map((ref) => (
            <Pill key={ref} className="num">
              Slide {ref}
            </Pill>
          ))}
        </div>
      </div>
      <div className="rounded-lg border border-dashed border-line p-4">
        <p className="text-sm text-ink-2">Scripted demo available for Lesson 7.</p>
        <p className="mt-1 text-sm text-muted">
          The live tutor is not connected yet. Lesson 7 walks through every Step with a scripted tutor.
        </p>
        {lesson.lesson !== 7 ? (
          <Link href="/lesson/7" className="mt-3 inline-flex min-h-11 items-center text-sm text-blue hover:underline">
            Open the Lesson 7 demo →
          </Link>
        ) : null}
      </div>
    </div>
  );
}
