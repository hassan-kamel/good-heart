import { localDateString } from '@good-heart/core';
import { parseBackup, type Backup, type ParsedBackup } from './backup';

/**
 * A folder the person chose, outside the app's own storage. The app only
 * ever touches the files it named itself.
 */
export type BackupFolder = {
  list(): Promise<string[]>;
  read(name: string): Promise<string>;
  write(name: string, text: string): Promise<void>;
  remove(name: string): Promise<void>;
};

/** Always the newest full backup. */
export const LATEST_BACKUP = 'qalb-saleem-backup.json';
const TEMP_BACKUP = 'qalb-saleem-backup.tmp.json';
/** How many daily copies to keep. */
export const KEEP_DAILY = 30;
const DATED = /^qalb-saleem-backup-\d{4}-\d{2}-\d{2}\.json$/;

/** `qalb-saleem-backup-YYYY-MM-DD.json` for a local civil date. */
export function datedBackupName(date: string): string {
  return `qalb-saleem-backup-${date}.json`;
}

/**
 * Writes the latest file (through a temporary copy, so a crash never leaves
 * a half-written latest), today's dated copy, then drops dated copies past
 * the newest 30. Rejects with the folder's error so the caller can record it.
 */
export async function writeBackupToFolder(
  folder: BackupFolder,
  backup: Backup,
  now: Date,
  timeZone: string,
): Promise<void> {
  const text = JSON.stringify(backup);
  await folder.write(TEMP_BACKUP, text);
  await folder.write(LATEST_BACKUP, text);
  await folder.remove(TEMP_BACKUP);
  await folder.write(datedBackupName(localDateString(now, timeZone)), text);

  const dated = (await folder.list())
    .filter((name) => DATED.test(name))
    .sort()
    .reverse();
  for (const name of dated.slice(KEEP_DAILY)) await folder.remove(name);
}

export type FoundBackup = Extract<ParsedBackup, { ok: true }> & {
  fileName: string;
};

/** The latest file if it reads back, else the newest dated copy that does. */
export async function findLatestBackup(
  folder: BackupFolder,
): Promise<FoundBackup | null> {
  const names = await folder.list();
  const dated = names
    .filter((name) => DATED.test(name))
    .sort()
    .reverse();
  const candidates = names.includes(LATEST_BACKUP)
    ? [LATEST_BACKUP, ...dated]
    : dated;
  for (const fileName of candidates) {
    let parsed: ParsedBackup;
    try {
      parsed = parseBackup(await folder.read(fileName));
    } catch {
      continue;
    }
    if (parsed.ok) return { ...parsed, fileName };
  }
  return null;
}
