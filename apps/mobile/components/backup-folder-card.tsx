import { space } from '@good-heart/design-system';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  chooseBackupFolder,
  readFolderState,
  saveFolderState,
  type BackupFolderState,
} from '../lib/backup-folder';
import { copy } from '../lib/copy';
import { useDay } from '../lib/day-store';
import { savedAtLabel } from '../lib/format';
import { syncBackupFolder } from '../lib/local';
import { GhostButton, Meta } from './ui';

/** Picks a folder, saves it and writes the first backup there right away. */
export async function adoptBackupFolder(
  picked: BackupFolderState,
): Promise<BackupFolderState | null> {
  await saveFolderState(picked);
  await syncBackupFolder();
  return readFolderState();
}

/** Profile → Backups: the folder that keeps a current copy (Android). */
export function BackupFolderCard() {
  const { me } = useDay();
  const [state, setState] = useState<BackupFolderState | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setState(await readFolderState());
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (Platform.OS !== 'android') return <Meta>{copy.backupIosNote}</Meta>;

  async function onChoose() {
    setBusy(true);
    try {
      const picked = await chooseBackupFolder();
      if (picked) setState(await adoptBackupFolder(picked));
    } finally {
      setBusy(false);
    }
  }

  const zone = me?.timeZone ?? 'UTC';
  return (
    <View style={styles.box}>
      <Meta>{copy.backupFolderTitle}</Meta>
      {state ? (
        <>
          <Meta>{state.name}</Meta>
          {state.lastWrittenAt ? (
            <Meta>
              {copy.backupFolderLast(savedAtLabel(state.lastWrittenAt, zone))}
            </Meta>
          ) : null}
          {state.lastError ? (
            <Meta tone="negative">{copy.backupFolderError}</Meta>
          ) : null}
        </>
      ) : null}
      {!state || state.lastError ? (
        <GhostButton
          icon="book"
          label={state ? copy.backupFolderChooseAgain : copy.backupFolderChoose}
          onPress={() => {
            if (!busy) void onChoose();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.sm },
});
