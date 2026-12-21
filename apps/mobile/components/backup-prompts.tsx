import { space } from '@good-heart/design-system';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  chooseBackupFolder,
  openSafFolder,
  readFolderState,
  type BackupFolderState,
} from '../lib/backup-folder';
import { copy } from '../lib/copy';
import { useDay } from '../lib/day-store';
import {
  adoptBackupFolder,
  restoreFromFolder,
  type AdoptResult,
} from '../lib/folder-adopt';
import { checkEmptyInstall } from '../lib/local';
import type { Backup, BackupSummary } from '../lib/local/backup';
import { findLatestBackup } from '../lib/local/backup-folder-sync';
import { authStorage as storage } from '../lib/storage';
import { FolderOffer } from './folder-offer';
import {
  Banner,
  Card,
  GhostButton,
  Meta,
  PrimaryButton,
  SecondaryButton,
} from './ui';

const NUDGE_KEY = 'goodheart.backup-nudge.v1';

type Pending = {
  backup: Backup;
  summary: BackupSummary;
  folder: BackupFolderState;
};

/**
 * Today's backup prompts, Android only: after a reinstall, an offer to
 * restore from the backup folder; on the first day all five are prayed, a
 * one-time offer to choose a folder.
 */
export function BackupPrompts() {
  const { streaks, journey, refresh } = useDay();
  const [empty, setEmpty] = useState(false);
  const [hasFolder, setHasFolder] = useState(true);
  const [nudged, setNudged] = useState(
    () => storage.getItem(NUDGE_KEY) === '1',
  );
  const [pending, setPending] = useState<Pending | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [offer, setOffer] = useState<Extract<
    AdoptResult,
    { kind: 'offer' }
  > | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void checkEmptyInstall().then(setEmpty);
    void readFolderState().then((state) => setHasFolder(state !== null));
  }, []);

  if (Platform.OS !== 'android') return null;

  const nothingLogged = (journey?.lifetimeActiveDays ?? 0) === 0;
  const keptToday = streaks?.fivePrayers.recent?.at(-1)?.state === 'done';

  function closeNudge() {
    storage.setItem(NUDGE_KEY, '1');
    setNudged(true);
  }

  async function onChooseForNudge() {
    const picked = await chooseBackupFolder();
    // Cancelling the picker keeps the nudge; only a choice or "Not now" ends it.
    if (!picked) return;
    closeNudge();
    const result = await adoptBackupFolder(picked);
    if (result.kind === 'offer') setOffer(result);
    else setHasFolder(true);
  }

  async function onPickRestore() {
    setNote(null);
    const picked = await chooseBackupFolder();
    if (!picked) return;
    const found = await findLatestBackup(openSafFolder(picked.uri)).catch(
      () => null,
    );
    if (!found) {
      setNote(copy.restoreOfferNone);
      return;
    }
    setPending({
      backup: found.backup,
      summary: found.summary,
      folder: picked,
    });
  }

  async function onConfirmRestore() {
    if (!pending) return;
    setBusy(true);
    try {
      // Restores first, so the folder's next write holds the restored data.
      await restoreFromFolder(
        {
          ok: true,
          backup: pending.backup,
          summary: pending.summary,
          fileName: '',
        },
        pending.folder,
      );
      setPending(null);
      setEmpty(false);
      setHasFolder(true);
      await refresh();
    } catch {
      setNote(copy.backupImportFailed);
    } finally {
      setBusy(false);
    }
  }

  if (offer)
    return (
      <Card>
        <FolderOffer
          offer={offer}
          title={copy.folderHasBackup}
          onDone={() => {
            setOffer(null);
            setHasFolder(true);
          }}
        />
      </Card>
    );

  if (empty && nothingLogged) {
    const s = pending?.summary;
    return (
      <Card>
        <View style={styles.box}>
          <Meta>{copy.restoreOfferTitle}</Meta>
          {pending ? (
            <>
              <Banner tone="negative">
                {s && s.firstDate && s.lastDate
                  ? copy.backupImportSummary(
                      s.firstDate,
                      s.lastDate,
                      s.dayCount,
                    )
                  : copy.backupImportEmpty}
              </Banner>
              <PrimaryButton
                label={busy ? copy.backupImportBusy : copy.backupImportConfirm}
                busy={busy}
                onPress={() => void onConfirmRestore()}
              />
              <SecondaryButton
                label={copy.backupImportCancel}
                disabled={busy}
                onPress={() => setPending(null)}
              />
            </>
          ) : (
            <GhostButton
              icon="book"
              label={copy.restoreOfferPick}
              onPress={() => void onPickRestore()}
            />
          )}
          {note ? <Meta tone="negative">{note}</Meta> : null}
        </View>
      </Card>
    );
  }

  if (keptToday && !nudged && !hasFolder) {
    return (
      <Card>
        <View style={styles.box}>
          <Meta>{copy.backupNudgeTitle}</Meta>
          <GhostButton
            icon="book"
            label={copy.backupNudgeChoose}
            onPress={() => void onChooseForNudge()}
          />
          <SecondaryButton label={copy.backupNudgeLater} onPress={closeNudge} />
        </View>
      </Card>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  box: { gap: space.sm },
});
