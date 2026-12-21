import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  backupFileName,
  staleCacheBackups,
  parseBackup,
  type Backup,
  type ParsedBackup,
} from './local/backup';

/** Writes the backup to a cache file and opens the share sheet. Nothing is uploaded by the app. */
export async function shareBackupFile(
  backup: Backup,
  timeZone: string,
): Promise<void> {
  const file = new File(Paths.cache, backupFileName(new Date(), timeZone));
  // The app that received an earlier share may read it late, so old copies
  // are cleared here, on the next save, never right after sharing.
  const cache = new Directory(Paths.cache);
  const names = cache.list().map((entry) => entry.name);
  for (const name of staleCacheBackups(names, file.name))
    new File(Paths.cache, name).delete();
  file.create({ overwrite: true });
  file.write(JSON.stringify(backup));
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: file.name,
    UTI: 'public.json',
  });
}

/** Lets the person pick a file and checks it. Null when they cancel. */
export async function pickBackupFile(): Promise<ParsedBackup | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (picked.canceled) return null;
  const asset = picked.assets[0];
  if (!asset) return null;
  return parseBackup(await new File(asset.uri).text());
}
