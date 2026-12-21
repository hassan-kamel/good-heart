import type { Backup } from './local/backup';
import {
  writeBackupToFolder,
  type BackupFolder,
} from './local/backup-folder-sync';

/** The chosen backup folder and how the last write went. */
export type BackupFolderState = {
  uri: string;
  /** Readable folder path, e.g. «Documents/Qalb Saleem». */
  name: string;
  lastWrittenAt: string | null;
  lastError: string | null;
};

/**
 * Writes the current data to the chosen folder and records the outcome.
 * Never throws: a backup problem must not fail the save that triggered it.
 */
export async function syncBackupFolderWith(deps: {
  readState: () => Promise<BackupFolderState | null>;
  saveState: (state: BackupFolderState | null) => Promise<void>;
  openFolder: (uri: string) => BackupFolder;
  exportBackup: () => Promise<Backup>;
  now: () => Date;
  timeZone: () => Promise<string>;
}): Promise<void> {
  let state: BackupFolderState | null = null;
  try {
    state = await deps.readState();
    if (!state) return;
    const now = deps.now();
    const backup = await deps.exportBackup();
    // Erase forgets the folder before it deletes rows: a run that started
    // earlier sees that here and never writes the emptied data.
    if (!(await stillChosen(deps, state))) return;
    await writeBackupToFolder(
      deps.openFolder(state.uri),
      backup,
      now,
      await deps.timeZone(),
    );
    if (!(await stillChosen(deps, state))) return;
    await deps.saveState({
      ...state,
      lastWrittenAt: now.toISOString(),
      lastError: null,
    });
  } catch (err) {
    if (!state || !(await stillChosen(deps, state).catch(() => false))) return;
    try {
      await deps.saveState({
        ...state,
        lastError: err instanceof Error ? err.message : String(err),
      });
    } catch {
      // Nothing more to do; the next save tries again.
    }
  }
}

async function stillChosen(
  deps: { readState: () => Promise<BackupFolderState | null> },
  state: BackupFolderState,
): Promise<boolean> {
  return (await deps.readState())?.uri === state.uri;
}
