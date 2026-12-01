"use client";

import { useEffect, useRef, useState } from "react";
import { Chip, Frame, Pill, SlideIndexProvider } from "@/components/ui";
import { SnapshotReadout } from "@/components/tutor/SnapshotReadout";
import { TranscriptItem } from "@/components/tutor/Transcript";
import { useTutorTurn } from "@/components/tutor/useTutorTurn";
import { useWidgetSnapshot } from "@/components/tutor/useWidgetSnapshot";
import { BondPricer, type BondPricerProps } from "@/components/widgets/bond-pricer/BondPricer";
import { WIDGETS } from "@/components/widgets/registry";
import type { WidgetAction } from "@/components/widgets/types";
import { cn } from "@/lib/cn";
import { STEP_TONE } from "@/lib/lessons/step-tone";
import type { StepTypeGroup } from "@/lib/lessons/steps";
import type { SlideIndex } from "@/lib/slides/parse";
import { actionChipText } from "@/lib/tutor/chips";
import { createScriptedTutor, resolveScriptedTurn } from "@/lib/tutor/scripted";
import { LESSON_07_DETOURS, LESSON_07_HERO_SCRIPT as LESSON_07_SCRIPT } from "@/lib/tutor/scripts/lesson-07";
import type { TutorRequest, TutorTrigger } from "@/lib/tutor/source";
import { BOND_PRICER_DEFAULTS, type BondPricerInputs } from "@/lib/widget-math";

/** The hero demos one Step; Turns that would change Step are shown but the window stays here. */
const HERO_STEP = "s07-convexity";
const DETOUR_ID = "lower-coupon";
const tutor = createScriptedTutor(LESSON_07_SCRIPT);
const HERO_PROPS: BondPricerProps = { credit: "off", damodaranPreset: "7.5-convexity" };
const BOND = WIDGETS["bond-pricer"];
const actionLabels = BOND.actionLabels?.(HERO_PROPS) ?? {};
const snapshotFormat = BOND.snapshotFormat ?? { schema: {} };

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
  const snapshot = useWidgetSnapshot("bond-pricer", inputs);
  const { items, streaming, announcement, startTurn } = useTutorTurn({
    source: tutor,
    buildRequest: (trigger) => request(trigger, snapshot.beginTurn()),
    initialItems: () => [{ kind: "tutor", text: resolveScriptedTurn(LESSON_07_SCRIPT, request({ kind: "enter" }, null)).text }],
  });
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = transcriptRef.current;
    if (el && items.length > 1) el.scrollTop = el.scrollHeight;
  }, [items]);

  const onAction = (action: WidgetAction) =>
    void startTurn({ kind: "widget_action", action }, actionChipText(action, actionLabels));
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
                  onClick={() => void startTurn({ kind: "detour", id: DETOUR_ID }, LESSON_07_DETOURS[DETOUR_ID])}
                  className="disabled:opacity-45"
                >
                  {LESSON_07_DETOURS[DETOUR_ID]}
                </Chip>
              </div>
            </section>
            <section aria-label="Stage" className="flex min-w-0 flex-col gap-3 p-[clamp(0.75rem,2vw,1.25rem)]">
              <BondPricer
                props={HERO_PROPS}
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
