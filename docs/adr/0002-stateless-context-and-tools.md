# Each tutor turn is rebuilt from our DB, and every tutor side effect is a tool call

Each turn sends the Responses API a context we build ourselves from Postgres, with `store:false` and no `previous_response_id`. It consists of the system prompt, the Lesson block with the verbatim Step Slides, a trimmed transcript of the current Lesson, and the latest learner message with its Widget Snapshot. Everything the tutor does beyond writing chat text is a function tool that the server validates with Zod. That covers changing the Stage, grading, moving to the next Step and retrieval. A failed validation goes back to the model to repair.

## Considered Options

- **Chain turns with `previous_response_id`.** Rejected for these reasons:
  - The Lesson block and the snapshot change every turn and have to be placed exactly.
  - The admin transcripts must show what the model actually saw.
  - Our DB has to stay the single source of truth.
- **One structured-output envelope per turn** (text plus stage operations as JSON). Rejected for these reasons:
  - A strict schema covering 28 Widget prop unions is too large.
  - It blocks streaming the text naturally.
  - It can't express the mid-turn sequence: progress, then the next Step's block, then going on talking.
