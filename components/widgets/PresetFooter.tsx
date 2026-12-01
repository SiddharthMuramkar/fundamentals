"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";

/**
 * The Preset row every Widget ends with: `Load Damodaran's Example`, `Reset`,
 * then any Widget-specific notes (Slide range, "Illustrative numbers").
 */
export function PresetFooter({
  onLoadExample,
  onReset,
  divider = true,
  children,
}: {
  onLoadExample: () => void;
  onReset: () => void;
  /** Rule above the row (off when it follows other controls, as in the quiz). */
  divider?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", divider ? "mt-5 border-t border-rule pt-4" : "mt-4")}>
      <Button size="sm" variant="ghost" onClick={onLoadExample}>
        {"Load Damodaran's Example"}
      </Button>
      <Button size="sm" variant="ghost" onClick={onReset}>
        Reset
      </Button>
      {children}
    </div>
  );
}
