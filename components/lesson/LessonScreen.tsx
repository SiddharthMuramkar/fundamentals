"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { GuestBanner, ViewerName } from "@/components/auth/ViewerStatus";
import { BrandMark } from "@/components/site/BrandMark";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { SnapshotReadout } from "@/components/tutor/SnapshotReadout";
import { TranscriptItem, type TranscriptEntry } from "@/components/tutor/Transcript";
import { useWidgetSnapshot } from "@/components/tutor/useWidgetSnapshot";
import { Button, Chip, Dialog, Numerals, SlideExcerpt } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Lesson } from "@/lib/lessons/catalog";
import { SPLIT_DEFAULT, SPLIT_MAX, SPLIT_MIN, splitAfterKey, splitFromPointer } from "@/lib/lesson-screen/split";
import type { Slide } from "@/lib/slides/parse";
import { applyStageOps, EMPTY_STAGE, learnerEditedInputs, type StageState, type WidgetInputs } from "@/lib/stage/stage";
import { actionChipText } from "@/lib/tutor/chips";
import { suggestedDetours, tutorSourceFor } from "@/lib/tutor/lesson-tutors";
import type { TutorTrigger, TutorTurn, WidgetAction } from "@/lib/tutor/source";
import { StagePane, type StageWidgetRenderer } from "./StagePane";
import { StepRail } from "./StepRail";
import { actionLabelsFor, renderRegistryWidget, snapshotFormatFor } from "./stageWidgets";
import { TutorPlaceholder } from "./TutorPlaceholder";

type Pane = "tutor" | "stage";

const NO_INPUTS: WidgetInputs = {};

/** Screen-reader text for a finished Turn: Citation markers read as "Slide 7.5". */
const spoken = (text: string) => text.replace(/\[Slide (\d+\.\d+)\]/g, "Slide $1");

/**
 * Lesson screen: Tutor (left) beside the Stage (right), locked to 100dvh.
 * ≥1024px: draggable split (35–65%). Below: `Tutor | Stage` tabs, Stage full-width.
 * With a TutorSource, the tutor speaks first and drives the Stage; only its Turns change it.
 */
export function LessonScreen({ lesson, renderWidget = renderRegistryWidget }: { lesson: Lesson; renderWidget?: StageWidgetRenderer }) {
  const id = useId();
  const [stepIndex, setStepIndex] = useState(0);
  const [stage, setStageState] = useState<StageState>(EMPTY_STAGE);
  const stageRef = useRef(stage);
  // With a tutor, the first render is already "streaming": the enter Turn starts on mount, so nothing is clickable before it.
  const [streaming, setStreaming] = useState(() => tutorSourceFor(lesson.lesson) !== null);
  const streamingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const [items, setItems] = useState<TranscriptEntry[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [openSlide, setOpenSlide] = useState<Slide | null>(null);
  const tutorPaneRef = useRef<HTMLElement>(null);
  const [pane, setPane] = useState<Pane>("tutor");
  const [seenStageVersion, setSeenStageVersion] = useState(0);
  const [split, setSplit] = useState(SPLIT_DEFAULT);
  const splitRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<Pane, HTMLButtonElement | null>>({ tutor: null, stage: null });

  const source = tutorSourceFor(lesson.lesson);
  const step = lesson.steps[stepIndex];
  const live = stage.live;
  const snapshot = useWidgetSnapshot(live?.widget ?? "", live?.inputs ?? NO_INPUTS, { stageVersion: stage.version });

  const setStage = useCallback((next: StageState) => {
    stageRef.current = next;
    setStageState(next);
  }, []);

  /** Applies a tutor Turn: Stage operations, then Step change. The only way the Stage changes. */
  function applyTurn(turn: TutorTurn) {
    const next = applyStageOps(stageRef.current, turn.stageOps);
    setStage(next);
    if (next.live && turn.stageOps.some((op) => op.op === "show_widget")) snapshot.reset(next.live.inputs);
    else if (next.live && turn.stageOps.some((op) => op.op === "patch_widget")) snapshot.commitTutorInputs(next.live.inputs);
    if (turn.stepId) {
      const i = lesson.steps.findIndex((s) => s.id === turn.stepId);
      if (i >= 0) setStepIndex(i);
    }
  }

  /** Runs one Turn: one at a time, nothing queued (#3). Streams text into the transcript. */
  async function startTurn(trigger: TutorTrigger, learnerText?: string) {
    if (!source || streamingRef.current) return;
    streamingRef.current = true;
    setStreaming(true);
    const detour = trigger.kind === "detour";
    const snap = stageRef.current.live ? snapshot.beginTurn() : null;
    const pending: TranscriptEntry[] = [
      ...(learnerText ? [{ kind: "learner" as const, text: learnerText, detour }] : []),
      { kind: "tutor", text: "", detour },
    ];
    setItems((xs) => (trigger.kind === "enter" ? pending : [...xs, ...pending]));
    const setLast = (text: string) => setItems((xs) => [...xs.slice(0, -1), { ...(xs.at(-1) as TranscriptEntry), text }]);
    const ctl = new AbortController();
    abortRef.current = ctl;
    try {
      const turn = await source.send(
        { lesson: lesson.lesson, stepId: step.id, trigger, snapshot: snap },
        { signal: ctl.signal, onText: setLast },
      );
      setLast(turn.text);
      applyTurn(turn);
      setAnnouncement(spoken(turn.text));
    } catch {
      // Aborted (unmount): free the slot so a remount starts clean.
      streamingRef.current = false;
      return;
    }
    streamingRef.current = false;
    setStreaming(false);
  }

  // Opening the Lesson is a Turn trigger: the tutor speaks first.
  useEffect(() => {
    void startTurn({ kind: "enter" });
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount
  }, []);

  // Follow the newest Turn (the Tutor section is the scroll container; the footer is sticky inside it).
  useEffect(() => {
    const pane = tutorPaneRef.current;
    if (pane && items.length > 0) pane.scrollTop = pane.scrollHeight;
  }, [items]);

  function onWidgetAction(action: WidgetAction) {
    // Picking a quiz option is a Widget Action, but a Turn per click is noise: the tutor answers on Submit.
    if (action.type === "choose") return;
    void startTurn({ kind: "widget_action", action }, actionChipText(action, actionLabelsFor(stageRef.current.live)));
  }

  const renderStageWidget: StageWidgetRenderer = (w, io) => (
    <>
      {renderWidget(w, io)}
      <SnapshotReadout log={snapshot.log} dropped={snapshot.dropped} format={snapshotFormatFor(w.widget)} />
    </>
  );

  const stageBadge = pane !== "stage" && stage.version > seenStageVersion;

  // Stage changes made while the Stage is on screen count as seen.
  useEffect(() => {
    if (pane === "stage") setSeenStageVersion(stage.version);
  }, [pane, stage.version]);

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

  const tabs: { value: Pane; label: string }[] = [
    { value: "tutor", label: "Tutor" },
    { value: "stage", label: "Stage" },
  ];

  return (
    <div data-lesson-screen className="flex h-dvh flex-col overflow-hidden bg-paper">
      <header className="flex min-w-0 items-center gap-3 border-b border-rule px-4 py-2 lg:px-6">
        <Link href="/" aria-label="Foundations of Finance, home" className="hit-44 shrink-0 text-ink">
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
          ref={tutorPaneRef}
          id={`${id}-tutor`}
          aria-label="Tutor"
          className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain lg:block", pane !== "tutor" && "max-lg:hidden")}
        >
          {source ? (
            <div className="flex min-h-full flex-col">
              <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
                {items.map((item, i) => (
                  <TranscriptItem key={i} item={item} onOpenSlide={setOpenSlide} />
                ))}
              </div>
              <div aria-live="polite" className="sr-only">
                {announcement}
              </div>
              <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-rule bg-paper px-4 py-3 lg:px-6">
                {suggestedDetours(lesson.lesson, step.id).map((d) => (
                  <Chip
                    key={d.id}
                    tone="amber"
                    disabled={streaming}
                    onClick={() => void startTurn({ kind: "detour", id: d.id }, d.text)}
                    className="disabled:opacity-45"
                  >
                    <Numerals>{d.text}</Numerals>
                  </Chip>
                ))}
                <Button size="sm" disabled={streaming} onClick={() => onWidgetAction({ type: "continue" })} className="ml-auto">
                  Continue
                </Button>
              </div>
            </div>
          ) : (
            <TutorPlaceholder lesson={lesson} step={step} stepIndex={stepIndex} />
          )}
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
          className="hit-44 group hidden w-3 cursor-col-resize touch-none items-stretch justify-center outline-none lg:flex"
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
            renderWidget={renderStageWidget}
            io={{
              onInputsChange: (inputs) => setStage(learnerEditedInputs(stageRef.current, inputs)),
              onAction: onWidgetAction,
              actionsDisabled: streaming,
            }}
          />
        </section>

        {/* Citation drawer: over the Tutor pane on desktop, a bottom sheet below 1024px. */}
        <Dialog
          open={openSlide !== null}
          onClose={() => setOpenSlide(null)}
          title={openSlide ? `Slide ${openSlide.ref}: ${openSlide.title}` : ""}
          variant="pane"
        >
          {openSlide ? <SlideExcerpt markdown={openSlide.excerpt} /> : null}
        </Dialog>
      </div>
    </div>
  );
}
