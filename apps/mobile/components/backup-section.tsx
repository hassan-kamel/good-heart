import { space } from '@good-heart/design-system';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { pickBackupFile, shareBackupFile } from '../lib/backup-file';
import { copy } from '../lib/copy';
import { requestBackup, useDay } from '../lib/day-store';
import { exportData, restoreData } from '../lib/local';
import type { Backup, BackupSummary } from '../lib/local/backup';
import { BackupFolderCard } from './backup-folder-card';
import {
  Banner,
  GhostButton,
  Meta,
  PrimaryButton,
  SecondaryButton,
} from './ui';

type Pending = { backup: Backup; summary: BackupSummary };

/** Save a copy of every record to a file, or replace them from one. */
export function BackupSection({ onRestored }: { onRestored: () => void }) {
  const { me } = useDay();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const [note, setNote] = useState<{
    tone: 'accent' | 'negative';
    text: string;
  } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  async function onExport() {
    setBusy('export');
    setNote(null);
    try {
      await shareBackupFile(await exportData(), me?.timeZone ?? 'UTC');
      setNote({ tone: 'accent', text: copy.backupExportDone });
    } catch {
      setNote({ tone: 'negative', text: copy.backupExportFailed });
    } finally {
      setBusy(null);
    }
  }

  async function onPick() {
    setNote(null);
    try {
      const parsed = await pickBackupFile();
      if (!parsed) return;
      if (!parsed.ok) {
        setNote({
          tone: 'negative',
          text:
            parsed.reason === 'newer_schema'
              ? copy.backupNewer
              : copy.backupInvalid,
        });
        return;
      }
      setPending({ backup: parsed.backup, summary: parsed.summary });
    } catch {
      setNote({ tone: 'negative', text: copy.backupInvalid });
    }
  }

  async function onConfirm() {
    if (!pending) return;
    setBusy('import');
    try {
      await restoreData(pending.backup);
      requestBackup();
      setPending(null);
      setNote({ tone: 'accent', text: copy.backupImportDone });
      onRestored();
    } catch {
      setNote({ tone: 'negative', text: copy.backupImportFailed });
    } finally {
      setBusy(null);
    }
  }

  const s = pending?.summary;
  return (
    <View style={styles.box}>
      <BackupFolderCard />
      <GhostButton
        icon="checklist"
        label={busy === 'export' ? copy.backupExportBusy : copy.backupSaveNow}
        onPress={() => void onExport()}
      />
      <Meta>{copy.backupExemptionsNote}</Meta>
      {!pending ? (
        <GhostButton
          icon="book"
          label={copy.backupImport}
          onPress={() => void onPick()}
        />
      ) : (
        <View style={styles.box}>
          <Banner tone="negative">
            {s && s.firstDate && s.lastDate
              ? copy.backupImportSummary(s.firstDate, s.lastDate, s.dayCount)
              : copy.backupImportEmpty}
          </Banner>
          <PrimaryButton
            label={
              busy === 'import'
                ? copy.backupImportBusy
                : copy.backupImportConfirm
            }
            busy={busy === 'import'}
            onPress={() => void onConfirm()}
          />
          <SecondaryButton
            label={copy.backupImportCancel}
            disabled={busy === 'import'}
            onPress={() => setPending(null)}
          />
        </View>
      )}
      {note ? <Meta tone={note.tone}>{note.text}</Meta> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.sm },
});
