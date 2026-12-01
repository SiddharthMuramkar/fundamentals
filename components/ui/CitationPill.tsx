"use client";

import { createContext, useContext, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Slide, SlideIndex } from "@/lib/slides/parse";
import { Popover } from "./Popover";

/*
 * Citations render from the Slide index (lib/slides). A Server Component loads
 * a subset with `pickSlides` and wraps client UI in <SlideIndexProvider>;
 * every <CitationPill slide="7.5" /> below it looks its Slide up there.
 */

const SlideIndexContext = createContext<SlideIndex>({});

export function SlideIndexProvider({ slides, children }: { slides: SlideIndex; children: ReactNode }) {
  return <SlideIndexContext.Provider value={slides}>{children}</SlideIndexContext.Provider>;
}

export function useSlide(ref: string): Slide | undefined {
  return useContext(SlideIndexContext)[ref];
}

const pillClasses =
  "num hit-44 inline-flex min-h-7 items-center rounded-full border border-[color-mix(in_oklab,var(--blue)_45%,transparent)] px-2 align-baseline text-xs leading-5 text-blue " +
  "transition-colors duration-150 ease-out-expo hover:bg-[color-mix(in_oklab,var(--blue)_14%,transparent)]";

type Props = {
  /** Slide ref "N.M". */
  slide: string;
  /**
   * Opens the Slide somewhere else (e.g. the Lesson screen's Citation drawer)
   * instead of the built-in preview popover.
   */
  onOpenSlide?: (slide: Slide) => void;
  /** Popover anchoring; "container" for inline pills in narrow panes. */
  anchor?: "trigger" | "container";
  className?: string;
};

/** A `Slide N.M` pill that previews the verbatim Slide text on hover, focus or click. */
export function CitationPill({ slide: ref, onOpenSlide, anchor = "trigger", className }: Props) {
  const slide = useSlide(ref);
  const label = `Slide ${ref}`;
  if (!slide) return <span className={cn("num text-xs text-muted", className)}>{label}</span>;
  if (onOpenSlide) {
    return (
      <button type="button" className={cn(pillClasses, className)} onClick={() => onOpenSlide(slide)}>
        {label}
      </button>
    );
  }
  return (
    <Popover
      openOn="preview"
      anchor={anchor}
      trigger={label}
      triggerClassName={cn(pillClasses, className)}
      label={`${label}: ${slide.title}`}
    >
      <SlideCard slide={slide} />
    </Popover>
  );
}

/** Slide ref + title + verbatim excerpt. Popovers and drawers both use it. */
export function SlideCard({ slide }: { slide: Slide }) {
  return (
    <span className="flex flex-col gap-2">
      <span className="flex items-baseline gap-2">
        <span className="num text-xs text-blue">Slide {slide.ref}</span>
        <span className="font-medium text-ink">{slide.title}</span>
      </span>
      <SlideExcerpt markdown={slide.excerpt} />
    </span>
  );
}

/** Bold (`**x**`) inline; everything else stays verbatim. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={i} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * Tiny renderer for Slide excerpts: bullets (nested by indent), paragraphs,
 * tables and code fences render as plain verbatim text blocks. Spans only, so
 * it is valid inside a button-adjacent popover span.
 */
export function SlideExcerpt({ markdown }: { markdown: string }) {
  const blocks: ReactNode[] = [];
  let fence: string[] | null = null;
  markdown.split("\n").forEach((line, i) => {
    if (line.trim().startsWith("```")) {
      if (fence) {
        blocks.push(
          <span key={i} className="num block overflow-x-auto text-xs whitespace-pre">
            {fence.join("\n")}
          </span>,
        );
        fence = null;
      } else fence = [];
      return;
    }
    if (fence) return void fence.push(line);
    if (!line.trim()) return;
    const bullet = /^(\s*)[-*] (.*)$/.exec(line);
    if (bullet) {
      const depth = Math.floor(bullet[1].length / 2);
      blocks.push(
        <span key={i} className="flex gap-2" style={{ paddingLeft: `${depth}rem` }}>
          <span aria-hidden="true" className="text-faint">
            •
          </span>
          <span>
            <Inline text={bullet[2]} />
          </span>
        </span>,
      );
      return;
    }
    blocks.push(
      <span key={i} className={cn("block", line.trim().startsWith("|") && "num overflow-x-auto text-xs whitespace-pre")}>
        <Inline text={line.trim()} />
      </span>,
    );
  });
  return <span className="flex max-h-72 flex-col gap-1.5 overflow-y-auto leading-relaxed">{blocks}</span>;
}
