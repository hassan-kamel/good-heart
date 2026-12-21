import {
  openSafFolder,
  saveFolderState,
  type BackupFolderState,
} from './backup-folder';
import { runBackupNow } from './day-store';
import { countDays, restoreData } from './local';
import {
  adoptPlan,
  findLatestBackup,
  type FoundBackup,
} from './local/backup-folder-sync';

export type AdoptResult =
  | { kind: 'adopted' }
  | { kind: 'offer'; found: FoundBackup; folder: BackupFolderState };

/**
 * Takes a folder the person just picked. If it already holds a backup with
 * more days than this phone, nothing is written: the caller asks whether to
 * restore it or replace it. Otherwise the folder is kept and written now.
 */
export async function adoptBackupFolder(
  folder: BackupFolderState,
): Promise<AdoptResult> {
  const found = await findLatestBackup(openSafFolder(folder.uri)).catch(
    () => null,
  );
  if (found && adoptPlan(found, await countDays()) === 'offer-restore')
    return { kind: 'offer', found, folder };
  await keepFolder(folder);
  return { kind: 'adopted' };
}

/** Keeps the folder and writes this phone's data into it now. */
export async function keepFolder(folder: BackupFolderState): Promise<void> {
  await saveFolderState(folder);
  await runBackupNow();
}

/** Restores the folder's backup, then keeps the folder (written after). */
export async function restoreFromFolder(
  found: FoundBackup,
  folder: BackupFolderState,
): Promise<void> {
  await restoreData(found.backup);
  await keepFolder(folder);
}
