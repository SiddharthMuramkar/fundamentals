"use client";

import { Button, MetricReadout, SegmentedControl, Slider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { signedUsd, usd, usdOrUnlimited } from "@/lib/format";
import {
  DAMODARAN_PAYOFF_PRESET,
  PAYOFF_DIAGRAM_DEFAULTS,
  PAYOFF_DIAGRAM_PRESETS,
  payoffDiagram,
  payoffDiagramSchema,
  type OptionPosition,
  type OptionType,
  type PayoffDiagramInputs,
} from "@/lib/widget-math";
import { useDebouncedValue } from "../hooks";
import type { WidgetComponentProps } from "../types";
import { PayoffChart } from "./PayoffChart";
import styles from "./PayoffDiagram.module.css";

/** No tutor-owned props yet (catalog's `type` is an input here so the visitor can toggle it). */
export type PayoffDiagramProps = Record<string, never>;

const dollars = (v: number) => `${v} dollars`;
const outcomeLabel = { gain: "Gain", loss: "Loss", breakeven: "Break-even" } as const;

export function PayoffDiagram({ inputs, onInputsChange }: WidgetComponentProps<PayoffDiagramProps, PayoffDiagramInputs>) {
  const out = payoffDiagram(inputs);
  const set = (patch: Partial<PayoffDiagramInputs>) => onInputsChange({ ...inputs, ...patch });
  const s = payoffDiagramSchema;
  const side = inputs.position === "buyer" ? "Bought" : "Sold";

  const announcement = useDebouncedValue(
    `${side} ${inputs.type}, strike ${usd(inputs.strike)}. At ${usd(inputs.priceAtExpiry)}: ${outcomeLabel[out.outcome]} ${signedUsd(out.pnl)}. ` +
      `Break-even ${usd(out.breakEven)}, max gain ${usdOrUnlimited(out.maxGain)}, max loss ${usdOrUnlimited(out.maxLoss)}.`,
  );

  const tone = out.outcome === "gain" ? "green" : out.outcome === "loss" ? "red" : "neutral";

  return (
    <div data-widget="payoff-diagram" className={cn(styles.root, "rounded-2xl border border-rule bg-frame p-[clamp(1rem,3cqi,1.5rem)]")}>
      <div className={styles.layout}>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <SegmentedControl
              label="Option type"
              size="sm"
              value={inputs.type}
              onChange={(v: OptionType) => set({ type: v })}
              options={[
                { value: "call", label: "Call" },
                { value: "put", label: "Put" },
              ]}
            />
            <SegmentedControl
              label="Position"
              size="sm"
              value={inputs.position}
              onChange={(v: OptionPosition) => set({ position: v })}
              options={[
                { value: "buyer", label: "Buyer" },
                { value: "seller", label: "Seller" },
              ]}
            />
          </div>
          <Slider
            label="Strike (K)"
            value={inputs.strike}
            min={s.strike.min}
            max={s.strike.max}
            step={s.strike.step}
            onChange={(v) => set({ strike: v })}
            valueText={dollars}
            format={(v) => usd(v)}
          />
          <Slider
            label="Premium"
            value={inputs.premium}
            min={s.premium.min}
            max={s.premium.max}
            step={s.premium.step}
            onChange={(v) => set({ premium: v })}
            valueText={dollars}
            format={(v) => usd(v)}
          />
          <Slider
            label="Price at expiry (S_T)"
            value={inputs.priceAtExpiry}
            min={s.priceAtExpiry.min}
            max={s.priceAtExpiry.max}
            step={s.priceAtExpiry.step}
            onChange={(v) => set({ priceAtExpiry: v })}
            valueText={dollars}
            format={(v) => usd(v)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div data-testid="readout-pnl" data-explain-target="stat:pnl">
            <MetricReadout
              label={`P&L at ${usd(inputs.priceAtExpiry)}`}
              value={signedUsd(out.pnl)}
              tone={tone}
              size="lg"
              detail={`${outcomeLabel[out.outcome]} · payoff ${usd(out.payoff)} ${inputs.position === "buyer" ? "−" : "vs"} premium ${usd(inputs.premium)}`}
            />
          </div>

          <PayoffChart inputs={inputs} outputs={out} onPriceAtExpiryChange={(v) => set({ priceAtExpiry: v })} />

          <div className={styles.readouts}>
            <div data-testid="readout-breakeven" data-explain-target="point:breakeven">
              <MetricReadout label="Break-even" value={usd(out.breakEven)} detail={inputs.type === "call" ? "K + premium" : "K − premium"} />
            </div>
            <div data-testid="readout-max-gain" data-explain-target="stat:max-gain">
              <MetricReadout label="Max gain" tone="green" value={usdOrUnlimited(out.maxGain)} detail="▲ best case" />
            </div>
            <div data-testid="readout-max-loss" data-explain-target="stat:max-loss">
              <MetricReadout label="Max loss" tone="red" value={usdOrUnlimited(out.maxLoss)} detail="▼ worst case" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
        <Button size="sm" variant="ghost" onClick={() => onInputsChange({ ...PAYOFF_DIAGRAM_PRESETS[DAMODARAN_PAYOFF_PRESET].inputs })}>
          {"Load Damodaran's Example"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onInputsChange({ ...PAYOFF_DIAGRAM_DEFAULTS })}>
          Reset
        </Button>
        <span className="num ml-auto text-xs text-muted">Slides 9.3–9.5 · Illustrative numbers</span>
      </div>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
