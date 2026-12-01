"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import styles from "./Slider.module.css";

type Props = {
  /** Accessible name, e.g. "Market yield". Also the visible label unless `hideLabel`. */
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Spoken value, e.g. v => `${v.toFixed(2)} percent`. */
  valueText: (value: number) => string;
  /** Visible formatted value, e.g. v => `${v.toFixed(2)}%`. Defaults to valueText. */
  format?: (value: number) => string;
  hideLabel?: boolean;
  className?: string;
};

/**
 * Native range input, styled. The input itself is 44px tall so the whole
 * track is a touch target; arrow keys and Page Up/Down come for free.
 */
export function Slider({ label, value, min, max, step, onChange, valueText, format, hideLabel, className }: Props) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className={cn("flex items-baseline justify-between gap-3 text-sm", hideLabel && "sr-only")}>
        <label htmlFor={id} className="text-ink-2">
          {label}
        </label>
        <output htmlFor={id} className="num text-ink">
          {(format ?? valueText)(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={`${label}, ${valueText(value)}`}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
        className={styles.range}
        style={{ "--pct": `${pct}%` } as React.CSSProperties}
      />
    </div>
  );
}
