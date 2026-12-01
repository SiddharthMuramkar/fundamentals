# Rate limits and cost budget

Decided in **Rate limits and cost budget** (wayfinder ticket #24). This spec takes two things as fixed inputs: the per-Turn usage that **Tutor turn pipeline** persists, and the per-Turn cost (integer micro-dollars, computed at write time) from **Admin**.

## Limits

| Limit | Scope | Default | Configured by |
|---|---|---|---|
| Concurrent Turns | per Learner | 1 in flight | code |
| Turns per rolling minute | per Learner | 10 | env `TURNS_PER_MINUTE` |
| **Daily Cap** ($) | per Learner | $3 | env `DEFAULT_DAILY_CAP_USD`, overridden per Learner by `users.dailyCapUsd` |
| **Global Cap** ($) | all Learners, per calendar month | $150 | env `GLOBAL_MONTHLY_CAP_USD` |

- There is no Turns-per-day cap. The dollar cap tracks real spend, which varies a lot per Turn at `xhigh`.
- **Day and month boundaries** are calendar periods in env `APP_TIMEZONE` (default `America/New_York`). The "today" columns in /admin use the same boundary.
- **The Owner is exempt** from every limit above. The Owner's Turns are still counted and shown, and they still add to the month-to-date total.
- Guests never run Turns, so none of these limits apply to them.

## Enforcement

- One check runs **before a Turn starts**, in the Turn route, after the `disabledAt` check. It runs in this order:
  1. concurrency: an existing Turn row for this Learner with status `running` that started less than 330s ago (`maxDuration` plus a margin) means reject. An older `running` row is stale (the function crashed) and is ignored.
  2. per minute: a count of this Learner's Turns started in the last 60s.
  3. Daily Cap: the sum of this Learner's Turn cost since local midnight.
  4. Global Cap: the sum of all Turn cost since the 1st of the month.
- Everything is computed with SQL over the Turns table. There is no Redis and no rollup table.
- `failed` and `stopped` Turns count, which is consistent with Admin. Turns with `null` cost (unknown model) count as 0 and raise the logged warning.
- **A running Turn is never cut off**, so one Turn can overshoot a cap. That is accepted.
- A rejected trigger creates no Turn row and doesn't persist the learner message.

## Errors

The route returns a typed error before any stream starts: `{code, resetsAt?}`, where `code` is one of the following.

| code | When | Learner sees |
|---|---|---|
| `turn_in_flight` | concurrency | inline "Wait for the current answer" |
| `rate_limited` | per minute | inline "One moment…", retry allowed after `resetsAt` |
| `daily_cap` | Daily Cap | banner: "You've reached today's tutor limit — resets at 12:00 AM ET." |
| `global_cap` | Global Cap | banner: "The tutor is paused for the month." |

## Learner experience

- **At a Daily Cap or Global Cap**:
  - The chat input is disabled, and so are all four Widget Actions (submit quiz, Explain this, choose an option, Continue).
  - The Widget on the Stage stays usable locally, because recompute runs client-side with the shared math.
  - The banner stays up until the reset.
- **Heads-up**: when today's spend reaches 80% of the Daily Cap, the chat shows a quiet notice ("You're close to today's tutor limit").
- The page computes the cap state on load, and each Turn's `turn.end` refreshes it. Each response carries `{spentTodayMicros, capMicros, resetsAt}`.

## Admin

- `users.dailyCapUsd` is nullable, and null means the default. The Owner edits it on `/admin/learners/[id]`.
- The `/admin` Learner table shows each Learner's spend today against their effective Daily Cap.
- The totals row shows month-to-date spend against the Global Cap.
- The Global Cap and per-minute limit can only be changed through env, not from /admin.

## Provisioning

- Set the env vars above on Vercel.
- Set an OpenAI project budget/alert as an external backstop, slightly above `GLOBAL_MONTHLY_CAP_USD`.
