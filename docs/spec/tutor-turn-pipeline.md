# Tutor Turn Pipeline

Decided in **Tutor turn pipeline** (wayfinder ticket #5). Builds on ADR 0001 (Widgets as custom components) and ADR 0002 (stateless context, tools for every tutor side effect). Takes the stage operations and the Widget Snapshot block from **Widget ↔ tutor interaction contract** as fixed inputs.

## Triggers

There are six things that start a tutor turn:

- learner free text
- each of the four Widget Actions: `submit_quiz`, `explain`, `choose`, `continue`
- `lesson_start`: the server fires this when a Lesson is opened and has no transcript yet. It opens the first Step. Resuming a Lesson fires nothing.

Only one turn runs at a time, and nothing is queued.

## Context assembly

Every turn is rebuilt from our DB. The Responses API is called with `store:false`, and `previous_response_id` is never used. Within one turn's tool loop, the reasoning items are passed back via `include:["reasoning.encrypted_content"]`.

The order below keeps a stable prefix so prompt caching can hit:

1. **system**: `prompts/tutor.system.md`. Persona, rules and citation format, plus the tool definitions. Static.
2. **developer (Lesson block)**: `prompts/lesson-block.ts`. It contains:
   - the Lesson Plan outline with the current Step marked
   - the current Step's `type`, `objective`, `seed` and `widget`
   - the **verbatim text of the Step's `slides`**
   - the learner's mastery so far
3. **history**: the current Lesson's transcript only, capped at about 30 messages or ~12k tokens, dropping the oldest first. Step changes appear as one-line markers (`— entered s07-ytm —`). Older learner turns keep only their snapshot `Now:` line.
4. **latest learner message**: the text or the action chip, then the full Widget Snapshot block, then the grading hint if the trigger is `submit_quiz`.

Each turn records `promptVersion` (a git SHA). Changing a prompt means opening a PR. There is no admin UI for it.

## Retrieval

- The current Step's Slides are always in the context, taken deterministically from the Lesson Plan.
- `search_slides {query}` (pgvector + Voyage hybrid) covers Detours and cross-references. The model calls it when it decides to.
- Defaults, as code constants (no env vars), to be tuned later from Tutor evals (`docs/spec/tutor-evals.md`, Detour recall@8):
  - `top_k = 8` chunks returned.
  - Hybrid fusion is Reciprocal Rank Fusion of the vector and full-text rankings, with `k = 60`.
  - Chunks from the current Session get their RRF score multiplied by 1.5 after fusion.

## Tools

| Tool | Purpose | On failure |
|---|---|---|
| `show_widget {widget, preset? \| props, inputs}` | `widget` is an enum of the catalog. `props`/`inputs` are loose objects that the server checks with that Widget's Zod schema, then turns into `createSurface`. A quiz's `key` is held by the server and stripped. | The model gets a precise validation error and may retry twice. After that, see **Widget failure**. |
| `patch_widget {inputs?, props?}` | `updateDataModel` / `updateComponents` | Error if the Stage is empty |
| `clear_stage` | `deleteSurface` | none |
| `grade_quiz {quizId, passed, perQuestion}` | The tutor's verdict, recorded as structured data. Mastery and the progress guard read it. | Error if the quiz is unknown or not submitted |
| `update_lesson_progress` | Moves forward one Step. The guard needs a passing `grade_quiz` on quiz Steps. | The guard's rejection is returned to the model as a tool error |
| `search_slides {query}` | Retrieval | none |

The tutor never writes A2UI. The only place repair happens is in tool arguments. A tool round is capped at 8 per turn.

## Step transitions

When `update_lesson_progress` succeeds, its tool result is the **next Step's Lesson block**, and the tutor opens the next Step **in the same turn**. The tutor message is split into parts at that call, and each part carries its own `stepId`. The `continue` action goes through the same path.

## Detours

Detours are implicit, and the tutor judges what counts as one. The tutor:

1. answers the question, grounded via `search_slides`
2. may use the Stage, for example with an unscored quiz
3. ends with a one-line bridge back to the Step, re-showing the Step's Widget if the Step has one

The Step never changes during a Detour, and Detours are not tagged.

## Citations

The tutor writes inline `[N.M]`. The server checks each ref against `SLIDES.md`, strips any unknown ref and logs it. The client renders a valid ref as a chip that opens the Slide text in a drawer over the Stage.

## Grading hint

On `submit_quiz`, the server's grading hint is appended to the learner message:

```
Grading hint (server, quiz q-7a, scored, first submit): q1 ✓ (mc b); q2 ✗ (got 0.06, key 0.0631±0.0003); q3 free-text — you grade
```

The tutor calls `grade_quiz`, writes the feedback, and calls `update_lesson_progress` only if the learner passed.

## Stream

`/api/chat` returns plain **SSE** carrying typed JSON events. The Vercel AI SDK protocol is not used.

| Event | Payload |
|---|---|
| `turn.start` | `{turnId}` |
| `status` | `{phase, detail?}` |
| `text.delta` | `{stepId, delta}` |
| `stage` | `{a2uiMessages[]}`, applied immediately once a tool call is validated |
| `progress` | `{fromStepId, toStepId}` |
| `turn.end` | `{usage, parts[{stepId, finalText}]}`. The final text has invalid citations stripped, and the client reconciles to it. |
| `error` | `{code, retryable}` |

**Status phases** come from events only, and reasoning summaries are not shown:

- "Thinking…", with a counter of elapsed seconds
- "Checking Slides 7.4–7.6"
- "Building the bond pricer"
- "Grading your answers"
- "Moving to: <Step title>"

## Limits and failure

- `maxDuration` is 300s, with at most 8 tool rounds per turn.
- **Stop button**: aborts the turn and keeps the partial text. No Stage operations are applied after the stop. The turn is marked `stopped`.
- **OpenAI failure**: if nothing has streamed yet, the server retries once transparently. Otherwise it sends `error {retryable:true}` and the turn is marked `failed`. The client shows "Tutor hit a problem — Retry", which re-runs the same learner turn. Stage operations that were already applied stay.

## Persistence

- **At turn start**: the learner message, with its text or action, snapshot, and `stepId`. The Turn row is created with status `running`, which the concurrency limit in `docs/spec/rate-limits.md` reads.
- **As each stage op is applied**: the validated tool call and the A2UI it produced, whatever status the Turn ends with. An op that was never applied (e.g. after Stop) is not stored.
- **At turn end**:
  - the tutor message parts, with their `stepId`
  - the other validated tool calls
  - quiz keys, grading hints and `grade_quiz` records
  - usage (input, cached, output and reasoning tokens), cost and latency
  - model, effort and `promptVersion`
  - status: `ok`, `failed` or `stopped` (replacing `running`)
- Reasoning summaries are not stored.

## Stage restore

Decided in **Stage restore on reload** (wayfinder ticket #22).

- **Live Widget**: on page load the server folds the Lesson's applied stage ops in order, starting after the last `clear_stage`. It puts the inputs from the latest persisted Widget Snapshot on top and sends the page one `createSurface` plus its data model. No Turn is fired (resume fires nothing).
- **Unsent inputs are lost**: changes the learner made after their last Turn were never persisted, so a reload drops them. The change log stays truthful.
- **Past Widgets**: each stage op in the chat renders as a chip. Clicking a past chip shows that Widget on the Stage as the tutor left it at the end of that Turn, under a "Viewing earlier Widget — Back to live" banner. The learner can change its inputs locally, but Widget Actions (including quiz Submit) are disabled and nothing goes into Snapshots. Retakes happen only when the tutor shows a new quiz.
- **Restored quiz**:
  - graded: locked, showing the learner's submitted answers, a ✓/✗ for each question from `grade_quiz`, and the overall pass or fail. The key is never revealed.
  - submitted but never graded (the Turn failed): answers are pre-filled and can be submitted again. It still counts as the first try.
  - not submitted: comes back blank.

## Widget failure

Decided in **Widget failure UX** (wayfinder ticket #23).

- **Retries are invisible**: while `show_widget` fails validation (up to 3 attempts), the learner sees only the status phase ("Building the bond pricer"). Nothing is applied or streamed until a call validates.
- **Server fallback**: after the third failure, if the call was for the current Step's planned `widget` and that Widget is not a quiz, the server shows it with its catalog `defaults`. The tool result tells the tutor ("server showed bond-pricer with defaults; patch_widget to adjust"). A failed Detour Widget, or a quiz Widget, gets no fallback.
- **Total failure**: the Stage stays exactly as it was (previous Widget or empty). There is no client-made placeholder. The system prompt requires the tutor to add one plain line in chat ("Couldn't load the interactive, let's work it in text") and carry on.
- **Client render failure** (a valid surface whose component throws, or one that A2UI rejects): an error boundary shows "This Widget couldn't load." on the Stage. The client POSTs a render-failure report, which is a log write and not a Turn. The next learner Turn's Snapshot block carries `Stage: <widget> failed to render`, and the tutor switches to text. No Turn fires automatically.
- **Interactive Step without its Widget**: progresses as normal. There is no guard, and the learner can Continue. Mastery is unaffected.
- **Quiz Step**:
  - If no quiz Widget ever validates, the Turn ends `failed` with "Tutor hit a problem — Retry". The guard is never relaxed.
  - If the quiz fails to render, the tutor shows one fresh quiz on the next learner Turn. If that also fails, the learner stays on the Step. A quiz that failed to render does not use up the first try.
- **Logging**: every invalid `show_widget` attempt (args, Zod error, attempt number), every server fallback, and every client render report are persisted on the Turn and linked to their stage op. Transcripts show an inline marker ("⚠ bond-pricer: 3 invalid attempts → server fallback"). Turn status stays `ok` / `failed` / `stopped`.
