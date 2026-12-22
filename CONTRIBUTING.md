# Contributing

Thank you for helping with Soft Heart (قلب سليم). The app's promise is simple: it works fully offline, there is
no account, and a person's data never leaves their phone. Every change keeps that promise.

## Ground rules

- **No network.** No request that carries user data, audio included. No analytics, crash
  reporting, telemetry, remote config, sign-in or account. `apps/mobile/test/no-network.test.ts`
  fails on `fetch(`, `XMLHttpRequest`, `WebSocket`, sign-in libraries and any `http(s)://` URL in
  app code outside `apps/mobile/test/network-allowlist.json`. A link the app shows but never
  fetches (a sound credit, say) goes in that allowlist with a reason.
- **Voice stays on the device.** Recognition runs only when the phone supports it offline; there
  is no fallback to an online speech service.
- **Latin digits** (0-9) in the Arabic UI. Format numbers with `en-US` or plain strings, never
  `ar-EG`.
- **npm only.** Do not add pnpm or yarn lockfiles.

## Checks

```bash
npm ci --include=dev
npm run verify
```

`verify` runs formatting, lint, type checks, every test and `expo install --check`. The pre-commit
hook runs the same command, and CI runs it on every pull request.

## Commits

- Conventional Commits: `type(scope): summary`, header at most 72 characters, imperative mood, no
  trailing period. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`,
  `ci`, `chore`, `revert`. commitlint checks this on commit and in CI.
- One logical change per commit.
- Bodies wrap at 100 characters and explain why.
- No `Co-authored-by` lines and no tool branding in commits or pull requests.

## Data changes

The database schema lives in `apps/mobile/lib/local/db/`. A schema change adds a migration that
raises `SCHEMA_VERSION`, keeps old backups importable, and comes with tests that run on
`node:sqlite`, so the same SQL is checked without a phone.
