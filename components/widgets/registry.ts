/**
 * The one Widget registry. Ids are the final catalog names (docs/spec/widget-catalog.md,
 * lessons/*.yaml); a rename happens here only. The Playground renders its tab
 * rail from `PLAYGROUND_WIDGETS` in order; later tickets append to it.
 */
import {
  BOND_PRICER_DEFAULTS,
  BOND_PRICER_INPUT_LABELS,
  BOND_PRICER_PRESETS,
  BOND_PRICER_TARGET_LABELS,
  BOND_PRICER_TARGETS,
  bondPricerSchema,
  DAMODARAN_BOND_PRESET,
} from "@/lib/widget-math";
import { BondPricer, type BondPricerProps } from "./bond-pricer/BondPricer";
import { PayoffDiagram, type PayoffDiagramProps } from "./payoff-diagram/PayoffDiagram";
import {
  CASH_FLOW_TIMELINE_DEFAULTS,
  CASH_FLOW_TIMELINE_PRESETS,
  CASH_FLOW_TIMELINE_TARGETS,
  DAMODARAN_TIMELINE_PRESET,
  type CashFlowTimelineInputs,
} from "@/lib/widget-math";
import { CashFlowTimeline, type CashFlowTimelineProps } from "./cash-flow-timeline/CashFlowTimeline";
import { BALANCE_SHEET_DEFAULTS, BALANCE_SHEET_PRESETS, BALANCE_SHEET_TARGETS, DAMODARAN_BALANCE_SHEET_PRESET } from "@/lib/widget-math";
import { BalanceSheet, type BalanceSheetProps } from "./balance-sheet/BalanceSheet";
import {
  DAMODARAN_QUIZ_PRESET,
  LESSON_07_PRICING_QUIZ,
  QUIZ_DEFAULTS,
  QUIZ_INPUT_LABELS,
  QUIZ_PRESETS,
  QUIZ_TARGETS,
  type QuizInputs,
} from "@/lib/widget-math";
import { Quiz, quizActionLabels, type QuizProps } from "./quiz/Quiz";
import type { WidgetDefinition } from "./types";
import { DAMODARAN_PAYOFF_PRESET, PAYOFF_DIAGRAM_DEFAULTS, PAYOFF_DIAGRAM_PRESETS, PAYOFF_DIAGRAM_TARGETS } from "@/lib/widget-math";

function defineWidget<P, I>(def: WidgetDefinition<P, I>): WidgetDefinition<P, I> {
  return def;
}

export const WIDGETS = {
  "bond-pricer": defineWidget<BondPricerProps, typeof BOND_PRICER_DEFAULTS>({
    id: "bond-pricer",
    title: "Bond pricer",
    component: BondPricer,
    defaultProps: { credit: "on" },
    defaultInputs: BOND_PRICER_DEFAULTS,
    damodaranInputs: BOND_PRICER_PRESETS[DAMODARAN_BOND_PRESET].inputs,
    targets: BOND_PRICER_TARGETS,
    actionLabels: () => BOND_PRICER_TARGET_LABELS,
    snapshotFormat: { schema: bondPricerSchema, labels: BOND_PRICER_INPUT_LABELS },
  }),
  "payoff-diagram": defineWidget<PayoffDiagramProps, typeof PAYOFF_DIAGRAM_DEFAULTS>({
    id: "payoff-diagram",
    title: "Payoff diagram",
    component: PayoffDiagram,
    defaultProps: {},
    defaultInputs: PAYOFF_DIAGRAM_DEFAULTS,
    damodaranInputs: PAYOFF_DIAGRAM_PRESETS[DAMODARAN_PAYOFF_PRESET].inputs,
    targets: PAYOFF_DIAGRAM_TARGETS,
  }),
  "cash-flow-timeline": defineWidget<CashFlowTimelineProps, CashFlowTimelineInputs>({
    id: "cash-flow-timeline",
    title: "Time value",
    component: CashFlowTimeline,
    defaultProps: {},
    defaultInputs: CASH_FLOW_TIMELINE_DEFAULTS,
    damodaranInputs: CASH_FLOW_TIMELINE_PRESETS[DAMODARAN_TIMELINE_PRESET].inputs,
    targets: CASH_FLOW_TIMELINE_TARGETS,
  }),
  "balance-sheet": defineWidget<BalanceSheetProps, typeof BALANCE_SHEET_DEFAULTS>({
    id: "balance-sheet",
    title: "Balance sheet",
    component: BalanceSheet,
    defaultProps: {},
    defaultInputs: BALANCE_SHEET_DEFAULTS,
    damodaranInputs: BALANCE_SHEET_PRESETS[DAMODARAN_BALANCE_SHEET_PRESET].inputs,
    targets: BALANCE_SHEET_TARGETS,
  }),
  quiz: defineWidget<QuizProps, QuizInputs>({
    id: "quiz",
    title: "Quiz",
    component: Quiz,
    defaultProps: LESSON_07_PRICING_QUIZ,
    defaultInputs: QUIZ_DEFAULTS,
    damodaranInputs: QUIZ_PRESETS[DAMODARAN_QUIZ_PRESET].inputs,
    targets: QUIZ_TARGETS,
    actionLabels: (props) => quizActionLabels(props.questions ?? []),
    snapshotFormat: { schema: {}, labels: QUIZ_INPUT_LABELS },
  }),
} as const;

export type WidgetId = keyof typeof WIDGETS;

export const PLAYGROUND_WIDGETS: readonly WidgetId[] = ["bond-pricer", "payoff-diagram", "cash-flow-timeline", "balance-sheet", "quiz"];

/** True for ids in the registry (tutor JSON may name others). */
export const isWidgetId = (id: string): id is WidgetId => id in WIDGETS;
