import type { ReactNode } from "react";
import type { LiveWidget, StageState, WidgetInputs } from "@/lib/stage/stage";
import type { WidgetAction } from "@/lib/tutor/source";

/** Widget I/O handed to whatever renders the live Widget (matches the #11 Widget shape). */
export type StageWidgetIO = {
  onInputsChange: (inputs: WidgetInputs) => void;
  onAction: (action: WidgetAction) => void;
  /** True while a tutor Turn streams: Widget Action buttons disable, inputs stay live. */
  actionsDisabled: boolean;
};

/** Renders a live Widget. The Widget registry (#11) plugs in here; this shell does not know Widgets. */
export type StageWidgetRenderer = (live: LiveWidget, io: StageWidgetIO) => ReactNode;

const fallbackRenderer: StageWidgetRenderer = (live) => (
  <p className="text-sm text-muted">
    Widget <span className="num text-ink-2">{live.widget}</span> is on the Stage.
  </p>
);

export function StagePane({
  stage,
  renderWidget = fallbackRenderer,
  io,
}: {
  stage: StageState;
  renderWidget?: StageWidgetRenderer;
  io: StageWidgetIO;
}) {
  if (!stage.live) {
    return (
      <div className="flex h-full min-h-48 items-center justify-center p-6">
        <p className="max-w-xs text-center text-sm text-muted">
          The Stage is empty. The tutor places a Widget here when a Step needs one.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 p-4 lg:p-6" data-stage-widget={stage.live.widget}>
      {renderWidget(stage.live, io)}
    </div>
  );
}
