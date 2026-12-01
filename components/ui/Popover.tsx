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
  className,
}: Props) {
  const [open, setOpen] = useState(false);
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
      className="relative inline-flex"
      onMouseEnter={preview ? () => setOpen(true) : undefined}
      onMouseLeave={preview ? () => setOpen(false) : undefined}
      onBlur={
        preview
          ? (e) => {
              if (!rootRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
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
        onClick={() => setOpen((o) => (preview ? true : !o))}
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
          "absolute top-full z-50 mt-2 block w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-line bg-raised p-4 text-left text-sm text-ink-2 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.45)]",
          align === "end" ? "right-0" : "left-0",
          className,
        )}
      >
        {children}
      </span>
    </span>
  );
}
