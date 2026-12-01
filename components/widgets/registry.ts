/**
 * The one Widget registry. Ids are the final catalog names (docs/spec/widget-catalog.md,
 * lessons/*.yaml); a rename happens here only. The Playground renders its tab
 * rail from `PLAYGROUND_WIDGETS` in order; later tickets append to it.
 */
import { BOND_PRICER_DEFAULTS, BOND_PRICER_PRESETS, BOND_PRICER_TARGETS, DAMODARAN_BOND_PRESET } from "@/lib/widget-math";
import { BondPricer, type BondPricerProps } from "./bond-pricer/BondPricer";
import { BALANCE_SHEET_DEFAULTS, BALANCE_SHEET_PRESETS, BALANCE_SHEET_TARGETS, DAMODARAN_BALANCE_SHEET_PRESET } from "@/lib/widget-math";
import { BalanceSheet, type BalanceSheetProps } from "./balance-sheet/BalanceSheet";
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
  "balance-sheet": defineWidget<BalanceSheetProps, typeof BALANCE_SHEET_DEFAULTS>({
    id: "balance-sheet",
    title: "Balance sheet",
    component: BalanceSheet,
    defaultProps: {},
    defaultInputs: BALANCE_SHEET_DEFAULTS,
    damodaranInputs: BALANCE_SHEET_PRESETS[DAMODARAN_BALANCE_SHEET_PRESET].inputs,
    targets: BALANCE_SHEET_TARGETS,
  }),
} as const;

export type WidgetId = keyof typeof WIDGETS;

export const PLAYGROUND_WIDGETS: readonly WidgetId[] = ["bond-pricer", "balance-sheet"];
