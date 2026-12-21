import { StorageAccessFramework as SAF } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import type { BackupFolderState } from './backup-sync';
import type { BackupFolder } from './local/backup-folder-sync';
import { safFolder } from './local/saf-folder';
import { authStorage } from './storage';

export type { BackupFolderState };

const STATE_KEY = 'goodheart.backup-folder.v1';

/** «primary:Documents/Qalb Saleem» → «Documents/Qalb Saleem». */
function folderLabel(treeUri: string): string {
  const decoded = decodeURIComponent(treeUri);
  const tree = decoded.slice(decoded.lastIndexOf('/tree/') + 6);
  const path = tree.slice(tree.indexOf(':') + 1);
  return path || tree;
}

/**
 * Asks the person to pick a folder (Android's folder picker). The app keeps
 * access across restarts; the folder outlives updates and uninstall.
 * Null on cancel and on iOS.
 */
export async function chooseBackupFolder(): Promise<BackupFolderState | null> {
  if (Platform.OS !== 'android') return null;
  // Start in Documents, where a «Qalb Saleem» folder is easy to find again.
  const result = await SAF.requestDirectoryPermissionsAsync(
    SAF.getUriForDirectoryInRoot('Documents'),
  );
  if (!result.granted) return null;
  return {
    uri: result.directoryUri,
    name: folderLabel(result.directoryUri),
    lastWrittenAt: null,
    lastError: null,
  };
}

/** A chosen folder, seen through the `BackupFolder` interface. */
export function openSafFolder(uri: string): BackupFolder {
  return safFolder(SAF, uri);
}

export async function readFolderState(): Promise<BackupFolderState | null> {
  const raw = await authStorage.getItemAsync(STATE_KEY);
  if (!raw) return null;
  try {
    const state = JSON.parse(raw) as BackupFolderState | null;
    return state && typeof state.uri === 'string' ? state : null;
  } catch {
    return null;
  }
}

/** Saves the folder state; null forgets the folder (its files stay). */
export async function saveFolderState(
  state: BackupFolderState | null,
): Promise<void> {
  await authStorage.setItemAsync(STATE_KEY, JSON.stringify(state));
}
