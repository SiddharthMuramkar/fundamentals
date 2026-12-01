import { cn } from "@/lib/cn";
import { Numerals } from "./Numerals";
import type { Tone } from "./Pill";

const toneText: Record<Tone, string> = {
  neutral: "text-ink",
  blue: "text-blue",
  green: "text-green",
  amber: "text-amber",
  red: "text-red",
};

type Props = {
  label: string;
  /** Already-formatted value, e.g. "$1,089.83". Rendered in tabular mono. */
  value: string;
  /** Optional secondary line, e.g. "+9.06% if yields fall 1%". */
  detail?: string;
  tone?: Tone;
  size?: "sm" | "md" | "lg";
  className?: string;
};

/** A labelled number. Colour never carries meaning alone: pass signs/labels in `value`/`detail`. */
export function MetricReadout({ label, value, detail, tone = "neutral", size = "md", className }: Props) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)}>
      <span className="text-xs tracking-[0.08em] text-muted uppercase">
        <Numerals>{label}</Numerals>
      </span>
      <span
        className={cn(
          "num leading-tight",
          size === "lg" ? "text-3xl" : size === "md" ? "text-xl" : "text-base",
          toneText[tone],
        )}
      >
        {value}
      </span>
      {detail ? <span className="num text-xs text-muted">{detail}</span> : null}
    </div>
  );
}
