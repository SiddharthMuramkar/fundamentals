"use client";

import Link from "next/link";
import { useCallback, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { GuestBanner, ViewerName } from "@/components/auth/ViewerStatus";
import { BrandMark } from "@/components/site/BrandMark";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { cn } from "@/lib/cn";
import type { Lesson } from "@/lib/lessons/catalog";
import { SPLIT_DEFAULT, SPLIT_MAX, SPLIT_MIN, splitAfterKey, splitFromPointer } from "@/lib/lesson-screen/split";
import { applyStageOps, EMPTY_STAGE, learnerEditedInputs, type StageState } from "@/lib/stage/stage";
import { tutorSourceFor } from "@/lib/tutor/registry";
import type { TutorTurn } from "@/lib/tutor/source";
import { StagePane, type StageWidgetRenderer } from "./StagePane";
import { StepRail } from "./StepRail";
import { TutorPlaceholder } from "./TutorPlaceholder";

type Pane = "tutor" | "stage";

/**
 * Lesson screen: Tutor (left) beside the Stage (right), locked to 100dvh.
 * ≥1024px: draggable split (35–65%). Below: `Tutor | Stage` tabs, Stage full-width.
 */
export function LessonScreen({ lesson, renderWidget }: { lesson: Lesson; renderWidget?: StageWidgetRenderer }) {
  const id = useId();
  const [stepIndex, setStepIndex] = useState(0);
  const [stage, setStage] = useState<StageState>(EMPTY_STAGE);
  const [streaming] = useState(false);
  const [pane, setPane] = useState<Pane>("tutor");
  const [seenStageVersion, setSeenStageVersion] = useState(0);
  const [split, setSplit] = useState(SPLIT_DEFAULT);
  const splitRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<Pane, HTMLButtonElement | null>>({ tutor: null, stage: null });

  const source = tutorSourceFor(lesson.lesson);

  /** Applies a tutor Turn: Stage operations, then Step change. The only way the Stage changes. */
  const applyTurn = useCallback(
    (turn: TutorTurn) => {
      setStage((s) => applyStageOps(s, turn.stageOps));
      if (turn.stepId) {
        const i = lesson.steps.findIndex((s) => s.id === turn.stepId);
        if (i >= 0) setStepIndex(i);
      }
    },
    [lesson.steps],
  );
  void applyTurn; // wired to the TutorSource in #19

  const stageBadge = pane !== "stage" && stage.version > seenStageVersion;

  function selectPane(p: Pane) {
    setPane(p);
    if (p === "stage") setSeenStageVersion(stage.version);
  }

  function onTabKey(e: KeyboardEvent) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next: Pane =
      e.key === "Home" ? "tutor" : e.key === "End" ? "stage" : pane === "tutor" ? "stage" : "tutor";
    selectPane(next);
    tabRefs.current[next]?.focus();
  }

  function onHandleKey(e: KeyboardEvent) {
    const next = splitAfterKey(split, e.key);
    if (next === null) return;
    e.preventDefault();
    setSplit(next);
  }

  function onHandlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
  }

  function onHandlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !splitRef.current) return;
    const r = splitRef.current.getBoundingClientRect();
    setSplit(Math.round(splitFromPointer(e.clientX, r)));
  }

  const step = lesson.steps[stepIndex];
  const tabs: { value: Pane; label: string }[] = [
    { value: "tutor", label: "Tutor" },
    { value: "stage", label: "Stage" },
  ];

  return (
    <div data-lesson-screen className="flex h-dvh flex-col overflow-hidden bg-paper">
      <header className="flex min-w-0 items-center gap-3 border-b border-rule px-4 py-2 lg:px-6">
        <Link href="/" aria-label="Foundations of Finance, home" className="shrink-0 text-ink">
          <BrandMark />
        </Link>
        <h1 className="display min-w-0 flex-1 truncate text-base font-semibold tracking-[-0.01em]">
          <span className="num mr-2 text-muted">Lesson {String(lesson.lesson).padStart(2, "0")}</span>
          {lesson.title}
        </h1>
        <p className="num hidden shrink-0 text-xs text-muted sm:block">
          Step {stepIndex + 1} of {lesson.stepCount}
        </p>
        <ViewerName className="shrink-0 max-sm:max-w-[6rem]" />
        <ThemeToggle />
      </header>

      <GuestBanner />

      <StepRail steps={lesson.steps} current={stepIndex} />

      <div
        role="tablist"
        aria-label="Lesson screen"
        onKeyDown={onTabKey}
        className="flex border-b border-rule px-4 lg:hidden"
      >
        {tabs.map((t) => {
          const selected = pane === t.value;
          return (
            <button
              key={t.value}
              ref={(el) => {
                tabRefs.current[t.value] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${t.value}`}
              aria-selected={selected}
              aria-controls={`${id}-${t.value}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectPane(t.value)}
              className={cn(
                "-mb-px flex min-h-11 flex-1 items-center justify-center gap-2 border-b-2 text-sm transition-colors duration-150",
                selected ? "border-blue text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
              {t.value === "stage" && stageBadge ? (
                <span className="size-2 rounded-full bg-blue" aria-label="Stage changed" role="status" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        ref={splitRef}
        style={{ "--tutor-share": `${split}%` } as CSSProperties}
        className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,var(--tutor-share))_auto_minmax(0,1fr)]"
      >
        <section
          id={`${id}-tutor`}
          aria-label="Tutor"
          className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain lg:block", pane !== "tutor" && "max-lg:hidden")}
        >
          {source ? null : <TutorPlaceholder lesson={lesson} step={step} stepIndex={stepIndex} />}
        </section>

        <div
          role="separator"
          aria-label="Resize Tutor and Stage"
          aria-orientation="vertical"
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuenow={split}
          aria-valuetext={`Tutor ${split} percent`}
          tabIndex={0}
          onKeyDown={onHandleKey}
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onDoubleClick={() => setSplit(SPLIT_DEFAULT)}
          className="group hidden w-3 cursor-col-resize touch-none items-stretch justify-center outline-none lg:flex"
        >
          <span className="w-px bg-rule transition-colors duration-150 group-hover:bg-blue group-focus-visible:w-0.5 group-focus-visible:bg-blue" />
        </div>

        <section
          id={`${id}-stage`}
          aria-label="Stage"
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain bg-frame lg:block",
            pane !== "stage" && "max-lg:hidden",
          )}
        >
          <StagePane
            stage={stage}
            renderWidget={renderWidget}
            io={{
              onInputsChange: (inputs) => setStage((s) => learnerEditedInputs(s, inputs)),
              onAction: () => {},
              actionsDisabled: streaming,
            }}
          />
        </section>
      </div>
    </div>
  );
}
