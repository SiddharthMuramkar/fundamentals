"use client";

import { useState } from "react";
import { SegmentedControl, Tabs, TwoToneHeading } from "@/components/ui";
import { cn } from "@/lib/cn";
import { PLAYGROUND_WIDGETS, WIDGETS, type WidgetId } from "@/components/widgets/registry";
import type { WidgetDefinition } from "@/components/widgets/types";

type Width = "stage" | "compact";

/** Container widths: roughly a Lesson-screen Stage vs a compact split pane. */
const widthClass: Record<Width, string> = {
  stage: "max-w-[56rem]",
  compact: "max-w-[460px]",
};

/**
 * `#widgets` landing section. A Widget Playground, not a Stage: the visitor
 * picks Widgets from the tab rail; there is no tutor. Inputs live here, one
 * slot per Widget, so switching tabs keeps each Widget's values.
 */
export function WidgetPlayground() {
  const [active, setActive] = useState<WidgetId>(PLAYGROUND_WIDGETS[0]);
  const [width, setWidth] = useState<Width>("stage");
  const [inputs, setInputs] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(PLAYGROUND_WIDGETS.map((id) => [id, WIDGETS[id].defaultInputs])),
  );

  const items = PLAYGROUND_WIDGETS.map((id) => {
    const def = WIDGETS[id] as WidgetDefinition<unknown, unknown>;
    const Widget = def.component;
    return {
      value: id,
      label: def.title,
      panel: (
        <div className={cn("mx-auto w-full transition-[max-width] duration-[260ms] ease-out-expo", widthClass[width])}>
          <Widget
            props={def.defaultProps}
            inputs={inputs[id]}
            onInputsChange={(next) => setInputs((all) => ({ ...all, [id]: next }))}
          />
        </div>
      ),
    };
  });

  return (
    <div className="container-page section-y">
      <TwoToneHeading lead="Not slides." punchline="Live financial instruments." id="widgets-heading" />
      <p className="mt-6 max-w-[36rem] text-ink-2">
        Every Widget runs the course&rsquo;s exact math. Move an input and every number recomputes; load
        Damodaran&rsquo;s own example to see the Slide&rsquo;s figures appear.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <span className="num text-xs tracking-[0.14em] text-muted uppercase">Widget Playground</span>
        <SegmentedControl
          label="Playground width"
          size="sm"
          value={width}
          onChange={setWidth}
          options={[
            { value: "stage", label: "Stage View" },
            { value: "compact", label: "Compact Split" },
          ]}
        />
      </div>
      <Tabs label="Widgets" items={items} value={active} onChange={setActive} className="mt-4" panelClassName="pt-6 focus-visible:outline-offset-4" />
    </div>
  );
}
