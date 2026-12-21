import { space } from '@good-heart/design-system';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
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
import { adoptBackupFolder, type AdoptResult } from '../lib/folder-adopt';
import { FolderOffer } from './folder-offer';
import { GhostButton, Meta } from './ui';

/** Profile → Backups: the folder that keeps a current copy (Android). */
export function BackupFolderCard() {
  const { me } = useDay();
  const [state, setState] = useState<BackupFolderState | null>(null);
  const [busy, setBusy] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [offer, setOffer] = useState<Extract<
    AdoptResult,
    { kind: 'offer' }
  > | null>(null);

  const reload = useCallback(async () => {
    setState(await readFolderState());
  }, []);

  // Tabs stay mounted: re-read each time Profile is shown, so a folder that
  // was deleted or revoked meanwhile shows its error.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  if (Platform.OS !== 'android') return <Meta>{copy.backupIosNote}</Meta>;

  async function onChoose() {
    setBusy(true);
    try {
      const picked = await chooseBackupFolder();
      if (picked) {
        setStopped(false);
        const result = await adoptBackupFolder(picked);
        if (result.kind === 'offer') setOffer(result);
        else await reload();
      }
    } finally {
      setBusy(false);
    }
  }

  // Forgets the folder; its files stay where they are.
  async function onStop() {
    await saveFolderState(null);
    setState(null);
    setStopped(true);
  }

  const zone = me?.timeZone ?? 'UTC';
  if (offer)
    return (
      <FolderOffer
        offer={offer}
        title={copy.folderHasBackup}
        onDone={() => {
          setOffer(null);
          void reload();
        }}
      />
    );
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
      {stopped ? <Meta>{copy.backupFolderStopped}</Meta> : null}
      <GhostButton
        icon="book"
        label={
          !state
            ? copy.backupFolderChoose
            : state.lastError
              ? copy.backupFolderChooseAgain
              : copy.backupFolderChange
        }
        onPress={() => {
          if (!busy) void onChoose();
        }}
      />
      {state ? (
        <GhostButton
          icon="x"
          label={copy.backupFolderStop}
          onPress={() => void onStop()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.sm },
});
