/**
 * The one Widget registry. Ids are the final catalog names (docs/spec/widget-catalog.md,
 * lessons/*.yaml); a rename happens here only. The Playground renders its tab
 * rail from `PLAYGROUND_WIDGETS` in order; later tickets append to it.
 */
import { BOND_PRICER_DEFAULTS, BOND_PRICER_PRESETS, BOND_PRICER_TARGETS, DAMODARAN_BOND_PRESET } from "@/lib/widget-math";
import { BondPricer, type BondPricerProps } from "./bond-pricer/BondPricer";
import {
  CASH_FLOW_TIMELINE_DEFAULTS,
  CASH_FLOW_TIMELINE_PRESETS,
  CASH_FLOW_TIMELINE_TARGETS,
  DAMODARAN_TIMELINE_PRESET,
  type CashFlowTimelineInputs,
} from "@/lib/widget-math";
import { CashFlowTimeline, type CashFlowTimelineProps } from "./cash-flow-timeline/CashFlowTimeline";
import type { WidgetDefinition } from "./types";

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
} as const;

export type WidgetId = keyof typeof WIDGETS;

export const PLAYGROUND_WIDGETS: readonly WidgetId[] = [
  "bond-pricer",
  "cash-flow-timeline",
];
