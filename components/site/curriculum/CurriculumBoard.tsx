"use client";

import { useCallback, useState } from "react";
import { ButtonLink, Chip, Dialog, Pill, TwoToneHeading, type Tone } from "@/components/ui";
import type { Lesson, StepType } from "@/lib/lessons/catalog";
import { CATEGORIES, type Category } from "@/lib/lessons/meta";

type Filter = "All" | Category;

const STEP_TONE: Record<StepType, Tone> = {
  hook: "amber",
  concept: "neutral",
  interactive: "blue",
  example: "green",
  quiz: "red",
  recap: "neutral",
};

const lessonNo = (n: number) => `NO. ${String(n).padStart(2, "0")}`;

export function CurriculumBoard({ lessons }: { lessons: Lesson[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [openLesson, setOpenLesson] = useState<Lesson | null>(null);
  const close = useCallback(() => setOpenLesson(null), []);

  const shown = filter === "All" ? lessons : lessons.filter((l) => l.category === filter);
  const filters: { value: Filter; label: string }[] = [
    { value: "All", label: `All ${lessons.length}` },
    ...CATEGORIES.map((c) => ({
      value: c as Filter,
      label: `${c} (${lessons.filter((l) => l.category === c).length})`,
    })),
  ];

  return (
    <div className="container-page section-y">
      <TwoToneHeading id="curriculum-heading" lead="Twelve Lessons." punchline="Every core idea in finance." />

      <div className="mt-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Filter Lessons by category" className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <Chip key={f.value} pressed={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <p className="num text-sm text-muted" aria-live="polite">
          {shown.length} of {lessons.length} Lessons
        </p>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" role="list">
        {shown.map((l) => (
          <li key={l.lesson} className="flex">
            <LessonCard lesson={l} onOpen={() => setOpenLesson(l)} />
          </li>
        ))}
      </ul>

      <Dialog
        open={openLesson !== null}
        onClose={close}
        variant="drawer"
        title={
          openLesson ? (
            <>
              <span className="num block text-xs font-normal tracking-[0.12em] text-muted">
                {lessonNo(openLesson.lesson)} · {openLesson.category}
              </span>
              <span className="mt-1 block">{openLesson.title}</span>
            </>
          ) : (
            ""
          )
        }
      >
        {openLesson && <LessonPreview lesson={openLesson} />}
      </Dialog>
    </div>
  );
}

function LessonCard({ lesson: l, onOpen }: { lesson: Lesson; onOpen: () => void }) {
  return (
    <article
      className={
        "group relative flex w-full flex-col rounded-2xl border border-line bg-raised p-5 " +
        "transition-[transform,border-color,box-shadow] duration-200 ease-out-expo " +
        "hover:-translate-y-1 hover:border-blue focus-within:border-blue motion-reduce:hover:translate-y-0"
      }
    >
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="tracking-[0.08em] text-muted uppercase">{l.category}</span>
        <span className="num text-muted">{lessonNo(l.lesson)}</span>
      </div>
      <h3 className="display mt-4 text-xl font-semibold tracking-[-0.02em] text-balance">
        <button
          type="button"
          onClick={onOpen}
          aria-haspopup="dialog"
          className="text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none"
        >
          {l.title}
        </button>
      </h3>
      <p className="mt-2 text-sm text-ink-2">{l.hook}</p>
      <ul aria-label="Widgets" className="mt-4 mb-5 flex flex-wrap gap-1.5" role="list">
        {l.widgets.map((w) => (
          <li key={w}>
            <Pill className="num">{w}</Pill>
          </li>
        ))}
      </ul>
      <p className="num mt-auto flex gap-4 border-t border-rule pt-4 text-xs text-muted">
        <span>{l.stepCount} Steps</span>
        <span>{l.widgets.length} Widgets</span>
        <span>{l.slideCount} Slides</span>
      </p>
    </article>
  );
}

function LessonPreview({ lesson: l }: { lesson: Lesson }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-ink-2">{l.hook}</p>
      <p className="num text-xs text-muted">
        {l.stepCount} Steps · {l.widgets.length} Widgets · {l.slideCount} Slides
      </p>
      <ol aria-label="Steps" className="flex flex-col" role="list">
        {l.steps.map((s, i) => (
          <li key={s.id} className="flex items-baseline gap-3 border-t border-rule py-2.5 first:border-t-0">
            <span className="num w-6 shrink-0 text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
            <span className="min-w-0 flex-1 text-sm text-ink">{s.title}</span>
            <Pill tone={STEP_TONE[s.type]} className="num shrink-0">
              {s.type}
            </Pill>
          </li>
        ))}
      </ol>
      <div className="sticky bottom-0 -mx-5 -mb-4 flex flex-wrap gap-2 border-t border-rule bg-raised px-5 py-4">
        <ButtonLink href={`/lesson/${l.lesson}`}>Start this Lesson</ButtonLink>
        <ButtonLink href="/sign-in" variant="ghost">
          Sign in to save progress
        </ButtonLink>
      </div>
    </div>
  );
}
