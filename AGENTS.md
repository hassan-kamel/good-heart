# soft-heart (Soft Heart, قلب سليم)

Repo memory for coding agents. The app is fully offline: no account, no server, no network
request that carries user data.

## Product rules (hard)

- No network request carrying user data, audio included. No analytics, crash reporting,
  telemetry, remote config, sign-in or account. `apps/mobile/test/no-network.test.ts` enforces it.
- Voice uses on-device recognition only. No fallback to the OS speech service.
- Display name: `Soft Heart` in English, `قلب سليم` in Arabic and under the app icon.
- Package scope `@good-heart/*`. Never change the bundle ID `app.goodheart.mobile`, the
  `goodheart.*` storage keys, `good-heart.db`, or the `qalb-saleem-backup` format and file names:
  installed apps and saved backups depend on them.
- Arabic UI uses Latin digits (0-9). Format numbers with `en-US` or plain strings, never `ar-EG`.
- License GPL-3.0.

## Git and PR hygiene (hard rules)

- **Author and committer must be Hassan** (`hassan-kamel <hassan.kamel@dsquares.com>`). If a hook
  or environment writes another author, amend with `--reset-author` (or explicit `GIT_AUTHOR_*` /
  `GIT_COMMITTER_*`) before push.
- **Never** put `Co-authored-by` anywhere: not in commit messages, PR titles or PR bodies. Verify
  `git log -1 --format=%B` has no `Co-authored-by` before push.
- **Never** add tool branding ("Made with ...") to PR descriptions or commit messages.

## Atomic conventional commits

- One logical change per commit. Do not mix unrelated refactors with feature work.
- Subject: Conventional Commits, enforced by commitlint + Husky `commit-msg`.
  - Form: `type(scope): summary` (header ≤ 72 characters).
  - Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`,
    `revert`.
  - Imperative mood, no trailing period, no START CASE / PascalCase / UPPER CASE subjects.
- Body (optional): wrap at 100 characters; explain _why_, not a file dump.
- Local hooks: `pre-commit` runs lint-staged + staged-tree guards + `npm run verify`;
  `commit-msg` runs commitlint.

## Package manager

Use **npm** (workspaces + `package-lock.json`). Do not introduce pnpm or yarn lockfiles.
