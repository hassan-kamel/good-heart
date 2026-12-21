import type { DayItems } from '@good-heart/core';
import { voiceAvailable } from '../asr';
import {
  openSafFolder,
  readFolderState,
  saveFolderState,
} from '../backup-folder';
import { syncBackupFolderWith } from '../backup-sync';
import type { HistoryGranularity, MeData } from '../types';
import {
  exportBackup,
  importBackup,
  isEmptyInstall,
  type Backup,
} from './backup';
import { getBadges, markBadgesSeen as markSeen } from './badges';
import { LocalError, type LocalContext } from './context';
import {
  getDay,
  getToday,
  patchDayItems as writeDay,
  sealPriorDays,
} from './days';
import { openExpoDb } from './db/expo';
import { migrate, V1_TABLES } from './db/migrations';
import { getGarden } from './garden';
import { getHistory } from './history';
import { defaultDayWriteHooks } from './hooks';
import { getJourney } from './journey';
import {
  getProfile,
  readProfile,
  syncTimeZone,
  updateProfile as patchProfile,
  type ProfilePatch,
} from './profile';
import { getQuests, pickQuest as pick } from './quests';
import { getQuranMilestones } from './quran';
import { getStreaks } from './streaks';

export { LocalError };

function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

let opening: Promise<LocalContext> | null = null;

/** The app's one local database, migrated and caught up to today on first use. */
function local(): Promise<LocalContext> {
  opening ??= (async () => {
    const db = await openExpoDb();
    await migrate(db);
    const ctx: LocalContext = { db, now: () => new Date(), deviceTimeZone };
    await syncTimeZone(ctx);
    await sealPriorDays(ctx);
    return ctx;
  })().catch((err: unknown) => {
    opening = null;
    throw err;
  });
  return opening;
}

/**
 * Call when the app returns to the foreground: follows time zone and
 * midnight. Returns how many days it closed.
 */
export async function catchUp(): Promise<number> {
  const ctx = await local();
  await syncTimeZone(ctx);
  return sealPriorDays(ctx);
}

/** The profile, with voice on only when this phone recognizes speech offline. */
export async function fetchMe(): Promise<MeData> {
  const me = await getProfile(await local());
  return { ...me, features: { ...me.features, voice: await voiceAvailable() } };
}
export async function updateProfile(patch: ProfilePatch): Promise<MeData> {
  await patchProfile(await local(), patch);
  return fetchMe();
}
export const fetchToday = async () => getToday(await local());
export const fetchDay = async (date: string) => getDay(await local(), date);
export const patchDayItems = async (date: string, items: DayItems) =>
  writeDay(await local(), date, items, defaultDayWriteHooks);
export const fetchJourney = async () => getJourney(await local());
export const fetchStreaks = async () => getStreaks(await local());
export const fetchQuests = async () => getQuests(await local());
export const pickQuest = async (templateKey: string) =>
  pick(await local(), templateKey);
export const fetchGarden = async () => getGarden(await local());
export const fetchHistory = async (
  granularity: HistoryGranularity,
  date?: string,
) => getHistory(await local(), granularity, date);
export const fetchQuranMilestones = async () =>
  getQuranMilestones(await local());
export const fetchBadges = async () => getBadges(await local());
export const markBadgesSeen = async (keys: readonly string[]) =>
  markSeen(await local(), keys);

/**
 * Deletes every record on this phone. The app starts over as a fresh install.
 * The backup folder's files stay; the app only forgets which folder it was.
 */
export async function eraseAllData(): Promise<void> {
  const ctx = await local();
  // Forget the folder first: a backup run already under way checks this
  // before writing, so it can never copy the emptied data over the folder.
  await saveFolderState(null);
  await ctx.db.transaction(async (tx) => {
    for (const table of [...V1_TABLES].reverse())
      await tx.run(`DELETE FROM ${table}`);
  });
}

/** How many days this phone holds, to compare with a folder's backup. */
export async function countDays(): Promise<number> {
  const row = await (
    await local()
  ).db.get<{ n: number }>('SELECT COUNT(*) AS n FROM days');
  return row?.n ?? 0;
}

/** True before anything is logged: the moment to offer a restore. */
export const checkEmptyInstall = async (): Promise<boolean> =>
  isEmptyInstall(await local());

/** Every record on this phone, ready to write to a file. */
export const exportData = async (): Promise<Backup> =>
  exportBackup(await local());

/** Replaces every record with a checked backup; a failure leaves the old data. */
export async function restoreData(backup: Backup): Promise<void> {
  const ctx = await local();
  await importBackup(ctx, backup);
  await syncTimeZone(ctx);
  await sealPriorDays(ctx);
}

/**
 * Writes the current data to the folder the person chose, if any. Never
 * throws: the outcome is kept in the folder state for Profile to show.
 */
export async function syncBackupFolder(): Promise<void> {
  await syncBackupFolderWith({
    readState: readFolderState,
    saveState: saveFolderState,
    openFolder: openSafFolder,
    exportBackup: async () => exportBackup(await local()),
    now: () => new Date(),
    timeZone: async () => (await readProfile(await local())).timeZone,
  });
}
