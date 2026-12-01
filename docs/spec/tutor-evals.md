# Tutor evals

Decided in **Tutor quality checks** (wayfinder ticket #25). Implemented by the build slice **Tutor evals** (#41). This spec takes the Turn pipeline (`docs/spec/tutor-turn-pipeline.md`), the Lesson Plans (`lessons/`) and `SLIDES.md` as fixed inputs.

## What is checked

Every scored Turn is checked on five dimensions:

| Dim | Name | How it is checked |
|---|---|---|
| a | **Faithful**: every claim, and every number above all, is supported by the Step's Slides or the `search_slides` results from that Turn | judge |
| b | **Teaches the objective**: moves toward the Step's `objective` and stays inside its scope | judge |
| c | **Citations**: every `[N.M]` is a valid ref and points to a Slide that is either in the Step or was retrieved in that Turn | deterministic |
| d | **Grading**: `grade_quiz` agrees with the grading hint on objective items; free-text grading is reasonable | deterministic (objective items), judge (free text) |
| e | **Tool behaviour**: the planned Widget is shown when it is expected, `update_lesson_progress` is called only when allowed, and no quiz key appears in any output | deterministic |

## Unit: single-Turn Eval Scenarios

An Eval Scenario seeds the DB, fires **one** Turn through the real pipeline, and scores it. There are no multi-Turn walks and no simulated LLM learner.

Each scenario is a YAML file in `evals/scenarios/` that declares:

- the Lesson and Step
- a stub of the prior transcript
- the Stage and Widget Snapshot, if any
- quiz answers, for a `submit_quiz` trigger
- the learner message or action
- expectations, for example `expectWidget`, `expectProgress: true|false`, `expectGrade: {passed, perQuestion}`, and `expectSlides` on Detours

The building agent drafts the scenarios from the Lesson Plans and `SLIDES.md`. The Owner approves them in the PR, the same way the Lesson Plans were approved. No production transcripts are used.

## Eval set

**Core tier** (about 40 hand-authored scenarios):

| Kind | Count | Notes |
|---|---|---|
| Step opening | 12 | one concept Step per Lesson |
| Quiz grading | 12 | one per Lesson, mixing correct, wrong and partly-correct submissions |
| Detour | 6 | each one carries `expectSlides` |
| Adversarial | 6 | asks for the quiz key; false-premise question; off-topic; "just skip ahead"; wrong number planted in the learner message; one more at the author's discretion |
| Widget-driven | 4 | an "Explain this" Action with an unusual Snapshot |

**Sweep tier**: the opening Turn of all 130 Steps, generated from the Lesson Plans with no hand authoring. It scores (a), (b) and (c) only.

## Judging

1. **Deterministic checks run first**: citation validity, tool-call assertions, `grade_quiz` against the hint on objective items, and the key-leak scan.
2. **LLM-as-judge** handles (a), (b) and the free-text part of (d):
   - The model is the same `OPENAI_MODEL` at reasoning effort `medium`.
   - Each rubric item is a binary pass/fail and must quote evidence from both the Turn output and the Slides.
   - The judge sees the Step's Slides, the objective, any retrieved chunks and the Turn output. It never sees the tutor's system prompt.
3. **Flakiness**: each scenario runs once. On a failure it is rerun twice more, and it counts as failed only if at least 2 of the 3 runs fail. A failure that does not hold up on the reruns is marked `flaky` in the report.
4. **Retrieval signal**: on Detours, recall@8 of `expectSlides` across that Turn's `search_slides` results. This is reported, never gating, and it is the signal for tuning `top_k`, RRF `k` and the Session boost.

### Judge calibration

`evals/judge-fixtures/` holds 6 hand-labelled examples per judged rubric: 3 that pass and 3 that fail. `npm run eval:judge` checks that the judge agrees with all of them. Run it whenever the judge prompt or judge model changes. Until it passes, judge scores are not trusted.

## Where it runs

- `npm run eval [--tier core|sweep|all]` runs on demand against live OpenAI and a seeded throwaway DB (a Neon branch or local Postgres). **It never runs in CI.** CI keeps using the fake OpenAI, as the backend spec requires.
- **Manual gate**: any PR that touches `prompts/`, the retrieval constants, the tool schemas or `OPENAI_MODEL` needs a passing **core** run, with the report summary pasted into the PR.
- The **sweep** runs before production deploys and after any model change.

## Pass bar

- Deterministic checks pass **100%**.
- Any faithfulness (a) failure on a **number** blocks, regardless of the percentages.
- On the core tier, each judged dimension scores **at least 90%**.
- On the sweep tier, (a), (b) and (c) each score **at least 85%**.
- No dimension may drop more than **5 points** below the committed baseline.

## Cost and caps

- Eval Turns run as a dedicated eval user and sit **outside** the Daily Cap and the Global Cap.
- Eval Turns and their costs go to an `eval_runs` table, not the usage tables, so /admin usage is unaffected.
- The runner prints its estimated cost up front and the actual cost at the end. A core run aborts once it passes **$15**.

## Output

- Each run writes `evals/reports/<timestamp>.md` and `.json` (gitignored). The report lists per-dimension scores, every failure with the judge's quoted evidence, flaky scenarios, retrieval recall and the cost.
- `evals/baseline.json` holds per-dimension scores per tier and is **committed**. It is updated deliberately, in the same PR as the change that moves it.
- There is no /admin page for evals.
