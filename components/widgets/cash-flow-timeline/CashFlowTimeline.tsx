"use client";

import { useId } from "react";
import { Button, MetricReadout, Numerals, SegmentedControl, Slider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pct, usd } from "@/lib/format";
import {
  CASH_FLOW_TIMELINE_DEFAULTS,
  CASH_FLOW_TIMELINE_PRESETS,
  cashFlowTimeline,
  cashFlowTimelineSchema,
  DAMODARAN_TIMELINE_PRESET,
  MAX_PARTS,
  TIMELINE_MAX_YEAR,
  type CashFlowPart,
  type CashFlowTimelineInputs,
  type Frequency,
  type PartType,
} from "@/lib/widget-math";
import { useDebouncedValue } from "../hooks";
import type { WidgetComponentProps } from "../types";
import { TimelineChart } from "./TimelineChart";
import styles from "./CashFlowTimeline.module.css";

/** Tutor-owned props. None yet: the catalog's `view: pv|fv` can land here later. */
export type CashFlowTimelineProps = Record<string, never>;

const FREQUENCY_LABELS: Record<Frequency, string> = {
  annual: "Annual",
  semiannual: "Semi-annual",
  monthly: "Monthly",
  continuous: "Continuous",
};

/** Slider units are percent; inputs are decimals. Round away float noise. */
const toPct = (rate: number) => Math.round(rate * 10000) / 100;
const fromPct = (v: number) => Math.round(v * 100) / 10000;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(v) ? v : min));

function PartEditor({
  index,
  part,
  onChange,
  onRemove,
}: {
  index: number;
  part: CashFlowPart;
  onChange: (next: CashFlowPart) => void;
  onRemove?: () => void;
}) {
  const id = useId();
  const f = cashFlowTimelineSchema.parts.item;
  const n = index + 1;
  const set = (patch: Partial<CashFlowPart>) => onChange({ ...part, ...patch });
  const num = (key: "amount" | "start" | "n", raw: string) =>
    set({ [key]: clamp(Math.round(Number(raw)), f[key].min, f[key].max) });

  return (
    <fieldset className={styles.part} data-explain-target={`part:${index}`}>
      <legend className="sr-only">{`Part ${n}`}</legend>
      <div className={styles.field}>
        <label htmlFor={`${id}-type`} className="text-xs text-muted">
          <Numerals>{`Part ${n} type`}</Numerals>
        </label>
        <select
          id={`${id}-type`}
          value={part.type}
          onChange={(e) => set({ type: e.currentTarget.value as PartType })}
          className={cn(styles.input, "text-sm")}
        >
          <option value="annuity">Annuity</option>
          <option value="simple">Simple</option>
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-amount`} className="text-xs text-muted">
          <Numerals>{`Part ${n} amount`}</Numerals>
        </label>
        <input
          id={`${id}-amount`}
          type="number"
          inputMode="numeric"
          min={f.amount.min}
          max={f.amount.max}
          step={f.amount.step}
          value={part.amount}
          onChange={(e) => num("amount", e.currentTarget.value)}
          className={cn(styles.input, "num text-sm")}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-start`} className="text-xs text-muted">
          <Numerals>{part.type === "simple" ? `Part ${n} year` : `Part ${n} first year`}</Numerals>
        </label>
        <input
          id={`${id}-start`}
          type="number"
          inputMode="numeric"
          min={f.start.min}
          max={f.start.max}
          step={1}
          value={part.start}
          onChange={(e) => num("start", e.currentTarget.value)}
          className={cn(styles.input, "num text-sm")}
        />
      </div>
      {part.type === "annuity" ? (
        <div className={styles.field}>
          <label htmlFor={`${id}-n`} className="text-xs text-muted">
            <Numerals>{`Part ${n} years`}</Numerals>
          </label>
          <input
            id={`${id}-n`}
            type="number"
            inputMode="numeric"
            min={f.n.min}
            max={f.n.max}
            step={1}
            value={part.n}
            onChange={(e) => num("n", e.currentTarget.value)}
            className={cn(styles.input, "num text-sm")}
          />
        </div>
      ) : (
        <div />
      )}
      {onRemove ? (
        <Button size="sm" variant="ghost" onClick={onRemove} className="col-span-2 justify-self-start" aria-label={`Remove part ${n}`}>
          Remove
        </Button>
      ) : null}
    </fieldset>
  );
}

export function CashFlowTimeline({ inputs, onInputsChange }: WidgetComponentProps<CashFlowTimelineProps, CashFlowTimelineInputs>) {
  const out = cashFlowTimeline(inputs);
  const set = (patch: Partial<CashFlowTimelineInputs>) => onInputsChange({ ...inputs, ...patch });
  const setPart = (i: number, next: CashFlowPart) => set({ parts: inputs.parts.map((p, j) => (j === i ? next : p)) });
  const s = cashFlowTimelineSchema;
  const tableId = useId();

  const addPart = () => {
    const last = out.flows.length;
    set({ parts: [...inputs.parts, { type: "simple", amount: 100, start: Math.min(TIMELINE_MAX_YEAR, last + 1), n: 1 }] });
  };

  const announcement = useDebouncedValue(
    `Total present value ${usd(out.total)} for ${usd(out.nominal)} of future cash flows, ` +
      `at ${pct(inputs.r)} compounded ${FREQUENCY_LABELS[inputs.frequency].toLowerCase()}; effective annual rate ${pct(out.ear)}.`,
  );

  return (
    <div data-widget="cash-flow-timeline" className={cn(styles.root, "rounded-2xl border border-rule bg-frame p-[clamp(1rem,3cqi,1.5rem)]")}>
      <div className={styles.layout}>
        <div className="flex min-w-0 flex-col gap-4">
          <Slider
            label="Discount rate"
            value={toPct(inputs.r)}
            min={toPct(s.r.min)}
            max={toPct(s.r.max)}
            step={toPct(s.r.step)}
            onChange={(v) => set({ r: fromPct(v) })}
            valueText={(v) => `${v.toFixed(2)} percent`}
            format={(v) => `${v.toFixed(2)}%`}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-ink-2" aria-hidden="true">
              Compounding
            </span>
            <SegmentedControl
              label="Compounding frequency"
              size="sm"
              value={inputs.frequency}
              onChange={(v) => set({ frequency: v })}
              options={s.frequency.options.map((f) => ({ value: f, label: FREQUENCY_LABELS[f] }))}
              className={cn(styles.freq, "self-start")}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm text-ink-2">Cash flows</span>
            {inputs.parts.map((p, i) => (
              <PartEditor
                key={i}
                index={i}
                part={p}
                onChange={(next) => setPart(i, next)}
                onRemove={inputs.parts.length > 1 ? () => set({ parts: inputs.parts.filter((_, j) => j !== i) }) : undefined}
              />
            ))}
            {inputs.parts.length < MAX_PARTS ? (
              <Button size="sm" variant="ghost" onClick={addPart} className="self-start">
                Add cash flow
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className={styles.readouts}>
            <div data-testid="readout-total" data-explain-target="stat:sum">
              <MetricReadout label="Present value" value={usd(out.total)} size="lg" detail={`of ${usd(out.nominal)} future`} />
            </div>
            <div data-testid="readout-shortcut" data-explain-target="stat:shortcut">
              <MetricReadout
                label="Shortcut"
                value={usd(out.shortcut)}
                detail={inputs.parts.length > 1 ? "Sum of part formulas" : inputs.parts[0]?.type === "simple" ? "CF / (1+r)^t" : "Annuity formula"}
              />
            </div>
            <div data-testid="readout-ear" data-explain-target="stat:ear">
              <MetricReadout label="Effective rate" value={pct(out.ear)} detail={`${pct(inputs.r)} ${FREQUENCY_LABELS[inputs.frequency].toLowerCase()}`} />
            </div>
          </div>

          <TimelineChart outputs={out} />

          <div className={styles.tableWrap}>
            <table className={cn(styles.table, "num text-xs")} aria-labelledby={tableId}>
              <caption id={tableId} className="sr-only">
                PV breakdown
              </caption>
              <thead>
                <tr className="text-muted">
                  <th scope="col">Year</th>
                  <th scope="col">Cash flow</th>
                  <th scope="col">Discount factor</th>
                  <th scope="col">PV</th>
                </tr>
              </thead>
              <tbody>
                {out.flows.map((f) => (
                  <tr key={f.t}>
                    <td>{f.t}</td>
                    <td>{usd(f.amount)}</td>
                    <td>{f.df.toFixed(4)}</td>
                    <td>{usd(f.pv)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-medium text-ink">
                  <th scope="row">Total</th>
                  <td>{usd(out.nominal)}</td>
                  <td />
                  <td>{usd(out.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onInputsChange(structuredClone(CASH_FLOW_TIMELINE_PRESETS[DAMODARAN_TIMELINE_PRESET].inputs) as CashFlowTimelineInputs)}
        >
          {"Load Damodaran's Example"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onInputsChange(structuredClone(CASH_FLOW_TIMELINE_DEFAULTS))}>
          Reset
        </Button>
        <span className="num ml-auto text-xs text-muted">Slides 6.4–6.10</span>
      </div>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
