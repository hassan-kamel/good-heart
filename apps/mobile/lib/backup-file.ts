import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  backupFileName,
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
  file.create({ overwrite: true });
  file.write(JSON.stringify(backup));
  try {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: file.name,
      UTI: 'public.json',
    });
  } finally {
    // The shared copy is the person's now; the app keeps no stray file.
    if (file.exists) file.delete();
  }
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
