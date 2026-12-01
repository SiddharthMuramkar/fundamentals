"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import styles from "./Dialog.module.css";

/** pane = bottom sheet below 1024px, a drawer over the left (Tutor) pane above, as wide as `--tutor-share`. */
type Variant = "dialog" | "drawer" | "sheet" | "pane";

const FOCUSABLE =
  'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Visible title; also the dialog's accessible name. */
  title: ReactNode;
  children: ReactNode;
  /** dialog = centred; drawer = slides in from the right; sheet = bottom sheet. */
  variant?: Variant;
  className?: string;
};

/**
 * Native modal <dialog>: the rest of the page is inert while open (focus
 * trap), Escape and backdrop click close it, and focus returns to
 * whatever was focused before it opened.
 */
export function Dialog({ open, onClose, title, children, variant = "dialog", className }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      returnTo.current = document.activeElement as HTMLElement | null;
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    function onNativeClose() {
      returnTo.current?.focus();
      returnTo.current = null;
      onClose();
    }
    el.addEventListener("close", onNativeClose);
    return () => el.removeEventListener("close", onNativeClose);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cn(styles.dialog, styles[variant === "dialog" ? "centered" : variant],"bg-raised text-ink border border-line", className)}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      onKeyDown={(e) => {
        // showModal() makes the page inert but Tab can still leave for the
        // browser chrome; wrap focus at the ends so it never escapes.
        if (e.key !== "Tab") return;
        const focusables = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE),
        ).filter((el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }}
    >
      <div className="flex max-h-[inherit] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
          <h2 id={titleId} className="display text-lg font-semibold tracking-[-0.02em]">{title}</h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="-m-2 grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors duration-150 hover:bg-wash hover:text-ink"
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </dialog>
  );
}
