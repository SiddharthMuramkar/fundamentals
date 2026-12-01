"use client";

import { Button, Chip, MetricReadout, Pill, Slider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pct, signedPct } from "@/lib/format";
import {
  BALANCE_SHEET_DEFAULTS,
  BALANCE_SHEET_PRESETS,
  balanceSheet,
  balanceSheetSchema,
  DAMODARAN_BALANCE_SHEET_PRESET,
  LIFE_CYCLE_PRESETS,
  type BalanceSheetInputs,
} from "@/lib/widget-math";
import { useDebouncedValue } from "../hooks";
import type { WidgetComponentProps } from "../types";
import styles from "./BalanceSheet.module.css";

/** Tutor-owned props. None yet (catalog `highlight` comes with Lesson 8). */
export type BalanceSheetProps = Record<string, never>;

const toPct = (rate: number) => Math.round(rate * 10000) / 100;
const fromPct = (v: number) => Math.round(v * 100) / 10000;

const millions = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
/** 1250 → "$1,250M", -187.5 → "−$187.5M" (true minus). */
function usdM(n: number): string {
  const s = millions.format(Math.abs(n));
  return `${n < 0 && s !== "0" ? "−" : ""}$${s}M`;
}

const sameInputs = (a: BalanceSheetInputs, b: BalanceSheetInputs) =>
  (Object.keys(a) as (keyof BalanceSheetInputs)[]).every((k) => a[k] === b[k]);

type BoxProps = { target: string; label: string; value: number; scale: number; tone: string; negative?: boolean };

function Box({ target, label, value, scale, tone, negative = false }: BoxProps) {
  return (
    <div
      data-explain-target={target}
      data-negative={negative}
      data-nonzero={value !== 0}
      className={cn(styles.box, tone, negative && styles.negative, Math.abs(value) / scale < 0.2 && styles.oneLine)}
      style={{ height: `${(Math.abs(value) / scale) * 100}%` }}
    >
      <span>{label}</span>
      <span className="num">{usdM(value)}</span>
    </div>
  );
}

export function BalanceSheet({ inputs, onInputsChange }: WidgetComponentProps<BalanceSheetProps, BalanceSheetInputs>) {
  const out = balanceSheet(inputs);
  const set = (patch: Partial<BalanceSheetInputs>) => onInputsChange({ ...inputs, ...patch });
  const s = balanceSheetSchema;

  const growthNegative = out.growthAssets < 0;
  const equityNegative = out.equity < 0;
  // Both columns share one scale so box areas compare across the T-account.
  const scale = Math.max(out.assetsInPlace + Math.abs(out.growthAssets), out.debt + Math.abs(out.equity), 1e-9);
  const activePreset = LIFE_CYCLE_PRESETS.find((id) => sameInputs(BALANCE_SHEET_PRESETS[id].inputs, inputs));
  const stage = activePreset ? BALANCE_SHEET_PRESETS[activePreset].expect : null;

  const summary =
    `Assets in place ${usdM(out.assetsInPlace)}, growth assets ${usdM(out.growthAssets)}` +
      (growthNegative ? " (growth destroys value)" : "") +
    `, debt ${usdM(out.debt)}, equity ${usdM(out.equity)}.`;
  const announcement = useDebouncedValue(summary);

  const money = (key: "aipCashFlow" | "growthInvestment" | "debt", label: string) => (
    <Slider
      label={label}
      value={inputs[key]}
      min={s[key].min}
      max={s[key].max}
      step={s[key].step}
      onChange={(v) => set({ [key]: v })}
      valueText={(v) => `${v} million dollars`}
      format={(v) => usdM(v)}
    />
  );
  const rate = (key: "growthReturn" | "costOfCapital", label: string) => (
    <Slider
      label={label}
      value={toPct(inputs[key])}
      min={toPct(s[key].min)}
      max={toPct(s[key].max)}
      step={toPct(s[key].step)}
      onChange={(v) => set({ [key]: fromPct(v) })}
      valueText={(v) => `${v.toFixed(2)} percent`}
      format={(v) => `${v.toFixed(2)}%`}
    />
  );

  return (
    <div data-widget="balance-sheet" className={cn(styles.root, "rounded-2xl border border-rule bg-frame p-[clamp(1rem,3cqi,1.5rem)]")}>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Life-cycle presets">
        {LIFE_CYCLE_PRESETS.map((id) => (
          <Chip key={id} pressed={activePreset === id} onClick={() => onInputsChange({ ...BALANCE_SHEET_PRESETS[id].inputs })}>
            {BALANCE_SHEET_PRESETS[id].label}
          </Chip>
        ))}
      </div>

      <div className={styles.layout}>
        <div className="flex min-w-0 flex-col gap-4">
          {money("aipCashFlow", "Earning power")}
          {money("growthInvestment", "New investment")}
          <div className="flex flex-col gap-1">
            {rate("growthReturn", "Return on new investment")}
            <span className={cn("num text-xs", growthNegative ? "text-red" : "text-muted")}>
              Excess return {signedPct(out.excessReturn)}
            </span>
          </div>
          {rate("costOfCapital", "Cost of capital")}
          {money("debt", "Debt")}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className={styles.sheet} role="img" aria-label={summary}>
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-xs tracking-[0.08em] text-muted uppercase">Assets</span>
              <div className={styles.column}>
                <Box target="box:aip" label="Assets in Place" value={out.assetsInPlace} scale={scale} tone={styles.aip} />
                <Box
                  target="box:growth"
                  label="Growth Assets"
                  value={out.growthAssets}
                  scale={scale}
                  tone={styles.growth}
                  negative={growthNegative}
                />
              </div>
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-xs tracking-[0.08em] text-muted uppercase">Financing</span>
              <div className={styles.column}>
                <Box target="box:debt" label="Debt" value={out.debt} scale={scale} tone={styles.debt} />
                <Box
                  target="box:equity"
                  label="Equity"
                  value={out.equity}
                  scale={scale}
                  tone={styles.equity}
                  negative={equityNegative}
                />
              </div>
            </div>
          </div>

          <div className={styles.readouts}>
            <div data-testid="readout-assets-in-place">
              <MetricReadout label="Assets in place" size="sm" value={usdM(out.assetsInPlace)} detail={`${usdM(inputs.aipCashFlow)} ÷ ${pct(inputs.costOfCapital)}`} />
            </div>
            <div data-testid="readout-growth-assets">
              <MetricReadout
                label="Growth assets"
                size="sm"
                tone={growthNegative ? "red" : "green"}
                value={usdM(out.growthAssets)}
                detail={growthNegative ? "ROIC < r: destroys value" : "ROIC ≥ r"}
              />
            </div>
            <div data-testid="readout-debt">
              <MetricReadout label="Debt" size="sm" value={usdM(out.debt)} detail="Fixed claim" />
            </div>
            <div data-testid="readout-equity">
              <MetricReadout
                label="Equity"
                size="sm"
                tone={equityNegative ? "red" : "neutral"}
                value={usdM(out.equity)}
                detail={equityNegative ? "Debt exceeds value" : "Residual claim"}
              />
            </div>
          </div>

          <p data-testid="simplification-note" className="text-xs text-muted">
            Simplified: Growth Assets = New investment × (ROIC − cost of capital) ÷ cost of capital. Assets = Debt + Equity ={" "}
            <span className="num text-ink-2">{usdM(out.firmValue)}</span>.
          </p>
          {stage ? (
            <p className="text-xs text-ink-2" data-testid="life-cycle-stage">
              <span className="num text-muted">Slide 2.7 · {stage.stage}:</span> assets in place &ldquo;{stage.assetsInPlace}&rdquo;; growth
              assets &ldquo;{stage.growthAssets}&rdquo;.
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
        <Button size="sm" variant="ghost" onClick={() => onInputsChange({ ...BALANCE_SHEET_PRESETS[DAMODARAN_BALANCE_SHEET_PRESET].inputs })}>
          {"Load Damodaran's Example"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onInputsChange({ ...BALANCE_SHEET_DEFAULTS })}>
          Reset
        </Button>
        <Pill tone="amber">Illustrative numbers</Pill>
        <span className="num ml-auto text-xs text-muted">Slides 2.1–2.7</span>
      </div>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
