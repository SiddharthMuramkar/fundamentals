import type { StageOp } from "@/lib/stage/stage";
import { triggerKey, type TutorRequest, type TutorSource, type TutorTurn } from "./source";
import { citationsIn } from "./turn-text";

/*
 * Scripted tutor (demo; no LLM). A deterministic script keyed by
 * (stepId, triggerKey) behind the TutorSource seam. Entries are functions so
 * replies can template the learner's inputs through the math module.
 */

export type ScriptEntry = (ctx: { request: TutorRequest }) => {
  /** Turn text; cite with `[Slide N.M]` markers. */
  text: string;
  stageOps?: StageOp[];
  /** Set only when the Turn changes Step. */
  stepId?: string;
};

/**
 * stepId -> triggerKey -> entry. `explain:*` answers any explain target the
 * Step doesn't script exactly.
 */
export type TutorScript = Record<string, Record<string, ScriptEntry>>;

const FALLBACK_TEXT = "That isn't in this scripted demo yet. In the full tutor, this question would get its own answer.";

export function resolveScriptedTurn(script: TutorScript, request: TutorRequest): TutorTurn {
  const key = triggerKey(request.trigger);
  const step = script[request.stepId] ?? {};
  const entry = step[key] ?? (key.startsWith("explain:") ? step["explain:*"] : undefined);
  if (!entry) return { text: FALLBACK_TEXT, citations: [], stageOps: [] };
  const { text, stageOps = [], stepId } = entry({ request });
  const turn: TutorTurn = { text, citations: citationsIn(text), stageOps };
  if (stepId !== undefined) turn.stepId = stepId;
  return turn;
}

export type ScriptedTutorOptions = {
  /** Delay between streamed chunks (ms). 0 in tests. */
  chunkMs?: number;
  /** Words per streamed chunk. */
  wordsPerChunk?: number;
};

function abortError() {
  return new DOMException("Turn aborted", "AbortError");
}

/** A TutorSource that resolves from `script` and "streams" the text word by word. */
export function createScriptedTutor(script: TutorScript, { chunkMs = 35, wordsPerChunk = 2 }: ScriptedTutorOptions = {}): TutorSource {
  return {
    async send(request, { signal, onText } = {}) {
      const turn = resolveScriptedTurn(script, request);
      // Words with trailing whitespace; a [Slide N.M] marker is one token so it never streams half-drawn.
      const words = turn.text.match(/\[Slide \d+\.\d+\]\S*\s*|\S+\s*|\s+/g) ?? [""];
      for (let i = wordsPerChunk; ; i += wordsPerChunk) {
        await new Promise<void>((resolve, reject) => {
          if (signal?.aborted) return reject(abortError());
          const id = setTimeout(resolve, chunkMs);
          signal?.addEventListener("abort", () => (clearTimeout(id), reject(abortError())), { once: true });
        });
        onText?.(words.slice(0, i).join(""));
        if (i >= words.length) break;
      }
      return turn;
    },
  };
}
