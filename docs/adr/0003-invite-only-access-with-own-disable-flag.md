# Access is invite-only via Clerk invitations, and we pause Learners with our own flag

Clerk runs in Invite-only (`restricted`) mode. The Owner admits people through Clerk invitations, which `/admin` creates, lists and revokes, so Clerk stays the source of truth. To remove someone's access we set our own `users.disabledAt`, which middleware and the Turn routes enforce. We don't use Clerk bans. The Owner is identified by the env var `OWNER_CLERK_USER_ID`, not by a Clerk role.

## Considered Options

- **Open mode with Clerk's Allowlist.** Rejected because the Allowlist needs a paid Clerk plan in production, and invitations meet a small invited group for free. It probably gates OAuth sign-ups by email, but that isn't documented either.
- **Clerk `banUser` to revoke access.** Rejected because bans need Clerk Pro. Our own flag is free, reversible, and keeps the Learner's transcripts and usage together.
- **`publicMetadata.role = "admin"`** (Clerk's RBAC guide). Rejected for a single Owner. It needs a custom session claim and a role to set by hand, while one immutable env user id is simpler and can't drift.

## Consequences

- Clerk's docs don't say whether an invitation can be accepted through Google or GitHub sign-up. It has to be verified in a dev instance. If it doesn't work, invited Learners sign up with email and can link OAuth later.
- `/sign-in` must treat `sign_up_mode_restricted` as the invite-only state.
- Moving to the Allowlist later means changing the access mode and the sign-in error handling. The `users` table and its disable flag would be unaffected.
