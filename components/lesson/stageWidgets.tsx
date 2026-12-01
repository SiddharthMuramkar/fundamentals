"use client";

import type { ComponentType } from "react";
import { isWidgetId, WIDGETS, type WidgetId } from "@/components/widgets/registry";
import type { WidgetComponentProps, WidgetDefinition } from "@/components/widgets/types";
import type { LiveWidget } from "@/lib/stage/stage";
import type { SnapshotFormat } from "@/lib/tutor/snapshot";
import type { StageWidgetRenderer } from "./StagePane";

/** Renders the live Widget from the one Widget registry: defaults, then the tutor's props and inputs. */
export const renderRegistryWidget: StageWidgetRenderer = (live, io) => {
  // The tutor pipeline sends JSON: an id outside the registry still gets a line, not a crash.
  if (!isWidgetId(live.widget)) {
    return <p className="text-sm text-muted">Widget {live.widget} is on the Stage.</p>;
  }
  const def = WIDGETS[live.widget];
  const Component = def.component as ComponentType<WidgetComponentProps<unknown, unknown>>;
  return (
    <Component
      // A quiz swapped for another remounts, clearing its grade.
      key={`${live.widget}:${(live.props as { quizId?: string }).quizId ?? ""}`}
      props={{ ...(def.defaultProps as object), ...live.props }}
      inputs={{ ...(def.defaultInputs as object), ...live.inputs }}
      onInputsChange={(next) => io.onInputsChange(next as Record<string, unknown>)}
      onAction={io.onAction}
      actionsDisabled={io.actionsDisabled}
    />
  );
};

const definition = (id: string) => (isWidgetId(id) ? (WIDGETS[id] as WidgetDefinition<unknown, unknown>) : null);

/** Labels for learner-side Widget Action chips ("▸ Explain this: price vs yield"), from the registry. */
export function actionLabelsFor(live: LiveWidget | null): Partial<Record<string, string>> {
  const def = live ? definition(live.widget) : null;
  if (!live || !def?.actionLabels) return {};
  return def.actionLabels({ ...(def.defaultProps as object), ...live.props });
}

/** How the Widget Snapshot readout names and formats a Widget's inputs, from the registry. */
export function snapshotFormatFor(widget: WidgetId): SnapshotFormat {
  return definition(widget)?.snapshotFormat ?? { schema: {} };
}
