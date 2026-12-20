import {
  colors,
  elevation,
  radius,
  space,
  typeScale,
} from '@good-heart/design-system';
import { parseRecap, type FardKey } from '@good-heart/core';
import { router } from 'expo-router';
import { useMemo } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy, fardLabels } from '../lib/copy';
import { useDay } from '../lib/day-store';
import { appFonts } from '../lib/fonts';
import { formatPoints } from '../lib/format';
import { setRecapDraft } from '../lib/recap-draft';
import { formatTimer, useVoiceCapture } from '../lib/use-voice';
import { candidatePoints, describeCandidate } from '../lib/voice';
import type { QuranTierPages } from '@good-heart/core';
import { SpeechConsent } from './speech-consent';
import {
  Chip,
  HighlightedText,
  MicButton,
  PrimaryButton,
  SecondaryButton,
} from './ui';
import { VoiceWave } from './voice-ui';

/**
 * Quick check (handoff board 6): Today dims behind an overlay and a bottom
 * sheet captures one prayer by voice, then hands the transcript to review.
 */
export function QuickCheckSheet({
  prayer,
  onClose,
}: {
  prayer: FardKey | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { me } = useDay();
  const voice = useVoiceCapture();
  const name = prayer ? fardLabels[prayer] : '';
  const ctx = {
    jamaahExpected: me?.jamaahExpected ?? true,
    quranTierPages: (me?.quranTier ?? 1) as QuranTierPages,
  };
  const parsed = useMemo(
    () =>
      prayer && voice.text ? parseRecap(voice.text, { focus: prayer }) : null,
    [voice.text, prayer],
  );

  const state = voice.recording
    ? `${copy.recording} · ${formatTimer(voice.seconds)}`
    : voice.text
      ? copy.heardReview
      : copy.tapToTalk;

  function review() {
    if (!prayer || !voice.text.trim()) return;
    onClose();
    setRecapDraft({ text: voice.text.trim(), focus: prayer });
    router.push('/(app)/tally');
  }

  return (
    <Modal
      visible={prayer !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable
          style={styles.overlay}
          accessibilityRole="button"
          accessibilityLabel={copy.close}
          onPress={onClose}
        />
        <View
          role="dialog"
          aria-label={copy.quickCheck}
          style={[styles.sheet, { paddingBottom: insets.bottom + 28 }]}
        >
          <View style={styles.grab} />
          <View style={styles.head}>
            <Text style={styles.title}>
              {copy.quickCheck} · {name}
            </Text>
            <Text style={styles.sub}>{copy.quickCheckHint(name)}</Text>
          </View>

          {voice.available ? (
            <>
              <MicButton
                size={76}
                recording={voice.recording}
                onPress={voice.toggle}
                label={
                  voice.recording ? copy.stopRecording : copy.startRecording
                }
              />
              <VoiceWave bars={12} live={voice.recording} maxHeight={34} />
              <Text
                style={[styles.state, voice.recording && styles.stateLive]}
                accessibilityLiveRegion="polite"
              >
                {state}
              </Text>
            </>
          ) : (
            <TextInput
              value={voice.text}
              onChangeText={voice.setText}
              placeholder={copy.typePlaceholder}
              placeholderTextColor={colors.placeholder}
              accessibilityLabel={copy.typeInstead}
              multiline
              textAlign="right"
              style={styles.input}
            />
          )}
          {voice.error ? <Text style={styles.error}>{voice.error}</Text> : null}

          {voice.available && parsed && voice.text ? (
            <>
              <View style={styles.transcript}>
                <HighlightedText
                  text={voice.text}
                  highlights={parsed.highlights}
                />
              </View>
              <View style={styles.chips}>
                {parsed.candidates.map((c) => {
                  const view = describeCandidate(c, voice.text);
                  const points = candidatePoints(c, ctx);
                  return (
                    <Chip
                      key={c.act}
                      tone={view.negative ? 'negative' : 'positive'}
                    >
                      {view.title} {points ? formatPoints(points) : ''}
                    </Chip>
                  );
                })}
              </View>
            </>
          ) : null}

          <View style={styles.btns}>
            <View style={styles.cancel}>
              <SecondaryButton label={copy.cancel} onPress={onClose} />
            </View>
            <View style={styles.go}>
              <PrimaryButton
                label={copy.reviewEntry}
                disabled={!voice.text.trim() || voice.recording}
                onPress={review}
              />
            </View>
          </View>
        </View>
        <SpeechConsent
          visible={voice.askConsent}
          onAccept={voice.acceptConsent}
          onDecline={voice.declineConsent}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  overlay: {
    backgroundColor: colors.overlay,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  sheet: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    boxShadow: elevation.raised,
    gap: 14,
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  grab: {
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    height: 5,
    marginBottom: 6,
    width: 40,
  },
  head: { alignSelf: 'stretch' },
  title: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    textAlign: 'center',
  },
  sub: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    textAlign: 'center',
  },
  state: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    fontVariant: ['tabular-nums'],
  },
  stateLive: { color: colors.negative },
  input: {
    alignSelf: 'stretch',
    backgroundColor: colors.borderSoft,
    borderRadius: radius.tile,
    color: colors.text,
    fontFamily: appFonts.ui,
    fontSize: 15,
    minHeight: 96,
    padding: 14,
    textAlignVertical: 'top',
    writingDirection: 'rtl',
  },
  error: {
    color: colors.negative,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    textAlign: 'center',
  },
  transcript: {
    alignSelf: 'stretch',
    backgroundColor: colors.borderSoft,
    borderRadius: radius.tile,
    paddingHorizontal: 14,
    paddingVertical: space.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  btns: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancel: { flex: 1 },
  go: { flex: 1.6 },
});
