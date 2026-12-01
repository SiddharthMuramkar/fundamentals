"use client";

import { useReducer, useState, type ReactNode } from "react";
import { Chip, CitationPill, Pill, SlideIndexProvider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pct, usd } from "@/lib/format";
import { EMPTY_STAGE, stageReducer, type StageOp } from "@/lib/stage/stage";
import { bondPrice } from "@/lib/widget-math/bond";
import { STEP_TONE } from "@/lib/lessons/step-tone";
import type { StepType } from "@/lib/lessons/catalog";
import type { SlideIndex } from "@/lib/slides/parse";

export function HowItWorksDemos({ slides }: { slides: SlideIndex }) {
  return (
    <SlideIndexProvider slides={slides}>
      <ul role="list" aria-label="How it works demos" className="mt-12 grid grid-cols-1 md:grid-cols-2 md:gap-6 lg:grid-cols-4">
        <DemoCard title="Steps, in order" blurb="Every Lesson follows its Lesson Plan, one typed Step at a time.">
          <MiniStepRail />
        </DemoCard>
        <DemoCard title="The tutor sets the Stage" blurb="Three Stage operations place, adjust or clear one live Widget.">
          <MiniStage />
        </DemoCard>
        <DemoCard title="Detours don't derail" blurb="Ask anything mid-Lesson. The answer comes inline; the Step stays put.">
          <MiniDetour />
        </DemoCard>
        <DemoCard title="Every answer cited" blurb="Claims link to the exact Slide. Hover, focus or click to check the source.">
          <MiniCitation />
        </DemoCard>
      </ul>
    </SlideIndexProvider>
  );
}

function DemoCard({ title, blurb, children }: { title: string; blurb: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col gap-4 border-t border-rule py-8 first:border-t-0 md:rounded-xl md:border md:border-line md:bg-raised md:p-5 md:first:border-t">
      <div>
        <h3 className="font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm text-ink-2">{blurb}</p>
      </div>
      {children}
    </li>
  );
}

const MINI_STEPS: { type: StepType; caption: string }[] = [
  { type: "hook", caption: "hook: a puzzle that makes the idea worth learning." },
  { type: "concept", caption: "concept: the idea in plain language, cited to the Slide." },
  { type: "interactive", caption: "interactive: a Widget on the Stage to move the numbers." },
  { type: "quiz", caption: "quiz: a quick check before moving on." },
  { type: "recap", caption: "recap: what to remember, in three lines." },
];

function MiniStepRail() {
  const [current, setCurrent] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <ol aria-label="Mini Step rail" className="flex flex-wrap items-center gap-1.5">
        {MINI_STEPS.map((s, i) => (
          <li key={s.type} aria-current={i === current ? "step" : undefined} className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrent(i)}
              className={cn(
                "hit-44 min-h-9 rounded-full border px-3 text-xs transition-colors duration-150 ease-out-expo hover:bg-wash",
                i === current
                  ? "border-blue bg-[color-mix(in_oklab,var(--blue)_14%,transparent)] text-ink"
                  : i < current
                    ? "border-line text-ink-2"
                    : "border-line text-muted",
              )}
            >
              {s.type}
            </button>
            {i < MINI_STEPS.length - 1 && (
              <span aria-hidden className="text-faint">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
      <p data-testid="mini-step-caption" aria-live="polite" className="text-sm text-ink-2">
        <Pill tone={STEP_TONE[MINI_STEPS[current].type]} className="mr-2">
          <span className="num">
            Step {current + 1} of {MINI_STEPS.length}
          </span>
        </Pill>
        {MINI_STEPS[current].caption}
      </p>
    </div>
  );
}

/* Mini Stage: the real Stage reducer driving a micro bond Widget (Slide 7.3 Treasury). */

const MICRO_BOND = { coupon: 0.03, face: 1000, maturity: 10 };
const SHOW_OP: StageOp = { op: "show_widget", widget: "bond-pricer", props: { mode: "price" }, inputs: { rf: 0.02 } };

function nextYield(rf: number): number {
  return rf >= 0.05 ? 0.01 : Math.round((rf + 0.01) * 100) / 100;
}

function describeOp(op: StageOp): string {
  switch (op.op) {
    case "show_widget":
      return `show_widget {widget: "${op.widget}", props: {mode: "${op.props.mode}"}, inputs: {rf: ${op.inputs.rf}}}`;
    case "patch_widget":
      return `patch_widget {inputs: {rf: ${op.inputs?.rf}}}`;
    case "clear_stage":
      return "clear_stage";
  }
}

const opButton =
  "num hit-44 min-h-9 rounded-md border border-line px-2.5 text-xs text-ink transition-colors duration-150 ease-out-expo " +
  "hover:bg-wash disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-transparent";

function MiniStage() {
  const [stage, dispatch] = useReducer(stageReducer, EMPTY_STAGE);
  const [lastOp, setLastOp] = useState<StageOp | null>(null);
  const run = (op: StageOp) => {
    dispatch(op);
    setLastOp(op);
  };
  const rf = stage.live ? Number(stage.live.inputs.rf) : null;

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Stage operations" className="flex flex-wrap gap-1.5">
        <button type="button" className={opButton} onClick={() => run(SHOW_OP)}>
          show_widget
        </button>
        <button
          type="button"
          className={opButton}
          disabled={rf === null}
          onClick={() => rf !== null && run({ op: "patch_widget", inputs: { rf: nextYield(rf) } })}
        >
          patch_widget
        </button>
        <button type="button" className={opButton} disabled={rf === null} onClick={() => run({ op: "clear_stage" })}>
          clear_stage
        </button>
      </div>
      <section
        aria-label="Mini Stage"
        className="flex min-h-28 flex-col justify-center rounded-lg border border-dashed border-line bg-frame p-3"
      >
        {rf === null ? (
          <p className="text-center text-sm text-muted">Stage is empty</p>
        ) : (
          <div data-micro-widget="bond-pricer" className="flex flex-col gap-1">
            <span className="num text-xs text-muted">bond-pricer · 3% coupon · 10y</span>
            <span className="num text-sm text-ink-2">Market yield {pct(rf)}</span>
            <span className="num text-2xl font-semibold text-ink">{usd(bondPrice({ ...MICRO_BOND, yield: rf }))}</span>
          </div>
        )}
      </section>
      <p data-testid="mini-stage-op" aria-live="polite" className="num min-h-10 text-xs break-words text-muted">
        {lastOp ? describeOp(lastOp) : "No Stage operation yet"}
        <span className="block text-faint">Stage version {stage.version}</span>
      </p>
    </div>
  );
}

/* Mini Detour: the answer appears inline; the Step badge never moves. */

const DETOUR_QUESTION = "Why does price fall when yields rise?";

function MiniDetour() {
  const [open, setOpen] = useState(false);
  return (
    <div role="group" aria-label="Detour demo" className="flex flex-col gap-3">
      <Pill tone={STEP_TONE.interactive} data-testid="detour-step-badge" className="self-start">
        <span className="num">Step 3 of 5</span> · interactive
      </Pill>
      <Chip pressed={open} onClick={() => setOpen((o) => !o)} className="self-start text-left">
        {DETOUR_QUESTION}
      </Chip>
      <div aria-live="polite">
        {open && (
          <article aria-label="Detour" className="rounded-lg border border-line bg-frame p-3 text-sm text-ink-2">
            <span className="num mb-1 block text-xs text-amber">Detour</span>
            A bond&rsquo;s coupons are fixed. When new bonds pay a higher yield, yours is only worth buying at a lower
            price. Back to the Step whenever you are.
          </article>
        )}
      </div>
    </div>
  );
}

/* Mini Citation: the shared CitationPill on a real Slide. */

function MiniCitation() {
  return (
    <p className="relative text-sm text-ink-2">
      A <span className="num">1%</span> fall in yield lifts the price more than a <span className="num">1%</span> rise cuts it. That asymmetry is convexity{" "}
      <CitationPill slide="7.5" anchor="container" />.
    </p>
  );
}
