"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  /** Content of the trigger button. */
  trigger: ReactNode;
  /** Accessible name for the trigger (if `trigger` is not text). */
  triggerLabel?: string;
  triggerClassName?: string;
  /** Accessible name for the popover surface. */
  label: string;
  children: ReactNode;
  /** "click" toggles on click; "preview" also opens on hover and focus (Citation previews). */
  openOn?: "click" | "preview";
  align?: "start" | "end";
  /**
   * "trigger" anchors under the trigger. "container" spans the nearest
   * positioned ancestor instead (inline pills in narrow, clipped panes).
   */
  anchor?: "trigger" | "container";
  className?: string;
};

/**
 * Non-modal popover anchored to its trigger. Escape or an outside click
 * closes it; Escape returns focus to the trigger.
 */
export function Popover({
  trigger,
  triggerLabel,
  triggerClassName,
  label,
  children,
  openOn = "click",
  align = "start",
  anchor = "trigger",
  className,
}: Props) {
  const [open, setOpenState] = useState(false);
  /** Preview mode: a click pins the popover open so leaving hover/focus doesn't close it. */
  const [pinned, setPinned] = useState(false);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) setPinned(false);
  };
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const preview = openOn === "preview";

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      className={cn("inline-flex", anchor === "trigger" && "relative")}
      onMouseEnter={preview ? () => setOpen(true) : undefined}
      onMouseLeave={preview ? () => !pinned && setOpen(false) : undefined}
      onBlur={
        preview
          ? (e) => {
              if (!pinned && !rootRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
            }
          : undefined
      }
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (!preview) return setOpen(!open);
          if (pinned) return setOpen(false);
          setOpenState(true);
          setPinned(true);
        }}
        onFocus={preview ? () => setOpen(true) : undefined}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <span
        id={id}
        role="dialog"
        aria-label={label}
        hidden={!open}
        className={cn(
          "absolute z-50 block rounded-xl border border-line bg-raised p-4 text-left text-sm text-ink-2 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.45)]",
          anchor === "container"
            ? "inset-x-3 mt-9 w-auto"
            : cn("top-full mt-2 w-[min(20rem,calc(100vw-2rem))]", align === "end" ? "right-0" : "left-0"),
          className,
        )}
      >
        {children}
      </span>
    </span>
  );
}
