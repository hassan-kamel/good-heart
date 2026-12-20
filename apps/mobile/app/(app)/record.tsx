import {
  colors,
  elevation,
  radius,
  space,
  typeScale,
} from '@good-heart/design-system';
import { parseRecap } from '@good-heart/core';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpeechConsent } from '../../components/speech-consent';
import {
  AppScreen,
  Banner,
  Card,
  GhostButton,
  HighlightedText,
  LoadingBlock,
  MicButton,
  PrimaryButton,
  ScreenHeader,
} from '../../components/ui';
import { MicHalos, VoiceWave } from '../../components/voice-ui';
import { copy } from '../../lib/copy';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import { setRecapDraft } from '../../lib/recap-draft';
import { formatTimer, useVoiceCapture } from '../../lib/use-voice';

const HALO = 200;

/** Voice recap «ملخص اليوم» (handoff board 7): speak, then review. */
export default function RecordScreen() {
  const insets = useSafeAreaInsets();
  const { me, loading } = useDay();
  const voiceOn = me?.features?.voice === true;
  const voice = useVoiceCapture();
  const [typing, setTyping] = useState(!voice.available);
  // Hooks must stay above the voice/loading gates: cold /record used to
  // crash with React #310 when useMemo ran only after me.features loaded.
  const parsed = useMemo(
    () => (voice.text ? parseRecap(voice.text) : null),
    [voice.text],
  );

  if (loading && !me) {
    return <LoadingBlock label={copy.loading} />;
  }

  if (!voiceOn) {
    return (
      <AppScreen>
        <ScreenHeader
          title={copy.voiceRecap}
          onBack={() => router.replace('/(app)/today')}
          backLabel={copy.back}
        />
        <View style={{ gap: 16, paddingHorizontal: 20 }}>
          <Banner icon="info">{copy.voiceCutOff}</Banner>
          <PrimaryButton
            label={copy.logManually}
            onPress={() => router.replace('/(app)/manual-check')}
          />
        </View>
      </AppScreen>
    );
  }

  const state = voice.recording
    ? copy.listening
    : voice.seconds > 0
      ? copy.pausedTapToContinue
      : copy.tapMicToStart;

  function finish() {
    const text = voice.text.trim();
    if (!text) return;
    setRecapDraft({ text });
    router.push('/(app)/tally');
  }

  const footer = (
    <View style={[styles.cta, { paddingBottom: Math.max(insets.bottom, 22) }]}>
      <PrimaryButton
        label={copy.finishRecording}
        disabled={!voice.text.trim() || voice.recording}
        onPress={finish}
      />
    </View>
  );

  return (
    <AppScreen footer={footer}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={copy.voiceRecap}
          subtitle={copy.recapSubtitle}
          onBack={() =>
            router.canGoBack() ? router.back() : router.navigate('/(app)/today')
          }
          backLabel={copy.back}
        />

        {voice.available ? (
          <View style={styles.hero}>
            <VoiceWave bars={24} live={voice.recording} maxHeight={42} />
            <View style={styles.micWrap}>
              <MicHalos live={voice.recording} size={HALO} />
              <MicButton
                size={112}
                recording={voice.recording}
                onPress={voice.toggle}
                label={
                  voice.recording ? copy.stopRecording : copy.startRecording
                }
              />
            </View>
            <Text
              style={styles.timer}
              accessibilityLabel={formatTimer(voice.seconds)}
            >
              {formatTimer(voice.seconds)}
            </Text>
            <Text style={styles.state} accessibilityLiveRegion="polite">
              {state}
            </Text>
          </View>
        ) : null}

        <View style={styles.pad}>
          {voice.error ? <Banner tone="negative">{voice.error}</Banner> : null}
          {!voice.available ? (
            <Banner icon="info">{copy.speechUnavailable}</Banner>
          ) : null}

          {voice.available && parsed && voice.text ? (
            <View style={styles.line}>
              <HighlightedText
                text={voice.text}
                highlights={parsed.highlights}
              />
            </View>
          ) : null}

          {voice.available && !typing ? (
            <GhostButton
              icon="hand"
              label={copy.typeInstead}
              onPress={() => setTyping(true)}
            />
          ) : null}
          {typing ? (
            <View style={styles.typeBox}>
              <Text style={styles.typeLabel}>{copy.typeInstead}</Text>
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
            </View>
          ) : null}

          <Card>
            <Text style={styles.bold}>{copy.whatToSay}</Text>
            <Text style={styles.hint}>{copy.whatToSayBody}</Text>
          </Card>
        </View>
      </ScrollView>
      <SpeechConsent
        visible={voice.askConsent}
        onAccept={voice.acceptConsent}
        onDecline={voice.declineConsent}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: space.xl },
  hero: {
    alignItems: 'center',
    gap: 14,
    paddingBottom: space.sm,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  micWrap: {
    alignItems: 'center',
    height: HALO,
    justifyContent: 'center',
    width: HALO,
  },
  timer: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: typeScale.display,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.display * 1.1,
  },
  state: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
  },
  pad: { gap: space.md, paddingHorizontal: 20, paddingTop: space.md },
  line: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: 10,
  },
  typeBox: { gap: 6 },
  typeLabel: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.input,
    borderWidth: 1,
    color: colors.text,
    fontFamily: appFonts.ui,
    fontSize: 15,
    lineHeight: 15 * 1.7,
    minHeight: 120,
    padding: 14,
    textAlignVertical: 'top',
    writingDirection: 'rtl',
  },
  bold: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    textAlign: 'right',
  },
  hint: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    marginTop: 4,
    textAlign: 'right',
  },
  cta: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderTopWidth: 1,
    boxShadow: elevation.bottomBar,
    paddingHorizontal: 20,
    paddingTop: space.md,
  },
});
