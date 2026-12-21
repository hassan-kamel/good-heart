import { space } from '@good-heart/design-system';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { copy } from '../lib/copy';
import { useDay } from '../lib/day-store';
import {
  keepFolder,
  restoreFromFolder,
  type AdoptResult,
} from '../lib/folder-adopt';
import { Banner, Meta, PrimaryButton, SecondaryButton } from './ui';

type Offer = Extract<AdoptResult, { kind: 'offer' }>;

/**
 * A folder already holds a backup: restore it, or (explicitly) replace it
 * with this phone's data. Nothing is written before the person chooses.
 */
export function FolderOffer({
  offer,
  title,
  onDone,
}: {
  offer: Offer;
  title: string;
  onDone: () => void;
}) {
  const { refresh } = useDay();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const s = offer.found.summary;

  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    try {
      await fn();
      await refresh();
      onDone();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <Meta>{title}</Meta>
      <Banner tone="negative">
        {s.firstDate && s.lastDate
          ? copy.backupImportSummary(s.firstDate, s.lastDate, s.dayCount)
          : copy.backupImportEmpty}
      </Banner>
      <PrimaryButton
        label={busy ? copy.backupImportBusy : copy.folderRestoreIt}
        busy={busy}
        onPress={() =>
          void act(() => restoreFromFolder(offer.found, offer.folder))
        }
      />
      <SecondaryButton
        label={copy.folderKeepPhone}
        disabled={busy}
        onPress={() => void act(() => keepFolder(offer.folder))}
      />
      {failed ? <Meta tone="negative">{copy.backupImportFailed}</Meta> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.sm },
});
