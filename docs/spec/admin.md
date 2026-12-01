# Admin

Decided in **Admin identity and usage data** (wayfinder ticket #6). Builds on ADR 0003 (invite-only access with our own disable flag). Takes the per-Turn usage that **Tutor turn pipeline** persists as a fixed input. Per-user caps and their overrides are specified in `docs/spec/rate-limits.md` (**Rate limits and cost budget**, #24). That spec also adds the `users.dailyCapUsd` override, the Daily Cap column and the month-to-date totals to the pages below.

## Owner identity

- The Owner is identified by the env var `OWNER_CLERK_USER_ID`. The Owner signs up first, then copies their Clerk user id into Vercel.
- One helper, `isOwner(userId)`, is checked in middleware **and** in every admin server action and route handler.
- Anyone else opening `/admin/*` gets `notFound()`, whether or not they are signed in. There is no 403 and no redirect to sign-in.
- The Owner is also a Learner, and their Turns count like anyone else's.

## Learner records

- There is a `users` row keyed by the Clerk user id. It is upserted lazily on the first authenticated request, storing a snapshot of the email and name.
- There is no Clerk webhook.
- Progress, Turns and usage all reference `users`.
- `users.disabledAt` (nullable) is set when the Owner pauses a Learner.
  - Middleware and the Turn routes check it.
  - A disabled Learner sees "Your access is paused."
  - Pausing is reversible, and their data stays.

## Access: invitations

- Clerk runs in **Invite-only** (`restricted`) mode, and Clerk is the source of truth. There is no local invitations table.
- **Invite**: the Owner enters an email only and the server calls `createInvitation`.
  - `redirectUrl` is set to `<prod>/sign-in?mode=create` and `ignoreExisting` to `true`.
  - Clerk's default template and 30-day expiry are kept, and no metadata is set.
  - Re-inviting someone whose invite expired is the same action.
- **List**: `getInvitationList`, shown with its status (pending / accepted / revoked / expired).
- **Revoke**: `revokeInvitation(id)`. **Resend**: revoke, then invite again.
- **Accepting an invite**: `/sign-in` reads `__clerk_ticket` and completes sign-up with the ticket strategy.
  - Existing accounts can sign in with Google or GitHub.
  - Whether an invite can be *accepted* through OAuth sign-up is undocumented, so a build-time check in a dev instance settles it.
  - If it can't, invited Learners create their account with email (password or magic link) and can link OAuth later.
- **Error mapping**: `/sign-in` maps both `sign_up_mode_restricted` and `not_allowed_access` to the invite-only state.
- **Disable / Enable**: the Owner toggles `users.disabledAt`. Disabling also revokes any pending invitation for that email. Clerk users are never banned or deleted.
- Clerk rate-limits invitations to 100 per hour per instance, which is irrelevant at this scale.

## Usage and cost

- The source is the per-Turn record from the Tutor turn pipeline: input, cached, output and reasoning tokens, model, status and latency.
- **Cost** is computed when the Turn is written and stored as integer micro-dollars on the Turn. Later price changes never rewrite history.
  - The price table lives in code (for example `lib/pricing.ts`), keyed by model, in `$/1M` for input, cached input and output. Reasoning tokens are billed as output.
  - The table is changed by PR.
  - For an unknown model, the tokens are stored, cost is `null`, and a warning is logged.
- **What counts**: OpenAI tutor Turns only, including `failed` and `stopped` Turns, which still bill and are flagged as such.
  - Voyage embedding costs (both ingestion and `search_slides` queries) are excluded.
  - Guests run the scripted preview and bill nothing.
- **Aggregation**: SQL over Turns at query time, with no rollup table. Each user gets Turns, tokens by kind and cost for today, the last 7 days and all time, plus a totals row.

## Pages

All pages are server-rendered with no client polling.

- **`/admin`**: a Learner table.
  - Columns: name, email, status (active / disabled), current Lesson·Step, mastery (share of quizzes passed on the first try), Turns and cost for today / 7d / all time, and last active.
  - A totals row sits on top.
- **`/admin/learners/[id]`**:
  - A per-Lesson progress grid plus mastery.
  - Read-only transcripts for each Lesson.
  - The Disable/Enable control.
- **Transcripts** show:
  - learner messages and Widget Actions
  - Step markers and tutor messages
  - validated tool calls and quiz grades
  - Widget failure markers
  - each Turn's status, usage, cost and `promptVersion`

  There is no edit or delete.
- **`/admin/widget-failures`**: the last 30 days of invalid `show_widget` attempts, server fallbacks and client render failures, with Widget, Learner, a Turn link and the error. It lets schema bugs be noticed without reading transcripts (decided in **Widget failure UX**, #23).
- **`/admin/invitations`**: the invite form and the invitation list with Revoke and Resend.
