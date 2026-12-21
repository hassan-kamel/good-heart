# First week and backups that outlive the app

Status: approved in conversation 2026-12-21 (Hassan). Builder calls are marked _(call)_.

## Why

قلب سليم is offline forever: no account, no server, all data in SQLite on the phone. Two things
decide whether a new person keeps using it:

1. **The first day has to reward them.** Log the five prayers and watch a streak start and grow.
2. **Their history must never vanish.** Every activity, every day's final score, all streaks and
   all badges stay. An update never clears them. A copy can live in a folder on the phone that
   survives updates _and_ uninstalling, until the person deletes that folder by hand.

Today both fail. The flame card at the top of Today shows the perfect-day streak, which needs every
prayer in congregation (default `jamaahExpected`), the after-prayer remembrance, Quran and the
other acts. Someone who prays all five alone sees **0**. And the only copy of the data lives in
the app's own storage, which uninstalling deletes.

## Goals

- **G1. Five-prayers streak is the hero.** A day counts when all five fard are logged as prayed.
  Alone counts, late counts. Nothing else is required.
- **G2. First launch lands on Today.** No voice-or-hand choice before the first log.
- **G3. The moment.** Logging the fifth prayer of the day shows the streak go up (0 → 1 on day 1)
  with a short celebration. Day 2 onward says "keep it going: day N".
- **G4. Updates keep every row.** Proven by a test, not by assumption.
- **G5. Automatic backup folder (Android).** The person picks a folder once. The app keeps it
  current. The folder survives updates and uninstall. After a reinstall the app offers to restore
  from it.
- **G6. Manual save everywhere.** A "Save backup" action writes a file wherever the person picks.
  It is the only option on iOS.

## Non-goals

- No change to XP, the badge catalog or the perfect-day rules. The only rule change is that a late
  (`qada`) prayer counts toward the five prayers. The perfect-day streak stays, lower on Today.
- No cloud, no account, no sync between devices.
- No new backup format. The existing `qalb-saleem-backup` JSON (`lib/local/backup.ts`) already
  holds every table: days, day items, XP ledger, badges, quests, exemptions, profile, journey.
  Streaks are recomputed from days, so they come back exactly.
- Desktop (a future Rust app) is out of scope; the backup file is the format it would read.

## Anti-goals (a failure even if it works)

- Any network request carrying user data, including OS cloud backup of the database.
- An update or a restore that silently loses rows.
- A backup the app writes but cannot read back.
- Nagging: the backup prompt appears at most once on its own; after that it lives in Profile.

## Design

### 1. Five-prayers hero streak (G1–G3)

- The flame card on Today shows `streaks.fivePrayers` (already computed in
  `lib/local/streaks.ts`, counted by `isFive`). Today counts as soon as all five are prayed, so day
  1 shows **1** the moment the fifth prayer is logged.
- Label: "الصلوات الخمس" / "The five prayers". The week strip under it shows the five-prayers week.
- Under the flame: before the fifth prayer, "N of 5 prayed today"; after, "kept today · day N"; on
  day 2 or later before finishing, "keep it going: day N".
- The perfect-day streak moves into a tile in the stat row where the five-prayers tile is today.
- Logging the fifth prayer triggers the existing celebration pattern (count-up plus a short
  ceremony, as badges use) once per day. _(call: reuse the badge ceremony component, smaller)_
- Prayed means status `jamaah`, `alone` or `qada` (prayed late, after its time). Today `isFive` in
  `packages/core/src/scoring/day-tier.ts` accepts only `jamaah` and `alone`. `isFive` also decides
  the day's XP tier, so it stays as it is; a new rule, `isAllPrayed` (also accepting `qada`), feeds
  the five-prayers streak and the garden instead. That widens every five-prayers streak, the garden's five-prayers plant and the
  five-prayers streak badges, which is intended. `missed` never counts. The perfect-day rule
  (`isPerfect`) and XP scoring do not change: a late prayer still earns less and never makes a
  perfect day.
- Days already stored are re-read with the new rule (streaks are recomputed), so someone's existing
  late-prayer days start counting after the update. Badges already earned stay earned.

### 2. First launch (G2)

- Remove the onboarding redirect from `(app)/_layout.tsx`. A new install opens on Today with the
  five prayers ready to tap.
- One dismissible line at the top on the first day: "Tap each prayer once you've prayed it."
- Voice stays available from its tab when the phone supports it. The voice-or-hand screen is
  deleted. `profile.onboarded` stays in the schema (never drop a column) but nothing gates on it.

### 3. Updates keep every row (G4)

- Same signing key for every release (already required by CI secrets). Documented in BUILD.md as
  the reason the keystore must never be lost.
- Migration rule, written in `lib/local/db/migrations.ts`: migrations only add (tables, columns
  with defaults, indexes). Never drop, rename or rewrite user rows.
- Test: a fixture database built with the v1 schema and filled with one of every row is opened
  by the current `migrate()`; every row and value is still there. Each future schema bump adds its
  fixture.
- Android OS cloud backup is turned off (`android.allowBackup: false` in app.json). It would copy
  the database to Google's servers, breaking the offline promise, and restore it unpredictably.
  _(call; see Open questions)_

### 4. Automatic backup folder, Android (G5)

- **Choosing the folder.** Profile → Backups → "Keep a copy in a folder". This opens the system
  folder picker (Storage Access Framework, `expo-file-system`). Suggested: Documents/Qalb Saleem.
  The app stores the folder's URI in SecureStore under `goodheart.backup-folder.v1`.
- **When it writes.** After every successful day save, debounced (at most once per 10 seconds,
  plus once when the app goes to background). Also after a restore and after settings changes.
- **What it writes.**
  - `qalb-saleem-backup.json`: always the latest full backup, overwritten each time.
  - `qalb-saleem-backup-YYYY-MM-DD.json`: one per local day, the last write of that day. Keep the 30
    newest; delete older dated files the app created (matched by name pattern only).
  - Write to a temporary name, then replace, so a crash never leaves a half file as the latest.
- **Profile shows** the folder name, the time of the last successful write, and an error with a
  "Choose folder again" button if writing fails (for example the person deleted the folder or
  revoked access).
- **One-time nudge.** On the first day all five prayers are logged, a card on Today offers "Keep a
  safe copy of your progress?" with Choose folder / Not now. Not shown again after either.
- **Restore after reinstall.** A fresh install with an empty database shows, on Today, "Restoring
  from an earlier install?" → pick the folder → the app reads `qalb-saleem-backup.json` (or, if
  missing or unreadable, the newest dated file), shows its summary (days, last date) and restores
  with the existing validated import. The picked folder becomes the backup folder again.
- Erase all data does **not** touch the folder; its confirmation says so. Erase also forgets the
  folder choice.

### 5. Manual save (G6)

- Profile → Backups → "Save backup now" opens the system save dialog (Android) or share/save sheet
  (iOS) with today's dated file name. Restore from file stays as it is.
- On iOS the Backups section explains that a backup survives deleting the app only if saved
  outside it, for example to iCloud Drive or another app.

## Approaches considered

- **A. User-picked folder via the system picker (chosen).** Survives uninstall on Android, needs no
  storage permission, works on Android 11+. Cost: the person picks the folder once, and again after
  a reinstall (Android forgets the grant).
- **B. Write straight to Documents with broad storage permission.** Blocked by scoped storage on
  modern Android, and Play-style permission prompts scare people.
- **C. OS cloud backup (Android Auto Backup / iCloud).** Automatic, but sends data to Google or
  Apple. Rejected by the offline anti-goal.

## Constraints

- Offline: no network. The no-network guard test stays green.
- Arabic first, Latin digits 0-9 everywhere (also in file names and dates).
- Gamification UI follows the existing Trophy-style components.
- Data layer stays node-testable: folder I/O lives behind a small interface (`BackupFolder`:
  `write(name, text)`, `list()`, `read(name)`, `remove(name)`), with a fake for tests and the
  `expo-file-system` implementation in `lib/backup-folder.ts`.
- Release order: (1) five-prayers hero and first launch, (2) backup folder and restore, (3) update
  safety test. Each ships on its own.

## Left to the builder

- Exact copy wording (both catalogs), within the meaning above.
- Celebration styling, within the existing design system.
- Debounce details and how errors are logged locally.

## Open questions for Hassan

- Turning off Android OS backup also stops Google from restoring the database on a new phone. The
  folder backup replaces it. Confirm.
