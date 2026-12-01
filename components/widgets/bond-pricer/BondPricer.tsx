"use client";

import { useId } from "react";
import { Button, Chip, MetricReadout, SegmentedControl, Slider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pct, signedPct, usd } from "@/lib/format";
import {
  BOND_PRICER_DEFAULTS,
  BOND_PRICER_PRESETS,
  BOND_PRICER_RATINGS,
  bondPricer,
  bondPricerSchema,
  DAMODARAN_BOND_PRESET,
  defaultSpread,
  SPREAD_YEARS,
  type BondPricerInputs,
  type BondPricerPresetId,
  type BondPricerRating,
  type SpreadYear,
} from "@/lib/widget-math";
import { useDebouncedValue } from "../hooks";
import type { WidgetComponentProps } from "../types";
import { PriceYieldCurve } from "./PriceYieldCurve";
import styles from "./BondPricer.module.css";

/** Tutor-owned props (catalog subset). `credit: "off"` hides the rating selector. */
export type BondPricerProps = {
  credit?: "on" | "off";
  /** Preset `Load Damodaran's Example` applies (default DAMODARAN_BOND_PRESET). */
  damodaranPreset?: BondPricerPresetId;
};

const SHOCK_SIZE = 0.01;

/** Slider units are percent; inputs are decimals. Round away float noise. */
const toPct = (rate: number) => Math.round(rate * 10000) / 100;
const fromPct = (v: number) => Math.round(v * 100) / 10000;

export function BondPricer({ props, inputs, onInputsChange, onAction, actionsDisabled }: WidgetComponentProps<BondPricerProps, BondPricerInputs>) {
  const out = bondPricer(inputs);
  const set = (patch: Partial<BondPricerInputs>) => onInputsChange({ ...inputs, ...patch });
  const ratingId = useId();
  const showCredit = props.credit !== "off";
  const s = bondPricerSchema;

  const announcement = useDebouncedValue(
    `${inputs.maturity}-year bond. Price ${usd(out.price)}, yield to maturity ${pct(out.ytm)}, current yield ${pct(out.currentYield)}.` +
      (out.shock
        ? ` Rates down 1%: ${signedPct(out.shock.ratesDown.pctChange)}; rates up 1%: ${signedPct(out.shock.ratesUp.pctChange)}.`
        : ""),
  );

  const parNote = Math.abs(out.price - 1000) < 0.005 ? "At par" : out.price > 1000 ? "Above par" : "Below par";

  return (
    <div data-widget="bond-pricer" className={cn(styles.root, "rounded-2xl border border-rule bg-frame p-[clamp(1rem,3cqi,1.5rem)]")}>
      <div className={styles.layout}>
        <div className="flex min-w-0 flex-col gap-4">
          <Slider
            label="Coupon rate"
            value={toPct(inputs.coupon)}
            min={toPct(s.coupon.min)}
            max={toPct(s.coupon.max)}
            step={toPct(s.coupon.step)}
            onChange={(v) => set({ coupon: fromPct(v) })}
            valueText={(v) => `${v.toFixed(2)} percent`}
            format={(v) => `${v.toFixed(2)}%`}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-ink-2" aria-hidden="true">
              Maturity
            </span>
            <SegmentedControl
              label="Maturity"
              size="sm"
              value={String(inputs.maturity)}
              onChange={(v) => set({ maturity: Number(v) })}
              options={s.maturity.options.map((m) => ({ value: String(m), label: <span className="num">{m}y</span> }))}
              className="self-start"
            />
          </div>
          <Slider
            label="Market yield"
            value={toPct(inputs.rf)}
            min={toPct(s.rf.min)}
            max={toPct(s.rf.max)}
            step={toPct(s.rf.step)}
            onChange={(v) => set({ rf: fromPct(v) })}
            valueText={(v) => `${v.toFixed(2)} percent`}
            format={(v) => `${v.toFixed(2)}%`}
          />
          {showCredit ? (
            <div className="flex flex-col gap-1.5" data-explain-target={inputs.rating === "none" ? undefined : `rating:${inputs.rating}`}>
              <label htmlFor={ratingId} className="text-sm text-ink-2">
                Credit rating <span className="num text-muted">({inputs.spreadYear} spreads)</span>
              </label>
              <select
                id={ratingId}
                value={inputs.rating}
                onChange={(e) => set({ rating: e.currentTarget.value as BondPricerRating })}
                className={cn(styles.select, "num text-sm")}
              >
                <option value="none">None — Treasury</option>
                {BOND_PRICER_RATINGS.map((r) => (
                  <option key={r} value={r}>
                    {`${r}  +${pct(defaultSpread(r, inputs.spreadYear))}`}
                  </option>
                ))}
              </select>
              <SegmentedControl
                label="Spread year (Slide 7.9)"
                size="sm"
                value={String(inputs.spreadYear)}
                onChange={(v) => set({ spreadYear: Number(v) as SpreadYear })}
                options={SPREAD_YEARS.map((y) => ({ value: String(y), label: <span className="num">{y}</span> }))}
                className="self-start"
              />
            </div>
          ) : null}
          <Chip
            tone="amber"
            pressed={inputs.shock > 0}
            onClick={() => set({ shock: inputs.shock > 0 ? 0 : SHOCK_SIZE })}
            className="self-start"
          >
            <span className="num">±1%</span> Rate Shock
          </Chip>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className={styles.stats}>
            <div data-testid="readout-price" data-explain-target="stat:price">
              <MetricReadout
                label="Price"
                value={usd(out.price)}
                size="lg"
                detail={out.spread > 0 ? `Treasury ${usd(out.riskFreePrice)}` : parNote}
              />
            </div>
            <div data-testid="readout-ytm" data-explain-target="stat:ytm">
              <MetricReadout
                label="YTM"
                value={pct(out.ytm)}
                detail={out.spread > 0 ? `${pct(inputs.rf)} + ${pct(out.spread)} spread` : "Risk-free"}
              />
            </div>
            <div data-testid="readout-current-yield" data-explain-target="stat:current-yield">
              <MetricReadout label="Current yield" value={pct(out.currentYield)} detail={`${usd(inputs.coupon * 1000)} / price`} />
            </div>
          </div>

          <PriceYieldCurve coupon={inputs.coupon} maturity={inputs.maturity} outputs={out} />

          {out.shock ? (
            <div className={styles.readouts}>
              <div data-testid="readout-shock-down" data-explain-target="stat:shock-down">
                <MetricReadout
                  label="Rates −1%"
                  tone="green"
                  value={signedPct(out.shock.ratesDown.pctChange)}
                  detail={usd(out.shock.ratesDown.price)}
                />
              </div>
              <div data-testid="readout-shock-up" data-explain-target="stat:shock-up">
                <MetricReadout
                  label="Rates +1%"
                  tone="red"
                  value={signedPct(out.shock.ratesUp.pctChange)}
                  detail={usd(out.shock.ratesUp.price)}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
        <Button size="sm" variant="ghost" onClick={() => onInputsChange({ ...BOND_PRICER_PRESETS[props.damodaranPreset ?? DAMODARAN_BOND_PRESET].inputs })}>
          {"Load Damodaran's Example"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onInputsChange({ ...BOND_PRICER_DEFAULTS })}>
          Reset
        </Button>
        <span className="num ml-auto text-xs text-muted">Slides 7.3–7.11</span>
      </div>

      {onAction ? (
        <div role="group" aria-label="Widget Actions" className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={actionsDisabled}
            onClick={() => onAction({ type: "explain", targetId: "curve:price-yield" })}
          >
            Explain this
          </Button>
          <Button size="sm" disabled={actionsDisabled} onClick={() => onAction({ type: "continue" })}>
            Continue →
          </Button>
        </div>
      ) : null}

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
