import type { WidgetAction } from "./source";

/**
 * Learner-side chip text for a Widget Action (#3), e.g.
 * "▸ Explain this: price vs yield". `labels` maps explainable target ids.
 */
export function actionChipText(action: WidgetAction, labels: Partial<Record<string, string>> = {}): string {
  switch (action.type) {
    case "explain":
      return `▸ Explain this: ${labels[action.targetId] ?? action.targetId}`;
    case "continue":
      return "▸ Continue";
    case "choose":
      return `▸ Chose: ${labels[action.optionId] ?? action.optionId}`;
    case "submit_quiz":
      return "▸ Submit quiz";
  }
}
