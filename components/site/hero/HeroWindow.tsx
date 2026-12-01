"use client";

import { useEffect, useRef, useState } from "react";
import { Chip, Frame, Pill, SlideIndexProvider } from "@/components/ui";
import { SnapshotReadout } from "@/components/tutor/SnapshotReadout";
import { TurnText } from "@/components/tutor/TurnText";
import { useWidgetSnapshot } from "@/components/tutor/useWidgetSnapshot";
import { BondPricer } from "@/components/widgets/bond-pricer/BondPricer";
import type { WidgetAction } from "@/components/widgets/types";
import { cn } from "@/lib/cn";
import { STEP_TONE } from "@/lib/lessons/step-tone";
import type { StepTypeGroup } from "@/lib/lessons/steps";
import type { SlideIndex } from "@/lib/slides/parse";
import { actionChipText } from "@/lib/tutor/chips";
import { createScriptedTutor, resolveScriptedTurn } from "@/lib/tutor/scripted";
import { LESSON_07_DETOURS, LESSON_07_SCRIPT } from "@/lib/tutor/scripts/lesson-07";
import type { TutorRequest, TutorTrigger } from "@/lib/tutor/source";
import {
  BOND_PRICER_DEFAULTS,
  BOND_PRICER_INPUT_LABELS,
  BOND_PRICER_TARGET_LABELS,
  bondPricerSchema,
  type BondPricerInputs,
} from "@/lib/widget-math";

/** The hero demos one Step; Turns that would change Step are shown but the window stays here. */
const HERO_STEP = "s07-convexity";
const DETOUR_ID = "lower-coupon";
const tutor = createScriptedTutor(LESSON_07_SCRIPT);
const snapshotFormat = { schema: bondPricerSchema, labels: BOND_PRICER_INPUT_LABELS };

type Item =
  | { kind: "tutor"; text: string; detour?: boolean }
  | { kind: "learner"; text: string; detour?: boolean };

const request = (trigger: TutorTrigger, snapshot: TutorRequest["snapshot"]): TutorRequest => ({
  lesson: 7,
  stepId: HERO_STEP,
  trigger,
  snapshot,
});

type Props = {
  title: string;
  stepGroups: StepTypeGroup[];
  /** Session 7 Slides for Citations. */
  slides: SlideIndex;
};

export function HeroWindow({ title, stepGroups, slides }: Props) {
  const [inputs, setInputs] = useState<BondPricerInputs>(BOND_PRICER_DEFAULTS);
  const [items, setItems] = useState<Item[]>(() => [
    { kind: "tutor", text: resolveScriptedTurn(LESSON_07_SCRIPT, request({ kind: "enter" }, null)).text },
  ]);
  const [streaming, setStreaming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const snapshot = useWidgetSnapshot("bond-pricer", inputs);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    const el = transcriptRef.current;
    if (el && items.length > 1) el.scrollTop = el.scrollHeight;
  }, [items]);

  async function startTurn(trigger: TutorTrigger, learnerText: string, detour = false) {
    if (streaming) return; // one Turn at a time; nothing queued (#3)
    setStreaming(true);
    const snap = snapshot.beginTurn();
    setItems((xs) => [...xs, { kind: "learner", text: learnerText, detour }, { kind: "tutor", text: "", detour }]);
    const setLast = (text: string) =>
      setItems((xs) => [...xs.slice(0, -1), { ...(xs.at(-1) as Item), text }]);
    const ctl = new AbortController();
    abortRef.current = ctl;
    try {
      const turn = await tutor.send(request(trigger, snap), { signal: ctl.signal, onText: setLast });
      setLast(turn.text);
      setAnnouncement(turn.text.replace(/\[Slide (\d+\.\d+)\]/g, "Slide $1"));
    } catch {
      return; // unmounted mid-stream
    }
    setStreaming(false);
  }

  const onAction = (action: WidgetAction) =>
    startTurn({ kind: "widget_action", action }, actionChipText(action, BOND_PRICER_TARGET_LABELS));
  const currentGroup = stepGroups.findIndex((g) => g.stepIds.includes(HERO_STEP));

  return (
    <SlideIndexProvider slides={slides}>
      <section aria-label="Lesson 7 product demo" className="container-page pb-[clamp(3rem,8vw,7rem)]">
        <Frame
          title={<span className="num">{title}</span>}
          toolbar={
            <ol aria-label="Lesson 7 Steps" className="flex flex-wrap items-center gap-1">
              {stepGroups.map((g, i) => (
                <li key={i} aria-current={i === currentGroup ? "step" : undefined}>
                  <Pill
                    tone={i === currentGroup ? STEP_TONE[g.type] : "neutral"}
                    className={cn("px-2 text-[0.6875rem] capitalize", i !== currentGroup && "text-faint", i === currentGroup && "font-medium")}
                  >
                    {g.type}
                    {g.stepIds.length > 1 ? <span className="num">×{g.stepIds.length}</span> : null}
                  </Pill>
                </li>
              ))}
            </ol>
          }
        >
          <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <section
              aria-label="Tutor"
              className="relative flex min-w-0 flex-col border-b border-rule lg:border-r lg:border-b-0"
            >
              <div ref={transcriptRef} className="flex flex-col gap-4 overflow-y-auto p-[clamp(1rem,3vw,1.5rem)] lg:max-h-[40rem]">
                {items.map((item, i) => (
                  <TranscriptItem key={i} item={item} />
                ))}
              </div>
              <div aria-live="polite" className="sr-only">
                {announcement}
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-rule px-[clamp(1rem,3vw,1.5rem)] py-3">
                <span className="text-xs text-muted">Ask a Detour</span>
                <Chip
                  tone="amber"
                  disabled={streaming}
                  onClick={() => startTurn({ kind: "detour", id: DETOUR_ID }, LESSON_07_DETOURS[DETOUR_ID], true)}
                  className="disabled:opacity-45"
                >
                  {LESSON_07_DETOURS[DETOUR_ID]}
                </Chip>
              </div>
            </section>
            <section aria-label="Stage" className="flex min-w-0 flex-col gap-3 p-[clamp(0.75rem,2vw,1.25rem)]">
              <BondPricer
                props={{ credit: "off", damodaranPreset: "7.5-convexity" }}
                inputs={inputs}
                onInputsChange={setInputs}
                onAction={onAction}
                actionsDisabled={streaming}
              />
              <SnapshotReadout log={snapshot.log} dropped={snapshot.dropped} format={snapshotFormat} />
            </section>
          </div>
        </Frame>
      </section>
    </SlideIndexProvider>
  );
}

function TranscriptItem({ item }: { item: Item }) {
  if (item.kind === "learner") {
    return (
      <p className="flex justify-end">
        <span
          className={cn(
            "rounded-full border px-3 py-1 text-sm",
            item.detour
              ? "border-[color-mix(in_oklab,var(--amber)_45%,transparent)] text-amber"
              : "border-[color-mix(in_oklab,var(--blue)_45%,transparent)] text-ink",
          )}
        >
          {item.text}
        </span>
      </p>
    );
  }
  return (
    <article
      aria-label={item.detour ? "Detour" : "Tutor turn"}
      aria-busy={item.text === "" || undefined}
      className={cn("text-[0.9375rem] leading-relaxed text-ink-2", item.detour && "border-l-2 border-amber pl-3")}
    >
      {item.detour ? <span className="mb-1 block text-xs tracking-[0.08em] text-amber uppercase">Detour</span> : null}
      {item.text === "" ? <span className="text-muted">…</span> : <TurnText text={item.text} />}
    </article>
  );
}
