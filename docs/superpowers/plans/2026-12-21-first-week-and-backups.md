# First Week and Backups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new install lands on Today, logging the five prayers (alone or late) grows a hero
streak with a celebration, and the person's data is kept current in a folder they pick that
survives updates and uninstall.

**Architecture:** Core gets a new rule, `isAllPrayed`, that feeds only the five-prayers streak and
the garden; XP tiers keep `isFive`. Folder backups split into node-testable logic
(`lib/local/backup-folder-sync.ts` against a `BackupFolder` interface) and a thin
`expo-file-system` adapter (`lib/backup-folder.ts`) driven from the day store. Update safety is a
fixture test over `migrate()`.

**Tech Stack:** Expo SDK 57, React Native 0.86, expo-router, expo-sqlite, expo-file-system
(new `Directory`/`File` API plus the legacy `StorageAccessFramework` for the folder picker),
expo-secure-store, TypeScript 6, `tsx --test`, npm workspaces with turbo.

**Spec:** `docs/superpowers/specs/2026-12-21-first-week-and-backups-design.md`

## Global Constraints

- Offline: no network call of any kind; `apps/mobile/test/no-network.test.ts` stays green.
- Arabic first; Latin digits 0-9 everywhere, including file names and dates. Never `ar-EG`.
- Every new copy key exists in both `lib/i18n/catalog-ar.ts` and `lib/i18n/catalog-en.ts`.
- Gamification UI uses the existing Trophy-style components (`components/gamification.tsx`,
  `components/motion.tsx`).
- XP, day tiers, the badge catalog and the perfect-day rule do not change.
- A late prayer is status `qada`. Prayed = `jamaah` | `alone` | `qada`. `missed` never counts.
- Migrations only add (tables, columns with defaults, indexes). Never drop, rename or rewrite rows.
- A backup failure never fails or blocks a day save.
- Dated backup files: `qalb-saleem-backup-YYYY-MM-DD.json` (local date), keep the 30 newest.
  Latest file: `qalb-saleem-backup.json`.
- Storage keys: `goodheart.backup-folder.v1`, `goodheart.five-celebrated.v1`,
  `goodheart.first-hint-dismissed.v1`, `goodheart.backup-nudge.v1`.
- Commits: Conventional Commits, header ≤ 72 chars, author Hassan, no `Co-authored-by`. npm only.
  Commit without a pathspec (a pathspec commit leaks `GIT_INDEX_FILE` into the hook tests).
- Rebuild core after core changes: `npm run build --workspace=@good-heart/core`.

## Review Focus

1. The person deletes the backup folder or revokes access → saves still succeed; Profile shows the
   error and "Choose folder again". (Task 5 test `a failing folder never fails the sync`.)
2. The latest file is half-written or corrupt → restore uses the newest valid dated file. (Task 5
   test `findLatestBackup falls back to the newest valid dated file`.)
3. The folder holds the person's own files → pruning deletes only the app's dated files. (Task 5
   test `pruning never touches files the app did not name`.)
4. Late evening in a time zone ahead of UTC → the dated file carries the local date, not UTC.
   (Task 5 test `dated file uses the local date`.)
5. The fifth prayer is toggled off and on again → the celebration fires once that day. (Task 3
   test `celebrates once per day`.)

---

### Task 1: `isAllPrayed` and `hasMissedFard` in core

**Files:**

- Modify: `packages/core/src/scoring/day-tier.ts`, `packages/core/src/index.ts`
- Test: `packages/core/test/all-prayed.test.ts`

**Interfaces:**

- Produces: `isAllPrayed(items: DayItems, ctx: ScoreCtx): boolean`,
  `hasMissedFard(items: DayItems): boolean`, both exported from `@good-heart/core`.

- [ ] **Step 1: Write the failing tests** in `packages/core/test/all-prayed.test.ts`:
  - `isAllPrayed accepts jamaah, alone and qada`: all five `qada` → true; mix of the three → true.
  - `isAllPrayed rejects a missed or unset prayer`: one `missed` → false; one unset → false.
  - `isAllPrayed is false while fard is exempt`: `exemptionActive: true` → false (same as `isFive`).
  - `hasMissedFard ignores qada`: all `qada` → false; one `missed` → true.
  - `dayTier still treats a qada day as present, not five`: five `qada` →
    `dayTier(...) === 'present'`.
- [ ] **Step 2: Run** `npm test --workspace=@good-heart/core`. Expected: FAIL, `isAllPrayed` not exported.
- [ ] **Step 3: Implement** both functions next to `isFive` in `day-tier.ts` and export them from
      `index.ts`. Do not touch `isFive`, `dayTier` or `hasFardFailure`.
- [ ] **Step 4: Run** the core tests, then `npm run build --workspace=@good-heart/core`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(core): count late prayers toward all five prayed`.

### Task 2: Five-prayers streak and garden use `isAllPrayed`

**Files:**

- Modify: `apps/mobile/lib/local/streaks.ts` (five inputs only), `apps/mobile/lib/local/garden.ts`
- Test: `apps/mobile/test/local/streaks.test.ts`, `apps/mobile/test/local/garden.test.ts`

**Interfaces:**

- Consumes: Task 1.
- Produces: `StreaksData.fivePrayers` counts days with all five prayed. Shape unchanged.

- [ ] **Step 1: Write the failing tests:**
  - streaks: `late prayers count toward the five-prayers streak`: three days all `qada` → `fivePrayers.current === 3`,
    `perfectDay.current === 0`.
  - streaks: `an open day with a late prayer is not a break`: two kept days, today has one `qada`
    and four unset → `fivePrayers.current === 2`.
  - streaks: `a missed prayer still breaks it`: day 2 has one `missed` → `current === 1` on day 3.
  - garden: `late prayers keep the five-prayers plant alive`: today all `qada` → `fivePrayersAlive === true`.
  - days: `a late-prayer day earns the same xp as before`: a day of five `qada` gets the same
    `xpEarned` and `tier` (`'present'`) as before this change (assert the values the current code
    produces; read them first).
- [ ] **Step 2: Run** `npm test --workspace=@good-heart/mobile`. Expected: the four streak/garden tests FAIL.
- [ ] **Step 3: Implement.** In `getStreaks`, add `const allPrayed = isAllPrayed(items, sctx)` and use
      it for `fiveInputs` only (`qualifies: allPrayed`, `open: open && !hasMissedFard(items)`). The
      perfect inputs keep `five = isFive(...)` and `hasFardFailure`. Same change for `fiveInputs` in
      `garden.ts`.
- [ ] **Step 4: Run** the mobile tests. Expected: PASS, including every existing streak test.
- [ ] **Step 5: Commit** `feat(mobile): let late prayers keep the five-prayers streak`.

### Task 3: Five-prayers hero on Today with a once-a-day celebration

**Files:**

- Create: `apps/mobile/lib/hero.ts`
- Modify: `apps/mobile/app/(app)/today.tsx`, `apps/mobile/lib/i18n/catalog-ar.ts`,
  `apps/mobile/lib/i18n/catalog-en.ts`
- Test: `apps/mobile/test/hero.test.ts`

**Interfaces:**

- Consumes: `StreaksData.fivePrayers` (Task 2), `isAllPrayed` (Task 1).
- Produces:
  - `heroLine(input: { prayedToday: number; keptToday: boolean; current: number }): HeroLine` where
    `HeroLine = { kind: 'progress'; prayed: number } | { kind: 'kept'; day: number } | { kind: 'keepGoing'; day: number }`.
  - `shouldCelebrateFive(input: { wasAllPrayed: boolean; isAllPrayed: boolean; date: string; celebratedOn: string | null }): boolean`.

- [ ] **Step 1: Write the failing tests** in `test/hero.test.ts`:
  - `day one before the fifth prayer shows progress`: `{prayedToday: 3, keptToday: false, current: 0}` → `{kind:'progress', prayed:3}`.
  - `after the fifth prayer shows kept`: `{prayedToday: 5, keptToday: true, current: 1}` → `{kind:'kept', day:1}`.
  - `day two before finishing says keep it going`: `{prayedToday: 2, keptToday: false, current: 1}` → `{kind:'keepGoing', day:2}`.
  - `celebrates once per day`: false→true with `celebratedOn: null` → true; same date already
    celebrated → false; true→true → false; next date → true.
  - Copy parity: `heroProgress`, `heroKept`, `heroKeepGoing`, `heroCelebrateTitle`,
    `heroCelebrateBody` exist in both catalogs (extend `test/locale-copy.test.ts` if it lists keys).
- [ ] **Step 2: Run** the mobile tests. Expected: FAIL, `lib/hero` missing.
- [ ] **Step 3: Implement `lib/hero.ts`** and the copy:
  - AR `heroProgress: (n) => \`${n} من 5 صلوات اليوم\``, EN `\`${n} of 5 prayed today\``.
  - AR `heroKept: (d) => \`حافظت اليوم · اليوم ${d}\``, EN `\`Kept today · day ${d}\``.
  - AR `heroKeepGoing: (d) => \`واصل: اليوم ${d}\``, EN `\`Keep it going: day ${d}\``.
  - Celebration title and body: AR `أتممت الصلوات الخمس` / `بارك الله فيك. سلسلتك: ${d}`,
    EN `All five prayed` / `May Allah bless you. Your streak: ${d}`.
- [ ] **Step 4: Wire Today.** The flame card uses `streaks.fivePrayers` (count-up, `StreakPill`,
      `StreakWeek` from `weekFrom(streaks.fivePrayers)`), label `copy.fivePrayers`, meta from
      `heroLine`. The stat tile that showed five prayers now shows `copy.perfectDayStreak` with
      `streaks.perfectDay.current`. After a save, if `shouldCelebrateFive` is true, show
      `<Celebration>` with the hero copy and the existing reward sound, then store the date under
      `goodheart.five-celebrated.v1` (via `lib/storage.ts`).
- [ ] **Step 5: Run** `npm run verify`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(mobile): lead today with the five-prayers streak`.

### Task 4: First launch opens on Today

**Files:**

- Delete: `apps/mobile/app/(app)/onboarding.tsx`
- Modify: `apps/mobile/app/(app)/_layout.tsx`, `apps/mobile/app/(app)/today.tsx`,
  `apps/mobile/app/(app)/profile.tsx` (erase no longer routes to onboarding), both catalogs
- Test: `apps/mobile/test/first-launch.test.ts`

**Interfaces:**

- Produces: copy key `firstDayHint`; storage key `goodheart.first-hint-dismissed.v1`.

- [ ] **Step 1: Write the failing test** `test/first-launch.test.ts`: reads the source files and
      asserts `app/(app)/onboarding.tsx` does not exist, `_layout.tsx` has no `onboarding` route or
      redirect, and no file under `app/` or `components/` mentions `onboarded`. Also a copy-parity
      check for `firstDayHint` (AR `اضغط على كل صلاة بعد أن تصليها.`, EN `Tap each prayer once you've prayed it.`).
- [ ] **Step 2: Run** the mobile tests. Expected: FAIL.
- [ ] **Step 3: Implement.** Remove the gate and the route; delete the screen and copy keys only
      it used; erase routes to Today. Today shows a dismissible `Banner` with `firstDayHint` while no
      day has a prayer logged and the hint key is unset; dismissing sets the key. Keep
      `profile.onboarded` in the schema and `MeData` (never drop a column); nothing reads it.
- [ ] **Step 4: Run** `npm run verify`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile)!: open a new install straight on today`.

### Task 5: Folder backup logic (node-testable)

**Files:**

- Create: `apps/mobile/lib/local/backup-folder-sync.ts`
- Test: `apps/mobile/test/local/backup-folder-sync.test.ts` (with an in-memory `BackupFolder` fake in the test)

**Interfaces:**

- Consumes: `exportBackup`, `parseBackup`, `Backup`, `ParsedBackup` from `lib/local/backup.ts`;
  `localDateString` from `@good-heart/core`.
- Produces:
  - `type BackupFolder = { list(): Promise<string[]>; read(name: string): Promise<string>; write(name: string, text: string): Promise<void>; remove(name: string): Promise<void> }`
  - `LATEST_BACKUP = 'qalb-saleem-backup.json'`, `datedBackupName(date: string): string`,
    `KEEP_DAILY = 30`.
  - `writeBackupToFolder(folder: BackupFolder, backup: Backup, now: Date, timeZone: string): Promise<void>`:
    writes `qalb-saleem-backup.tmp.json`, then the latest file, then removes the temp; writes the
    dated file for the local date; prunes dated files beyond the 30 newest.
  - `findLatestBackup(folder: BackupFolder): Promise<(ParsedBackup & { ok: true; fileName: string }) | null>`:
    the latest file if it parses, else the newest dated file that parses, else null.

- [ ] **Step 1: Write the failing tests:**
  - `writes the latest and today's dated file`: both names exist and parse back to the same day count.
  - `dated file uses the local date`: `now = 2026-12-21T22:30:00Z`, `timeZone = 'Asia/Riyadh'` →
    `qalb-saleem-backup-2026-12-22.json`.
  - `keeps only the 30 newest dated files`: 35 dated files present → 30 remain, the oldest 5 gone.
  - `pruning never touches files the app did not name`: `notes.txt` and `qalb-saleem-backup-old.json` survive.
  - `writeBackupToFolder surfaces the folder's error`: a folder whose `write` rejects makes it
    reject with that error, so the caller (Task 6) can record it.
  - `findLatestBackup falls back to the newest valid dated file`: latest file holds `{oops`; two
    dated files, the newer valid → returns the newer one with its `fileName`.
  - `findLatestBackup returns null for an empty folder`.
- [ ] **Step 2: Run** the mobile tests. Expected: FAIL, module missing.
- [ ] **Step 3: Implement** `backup-folder-sync.ts`. Dated names match `/^qalb-saleem-backup-\d{4}-\d{2}-\d{2}\.json$/`; sort by name descending to find the newest.
- [ ] **Step 4: Run** the mobile tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): keep rolling backups in a folder`.

### Task 6: Android folder adapter and automatic saving

**Files:**

- Create: `apps/mobile/lib/backup-folder.ts`, `apps/mobile/lib/backup-scheduler.ts`
- Modify: `apps/mobile/lib/day-store.tsx`, `apps/mobile/lib/local/index.ts` (facade: `syncBackupFolder`),
  `apps/mobile/app.json` (`android.allowBackup: false`)
- Test: `apps/mobile/test/backup-scheduler.test.ts`

**Interfaces:**

- Consumes: Task 5.
- Produces:
  - `type BackupFolderState = { uri: string; name: string; lastWrittenAt: string | null; lastError: string | null }` stored as JSON under `goodheart.backup-folder.v1`.
  - `lib/backup-folder.ts`: `chooseBackupFolder(): Promise<BackupFolderState | null>` (SAF
    `requestDirectoryPermissionsAsync`, Android only; null on cancel or iOS),
    `openSafFolder(uri: string): BackupFolder`, `readFolderState(): Promise<BackupFolderState | null>`,
    `saveFolderState(state: BackupFolderState | null): Promise<void>`.
  - `lib/backup-scheduler.ts`: `createBackupScheduler(deps: { run: () => Promise<void>; now: () => number; setTimer: (fn: () => void, ms: number) => unknown; clearTimer: (t: unknown) => void }, minGapMs = 10_000): { request(): void; flush(): Promise<void> }`:
    `request` coalesces calls so `run` happens at most once per `minGapMs`; `flush` runs now if a
    request is pending.
  - Facade `syncBackupFolder(): Promise<void>`: no-op without a saved folder; otherwise exports,
    calls `writeBackupToFolder` and saves `lastWrittenAt` or `lastError`. Never throws.

- [ ] **Step 1: Write the failing tests** `test/backup-scheduler.test.ts` with a fake clock:
  - `coalesces requests within ten seconds`: 5 requests in 3 s → `run` once after the gap.
  - `flush runs a pending request immediately`.
  - `a failing run does not stop later runs`: first `run` rejects, next request still runs.
  - `a failing folder never fails the sync`: `syncBackupFolder` with a folder whose `write`
    rejects resolves, and the saved state has `lastError` set and `lastWrittenAt` unchanged
    (inject the folder and storage through an internal `syncBackupFolderWith(deps)` exported for tests).
- [ ] **Step 2: Run** the mobile tests. Expected: FAIL.
- [ ] **Step 3: Implement.** Import `StorageAccessFramework` from `expo-file-system/legacy`
      (check the installed version's docs first). The SAF adapter maps `list/read/write/remove` onto
      `StorageAccessFramework.readDirectoryAsync`, `readAsStringAsync`, `createFileAsync` +
      `writeAsStringAsync`, `deleteAsync` (match files by decoded name). The day store calls
      `scheduler.request()` after each successful save, after restore and after profile updates, and
      `scheduler.flush()` when AppState goes to `background`. Set `android.allowBackup: false`.
- [ ] **Step 4: Run** `npm run verify`, then `npx expo prebuild --platform android --clean` in a scratch copy
      and confirm `android:allowBackup="false"` in the merged manifest; delete the scratch output.
- [ ] **Step 5: Commit** `feat(mobile): save backups to the chosen folder automatically`
      (and, separately, `build(mobile): keep the database out of android cloud backup` for app.json).

### Task 7: Backup UI: Profile, nudge, restore after reinstall, manual save

**Files:**

- Modify: `apps/mobile/components/backup-section.tsx`, `apps/mobile/lib/backup-file.ts`,
  `apps/mobile/app/(app)/today.tsx`, `apps/mobile/lib/local/index.ts` (`isEmptyInstall`,
  `eraseAllData` forgets the folder state), both catalogs
- Test: `apps/mobile/test/local/empty-install.test.ts`, `apps/mobile/test/backup-file-name.test.ts`

**Interfaces:**

- Consumes: Tasks 5 and 6.
- Produces: `isEmptyInstall(ctx: LocalContext): Promise<boolean>` in `lib/local/backup.ts` (true
  when `days` and `xp_ledger` have no rows); `backupFileName(now: Date, timeZone: string)` now
  uses the local date.

- [ ] **Step 1: Write the failing tests:**
  - `isEmptyInstall is true on a fresh database and false after one save`.
  - `manual backup file name uses the local date`: same instant and zone as Task 5 → `qalb-saleem-backup-2026-12-22.json`.
  - Copy parity for: `backupFolderTitle`, `backupFolderChoose`, `backupFolderChooseAgain`,
    `backupFolderLast(time)`, `backupFolderError`, `backupNudgeTitle`, `backupNudgeChoose`,
    `backupNudgeLater`, `restoreOfferTitle`, `restoreOfferPick`, `backupSaveNow`,
    `backupIosNote`, `eraseKeepsFolder`.
- [ ] **Step 2: Run** the mobile tests. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Profile Backups section (Android): folder name, "last saved" time with Latin digits, error with
    "Choose folder again", "Save backup now" (existing share flow, local-date name, cache file
    deleted after sharing). iOS: "Save backup now" plus `backupIosNote`.
  - Today nudge: on the first day `fivePrayers` is kept and `goodheart.backup-nudge.v1` is unset,
    a card with Choose folder / Not now; either answer sets the key.
  - Restore offer: on launch, when `isEmptyInstall` and Android, Today shows `restoreOfferTitle`
    with "Choose folder" → `chooseBackupFolder` → `findLatestBackup` → existing summary confirm →
    `restoreData`; the folder is saved as the backup folder. Hidden after the first save.
  - Erase: confirmation adds `eraseKeepsFolder`; `eraseAllData` also clears the folder state.
- [ ] **Step 4: Run** `npm run verify`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): choose a backup folder and restore from it`.

### Task 8: Updates keep every row

**Files:**

- Create: `apps/mobile/test/fixtures/v1-full.sql` (one row in every v1 table, written by hand from
  `lib/local/db/schema-v1.ts`)
- Modify: `apps/mobile/lib/local/db/migrations.ts` (the add-only rule as a doc comment),
  `apps/mobile/BUILD.md` (never lose the keystore: updates must be signed with the same key)
- Test: `apps/mobile/test/local/update-safety.test.ts`

- [ ] **Step 1: Write the test** `migrate keeps every row of a v1 database`: load the fixture into
      `openNodeDb()`, set `PRAGMA user_version = 1`, snapshot every table (`SELECT * ORDER BY rowid`),
      run `migrate`, snapshot again, `deepEqual`. Also `the fixture covers every v1 table`: each name
      in `V1_TABLES` has at least one row.
- [ ] **Step 2: Run** it. Expected: PASS today (it guards future migrations). Then prove it bites:
      temporarily add `DELETE FROM transcripts` to `migrate`, see it FAIL, revert.
- [ ] **Step 3: Write** the add-only rule above `migrate` and the BUILD.md paragraph.
- [ ] **Step 4: Run** `npm run verify`. Expected: PASS.
- [ ] **Step 5: Commit** `test(mobile): prove an update keeps every stored row`.

## Device check (after Task 8)

On an Android phone with the CI test APK: fresh install opens on Today; log five prayers, one of
them late → flame shows 1 and the celebration plays once; choose Documents/Qalb Saleem; confirm
both files appear in the Files app; uninstall; the folder and files remain; reinstall → restore
offer → data back, streak intact.
