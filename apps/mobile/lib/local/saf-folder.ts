import type { BackupFolder } from './backup-folder-sync';

/** The slice of expo-file-system's StorageAccessFramework the folder uses. */
export type SafApi = {
  readDirectoryAsync(dirUri: string): Promise<string[]>;
  readAsStringAsync(uri: string): Promise<string>;
  writeAsStringAsync(uri: string, text: string): Promise<void>;
  createFileAsync(
    parentUri: string,
    fileName: string,
    mimeType: string,
  ): Promise<string>;
  deleteAsync(uri: string, options?: { idempotent?: boolean }): Promise<void>;
};

/** The last path segment of a SAF URI, decoded: the file's own name. */
export function nameOf(uri: string): string {
  const decoded = decodeURIComponent(uri);
  return decoded.slice(decoded.lastIndexOf('/') + 1);
}

/**
 * A SAF folder as a `BackupFolder`. Writes never go over an existing file:
 * Android opens it with "w", which does not truncate, so a shorter text
 * would keep the old tail. Each write deletes, creates fresh, then writes.
 */
export function safFolder(saf: SafApi, uri: string): BackupFolder {
  const find = async (name: string): Promise<string | undefined> =>
    (await saf.readDirectoryAsync(uri)).find((child) => nameOf(child) === name);
  return {
    list: async () => (await saf.readDirectoryAsync(uri)).map(nameOf),
    read: async (name) => {
      const file = await find(name);
      if (!file) throw new Error(`missing ${name}`);
      return saf.readAsStringAsync(file);
    },
    write: async (name, text) => {
      const old = await find(name);
      if (old) await saf.deleteAsync(old, { idempotent: true });
      const file = await saf.createFileAsync(uri, name, 'application/json');
      if (nameOf(file) !== name) {
        // A provider whose URIs hide names (or that renamed the file): the app
        // could never find it again, so stop instead of piling up copies.
        await saf.deleteAsync(file, { idempotent: true });
        throw new Error('folder_names_unreadable');
      }
      await saf.writeAsStringAsync(file, text);
    },
    remove: async (name) => {
      const file = await find(name);
      if (file) await saf.deleteAsync(file, { idempotent: true });
    },
  };
}
