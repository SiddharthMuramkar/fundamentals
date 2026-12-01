import { cn } from "@/lib/cn";

type Props = {
  /** Lead clause, rendered in muted ink. */
  lead: string;
  /** Punchline, rendered in primary ink on its own line. */
  punchline: string;
  as?: "h1" | "h2" | "h3";
  /** "hero" uses the h1 fluid size; "section" the h2 fluid size. */
  size?: "hero" | "section";
  id?: string;
  className?: string;
};

export function TwoToneHeading({ lead, punchline, as: Tag = "h2", size = "section", id, className }: Props) {
  return (
    <Tag
      id={id}
      className={cn(
        "display font-semibold text-balance",
        size === "hero" ? "text-hero" : "text-section",
        className,
      )}
    >
      <span className="block text-muted">{lead}</span> <span className="block text-ink">{punchline}</span>
    </Tag>
  );
}
