import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "blue" | "green" | "amber" | "red";

const tones: Record<Tone, string> = {
  neutral: "border-line text-ink-2",
  blue: "border-[color-mix(in_oklab,var(--blue)_45%,transparent)] text-blue",
  green: "border-[color-mix(in_oklab,var(--green)_45%,transparent)] text-green",
  amber: "border-[color-mix(in_oklab,var(--amber)_45%,transparent)] text-amber",
  red: "border-[color-mix(in_oklab,var(--red)_45%,transparent)] text-red",
};

const pillBase = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs leading-5";

/** Static label (Step type, Widget tag, category). */
export function Pill({ tone = "neutral", className, ...rest }: ComponentProps<"span"> & { tone?: Tone }) {
  return <span className={cn(pillBase, tones[tone], className)} {...rest} />;
}

/** Interactive pill (filter, Detour suggestion). `pressed` renders the active/selected state. */
export function Chip({
  tone = "neutral",
  pressed,
  className,
  type = "button",
  ...rest
}: ComponentProps<"button"> & { tone?: Tone; pressed?: boolean }) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cn(
        pillBase,
        "hit-44 min-h-9 px-3.5 text-sm transition-colors duration-150 ease-out-expo hover:bg-wash",
        pressed ? "border-blue bg-[color-mix(in_oklab,var(--blue)_14%,transparent)] text-ink" : tones[tone],
        className,
      )}
      {...rest}
    />
  );
}
