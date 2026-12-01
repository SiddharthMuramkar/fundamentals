"use client";

import type { ComponentType } from "react";
import { quizActionLabels } from "@/components/widgets/quiz/Quiz";
import { WIDGETS, type WidgetId } from "@/components/widgets/registry";
import type { WidgetComponentProps } from "@/components/widgets/types";
import type { LiveWidget } from "@/lib/stage/stage";
import type { SnapshotFormat } from "@/lib/tutor/snapshot";
import {
  BOND_PRICER_INPUT_LABELS,
  BOND_PRICER_TARGET_LABELS,
  bondPricerSchema,
  QUIZ_INPUT_LABELS,
  type QuizProps,
} from "@/lib/widget-math";
import type { StageWidgetRenderer } from "./StagePane";

const isWidgetId = (id: string): id is WidgetId => id in WIDGETS;

/** Renders the live Widget from the one Widget registry: defaults, then the tutor's props and inputs. */
export const renderRegistryWidget: StageWidgetRenderer = (live, io) => {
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

/** Labels for learner-side Widget Action chips ("▸ Explain this: price vs yield"). */
export function actionLabelsFor(live: LiveWidget | null): Partial<Record<string, string>> {
  if (live?.widget === "bond-pricer") return BOND_PRICER_TARGET_LABELS;
  if (live?.widget === "quiz") return quizActionLabels((live.props as Partial<QuizProps>).questions ?? []);
  return {};
}

/** How the Widget Snapshot readout names and formats a Widget's inputs. */
export function snapshotFormatFor(widget: string): SnapshotFormat {
  if (widget === "bond-pricer") return { schema: bondPricerSchema, labels: BOND_PRICER_INPUT_LABELS };
  if (widget === "quiz") return { schema: {}, labels: QUIZ_INPUT_LABELS };
  return { schema: {} };
}
