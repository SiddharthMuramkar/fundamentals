"use client";

import { useState } from "react";
import { Button, CitationPill, MetricReadout, Numerals } from "@/components/ui";
import { actionChipText } from "@/lib/tutor/chips";
import { cn } from "@/lib/cn";
import { usd } from "@/lib/format";
import {
  DAMODARAN_QUIZ_PRESET,
  gradeQuiz,
  QUIZ_PRESETS,
  QUIZ_TARGET_LABELS,
  type QuestionResult,
  type QuizInputs,
  type QuizProps,
  type QuizQuestion,
} from "@/lib/widget-math";
import { useDebouncedValue } from "../hooks";
import type { WidgetAction, WidgetComponentProps } from "../types";
import styles from "./Quiz.module.css";

export type { QuizProps };

const blankInputs = (questions: readonly QuizQuestion[]): QuizInputs => Object.fromEntries(questions.map((q) => [q.id, ""]));

const sameAnswers = (a: QuizInputs, b: QuizInputs) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => (a[k] ?? "") === (b[k] ?? ""));

/** Option id carried by `choose`: "<questionId>:<optionId>", unique across the quiz. */
export const quizOptionId = (questionId: string, optionId: string) => `${questionId}:${optionId}`;

/** Labels for learner chips: explain targets plus every `choose` option id. */
export function quizActionLabels(questions: readonly QuizQuestion[]): Record<string, string> {
  const labels: Record<string, string> = { ...QUIZ_TARGET_LABELS };
  for (const q of questions) {
    if (q.label) labels[`question:${q.id}`] = q.label;
    labels[`question:${q.id}`] ??= `question ${q.id}`;
    if (q.kind === "mc") for (const o of q.options) labels[quizOptionId(q.id, o.id)] = o.label;
  }
  return labels;
}

/** Numbers in feedback: money for currency questions, plain otherwise. */
function fmt(q: QuizQuestion, n: number): string {
  if (q.kind === "numeric" && q.unit === "currency") return usd(n);
  if (q.kind === "numeric" && q.unit === "rate") return `${(n * 100).toFixed(2)}%`;
  return String(n);
}

function feedbackText(q: QuizQuestion, r: QuestionResult): string {
  if (r.kind === "free") return "Submitted. The tutor grades free-text answers.";
  if (r.status === "correct") return r.kind === "numeric" ? `Correct: key ${fmt(q, r.value)} ± ${fmt(q, r.tol)}.` : "Correct.";
  if (r.kind === "mc") {
    const key = q.kind === "mc" ? q.options.find((o) => o.id === r.key)?.label : r.key;
    return r.answer === "" ? `Not quite: no option chosen. Key: ${key}.` : `Not quite. Key: ${key}.`;
  }
  const got = r.got === null ? "no number" : fmt(q, r.got);
  return `Not quite: you said ${got}; key ${fmt(q, r.value)} ± ${fmt(q, r.tol)}.`;
}

/**
 * `quiz` Widget. Grading runs through the shared math module (`gradeQuiz`) the
 * moment the learner submits, so feedback is instant. The only local state is
 * presentational: which answers were last submitted (a grade shows while the
 * answers still match them) and which worked answers are open.
 */
export function Quiz({ props, inputs, onInputsChange, onAction, actionsDisabled = false }: WidgetComponentProps<QuizProps, QuizInputs>) {
  const { questions } = props;
  const [submitted, setSubmitted] = useState<QuizInputs | null>(null);
  const [explained, setExplained] = useState<ReadonlySet<string>>(new Set());
  /** Playground only (no `onAction`): echo the Widget Action a Stage would send. */
  const [lastAction, setLastAction] = useState<string | null>(null);

  const graded = submitted !== null && sameAnswers(submitted, inputs);
  const grade = graded ? gradeQuiz(questions, inputs) : null;
  const labels = quizActionLabels(questions);

  const send = (action: WidgetAction) => {
    if (onAction) onAction(action);
    else setLastAction(actionChipText(action, labels));
  };
  const setAnswer = (id: string, value: string) => onInputsChange({ ...inputs, [id]: value });
  const load = (next: QuizInputs) => {
    setExplained(new Set());
    onInputsChange({ ...next });
  };

  const submit = () => {
    setSubmitted({ ...inputs });
    setExplained(new Set());
    const answers: Record<string, string | number> = {};
    for (const q of questions) {
      const raw = inputs[q.id] ?? "";
      const n = Number(raw.replace(/[$,\s]/g, ""));
      answers[q.id] = q.kind === "numeric" && raw.trim() !== "" && Number.isFinite(n) ? n : raw;
    }
    send({ type: "submit_quiz", answers });
  };

  const explain = (id: string) => {
    setExplained((s) => new Set(s).add(id));
    send({ type: "explain", targetId: `question:${id}` });
  };

  const announcement = useDebouncedValue(grade ? `${grade.correct} of ${grade.graded} correct.` : "");

  return (
    <div data-widget="quiz" className={cn(styles.root, "relative rounded-2xl border border-rule bg-frame p-[clamp(1rem,3cqi,1.5rem)]")}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <span className="num text-xs tracking-[0.14em] text-muted uppercase">{props.scored ? "Scored check" : "Practice check"}</span>
        {grade ? (
          <div data-testid="readout-score">
            <MetricReadout
              label="Score"
              size="sm"
              value={`${grade.correct} of ${grade.graded} correct`}
              tone={grade.allCorrect ? "green" : "amber"}
            />
          </div>
        ) : null}
      </div>

      <ol className="flex flex-col gap-6">
        {questions.map((q, i) => {
          const promptId = `quiz-${q.id}-prompt`;
          const result = grade?.results[i];
          const value = inputs[q.id] ?? "";
          return (
            <li key={q.id} data-explain-target={`question:${q.id}`} className="flex min-w-0 flex-col gap-3">
              <p id={promptId} className="text-ink">
                <span className="num mr-2 text-xs text-muted">Q{i + 1}</span>
                <Numerals>{q.prompt}</Numerals>
              </p>

              {q.kind === "mc" ? (
                <div role="radiogroup" aria-labelledby={promptId} className="flex flex-col gap-1.5">
                  {q.options.map((o) => (
                    <label key={o.id} className={cn(styles.option, value === o.id && styles.selected)}>
                      <input
                        type="radio"
                        name={`quiz-${q.id}`}
                        value={o.id}
                        checked={value === o.id}
                        onChange={() => {
                          setAnswer(q.id, o.id);
                          if (!actionsDisabled) send({ type: "choose", optionId: quizOptionId(q.id, o.id) });
                        }}
                        className="accent-[var(--blue)]"
                      />
                      <span className="num min-w-0 text-sm">{o.label}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className={styles.answerRow}>
                  {q.kind === "numeric" && q.unit === "currency" ? <span className="num text-muted" aria-hidden="true">$</span> : null}
                  <input
                    type="text"
                    inputMode={q.kind === "numeric" ? "decimal" : "text"}
                    autoComplete="off"
                    aria-labelledby={promptId}
                    placeholder={q.kind === "numeric" ? "Your answer" : "Your answer, in a sentence"}
                    value={value}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    className={cn(styles.textInput, "num")}
                  />
                </div>
              )}

              {result ? (
                <p
                  data-testid={`feedback-${q.id}`}
                  className={cn("text-sm", result.status === "correct" ? "text-green" : result.status === "incorrect" ? "text-red" : "text-ink-2")}
                >
                  <span aria-hidden="true">{result.status === "correct" ? "✓ " : result.status === "incorrect" ? "✗ " : "• "}</span>
                  <Numerals>{feedbackText(q, result)}</Numerals>
                </p>
              ) : null}

              {explained.has(q.id) && q.explanation ? (
                <p data-testid={`explanation-${q.id}`} className="rounded-lg border border-rule bg-wash px-3 py-2 text-sm text-ink-2">
                  {q.explanation}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!graded || actionsDisabled}
                  aria-label={`Explain this: ${labels[`question:${q.id}`]}`}
                  onClick={() => explain(q.id)}
                >
                  Explain this
                </Button>
                {q.slide ? <CitationPill slide={q.slide} anchor="container" /> : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div role="group" aria-label="Widget Actions" className="mt-6 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
        <Button size="sm" disabled={actionsDisabled} onClick={submit}>
          Submit quiz
        </Button>
        <Button size="sm" variant="ghost" disabled={!graded || actionsDisabled} onClick={() => send({ type: "continue" })}>
          Continue →
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => load(QUIZ_PRESETS[DAMODARAN_QUIZ_PRESET].inputs)}>
          {"Load Damodaran's Example"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => load(blankInputs(questions))}>
          Reset
        </Button>
      </div>

      {!onAction && lastAction ? (
        <p data-testid="last-action" className="num mt-4 text-xs text-muted">
          Widget Action: <span className="text-ink-2">{lastAction}</span> (on a Lesson screen this starts a tutor Turn)
        </p>
      ) : null}

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
