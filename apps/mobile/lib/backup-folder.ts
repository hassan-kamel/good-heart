import { StorageAccessFramework as SAF } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import type { BackupFolderState } from './backup-sync';
import type { BackupFolder } from './local/backup-folder-sync';
import { authStorage } from './storage';

export type { BackupFolderState };

const STATE_KEY = 'goodheart.backup-folder.v1';

/** The last path segment of a SAF URI, decoded: the file's own name. */
function nameOf(uri: string): string {
  const decoded = decodeURIComponent(uri);
  return decoded.slice(decoded.lastIndexOf('/') + 1);
}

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
  const result = await SAF.requestDirectoryPermissionsAsync();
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
  const find = async (name: string): Promise<string | undefined> =>
    (await SAF.readDirectoryAsync(uri)).find((child) => nameOf(child) === name);

  return {
    list: async () => (await SAF.readDirectoryAsync(uri)).map(nameOf),
    read: async (name) => {
      const file = await find(name);
      if (!file) throw new Error(`missing ${name}`);
      return SAF.readAsStringAsync(file);
    },
    write: async (name, text) => {
      // Reuse an existing file: creating one with a taken name makes «name (1)».
      const file =
        (await find(name)) ??
        (await SAF.createFileAsync(uri, name, 'application/json'));
      await SAF.writeAsStringAsync(file, text);
    },
    remove: async (name) => {
      const file = await find(name);
      if (file) await SAF.deleteAsync(file, { idempotent: true });
    },
  };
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
