import { colors, elevation, space, typeScale } from '@good-heart/design-system';
import {
  FARD_KEYS,
  REVIEW_CONFIDENCE,
  candidatesToItems,
  computeScore,
  parseRecap,
  type QuranTierPages,
} from '@good-heart/core';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/icons';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  GhostButton,
  HighlightedText,
  LoadingBlock,
  Note,
  PrimaryButton,
  ScreenHeader,
} from '../../components/ui';
import { copy } from '../../lib/copy';
import { mergeItems } from '../../lib/day-model';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import { formatPoints } from '../../lib/format';
import { clearRecapDraft, getRecapDraft } from '../../lib/recap-draft';
import { candidatePoints, describeCandidate } from '../../lib/voice';

/**
 * Review (handoff board 8): what was said, what the on-device parser
 * extracted, and the points it adds. Approving writes through the ordinary
 * day-items endpoint; nothing about the recording is uploaded.
 */
export default function TallyScreen() {
  // Transcript stays in memory - never via /tally?text= (history / logs).
  const [draft] = useState(() => getRecapDraft());
  const text = draft?.text ?? '';
  const focus =
    draft?.focus && FARD_KEYS.includes(draft.focus) ? draft.focus : undefined;
  const { day, me, loading, save, pendingCount, rejectedCount } = useDay();
  const insets = useSafeAreaInsets();
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const voiceOn = me?.features?.voice === true;

  const parsed = useMemo(
    () => (text ? parseRecap(text, focus ? { focus } : {}) : null),
    [text, focus],
  );

  if (loading && !day) return <LoadingBlock label={copy.loading} />;

  const ctx = {
    jamaahExpected: me?.jamaahExpected ?? true,
    quranTierPages: (me?.quranTier ?? 1) as QuranTierPages,
  };
  const back = () =>
    router.canGoBack() ? router.back() : router.navigate('/(app)/today');

  if (me && !voiceOn) {
    return (
      <AppScreen>
        <ScreenHeader
          title={copy.reviewTitle}
          onBack={() => router.replace('/(app)/today')}
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          <Banner icon="info">{copy.voiceCutOff}</Banner>
          <PrimaryButton
            label={copy.logManually}
            onPress={() => router.replace('/(app)/manual-check')}
          />
        </View>
      </AppScreen>
    );
  }

  if (!parsed || !day) {
    return (
      <AppScreen>
        <ScreenHeader
          title={copy.reviewTitle}
          onBack={back}
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          <Card style={styles.empty}>
            <Icon name="mic" size={28} color={colors.accent} />
            <Text style={styles.bold}>{copy.nothingToReview}</Text>
            <Text style={styles.metaCenter}>{copy.nothingToReviewBody}</Text>
            <PrimaryButton
              label={copy.startVoice}
              onPress={() => router.replace('/(app)/record')}
            />
            <GhostButton
              block
              label={copy.manualInstead}
              onPress={() => router.replace('/(app)/manual-check')}
            />
          </Card>
        </View>
      </AppScreen>
    );
  }

  const kept = parsed.candidates.filter((c) => !excluded.has(c.act));
  const patch = candidatesToItems(kept);
  const merged = mergeItems(day.items, patch);
  const after = computeScore(merged, ctx).total;
  const delta = after - day.total;
  const locked = Boolean(day.lockedAt);

  async function approve() {
    setSaving(true);
    setError(null);
    try {
      await save(patch);
      clearRecapDraft();
      router.replace('/(app)/scorecard');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  const footer = (
    <View
      style={[styles.totalBar, { paddingBottom: Math.max(insets.bottom, 22) }]}
    >
      <View style={styles.between}>
        <Text style={styles.meta}>{copy.entryTotal}</Text>
        <Text
          style={[styles.big, delta < 0 && styles.neg]}
          accessibilityLiveRegion="polite"
        >
          {formatPoints(delta)}
        </Text>
      </View>
      <PrimaryButton
        label={copy.approveEntry}
        busy={saving}
        disabled={kept.length === 0 || locked}
        onPress={() => {
          void approve();
        }}
      />
    </View>
  );

  return (
    <AppScreen footer={footer}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ScreenHeader
          title={copy.reviewTitle}
          subtitle={focus ? copy.quickCheck : copy.voiceRecap}
          onBack={back}
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          {locked ? <Banner icon="lock">{copy.dayLocked}</Banner> : null}
          {rejectedCount > 0 ? (
            <Banner tone="negative" icon="lock">
              {copy.dayLockedRejected}
            </Banner>
          ) : null}
          {pendingCount > 0 && rejectedCount === 0 ? (
            <Banner tone="accent" icon="clock">
              {copy.offlinePending(pendingCount)}
            </Banner>
          ) : null}
          {error ? <Banner tone="negative">{error}</Banner> : null}

          <Card>
            <View style={styles.between}>
              <Text role="heading" aria-level={2} style={styles.h2}>
                {copy.whatYouSaid}
              </Text>
              <Chip tone="mute">{copy.transcriptTag}</Chip>
            </View>
            <HighlightedText
              text={text}
              highlights={parsed.highlights}
              style={styles.transcript}
            />
          </Card>

          <View style={styles.secTitle}>
            <Text role="heading" aria-level={2} style={styles.h2}>
              {copy.extracted}
            </Text>
            <Text style={styles.meta}>{copy.actsCount(kept.length)}</Text>
          </View>

          {parsed.candidates.length === 0 ? (
            <Banner icon="info">{copy.nothingUnderstood}</Banner>
          ) : (
            <Text style={styles.meta}>{copy.tapToExclude}</Text>
          )}

          {parsed.candidates.map((candidate) => {
            const view = describeCandidate(candidate, text);
            const points = candidatePoints(candidate, ctx);
            const off = excluded.has(candidate.act);
            const unsure = candidate.confidence < REVIEW_CONFIDENCE;
            return (
              <Pressable
                key={candidate.act}
                role="checkbox"
                aria-checked={!off}
                accessibilityState={{ checked: !off }}
                accessibilityLabel={`${view.title}، ${formatPoints(points)}`}
                onPress={() => {
                  const next = new Set(excluded);
                  if (off) next.delete(candidate.act);
                  else next.add(candidate.act);
                  setExcluded(next);
                }}
                style={[
                  styles.action,
                  view.negative && styles.actionNeg,
                  off && styles.actionOff,
                ]}
              >
                <View
                  style={[
                    styles.actionIcon,
                    view.negative && styles.actionIconNeg,
                  ]}
                >
                  <Icon
                    name={view.icon}
                    size={18}
                    color={view.negative ? colors.negative : colors.accent}
                    strokeWidth={2.2}
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.actionTitle}>{view.title}</Text>
                  <Text style={styles.actionSub}>{view.sub}</Text>
                </View>
                {off ? (
                  <Chip tone="mute">{copy.excluded}</Chip>
                ) : unsure ? (
                  <Chip tone="warn">{copy.checkThis}</Chip>
                ) : null}
                {points !== 0 ? (
                  <Chip tone={points < 0 ? 'negative' : 'positive'}>
                    {formatPoints(points)}
                  </Chip>
                ) : null}
              </Pressable>
            );
          })}

          {kept.length > 0 ? (
            <Note>
              {copy.joinsTotal(formatPoints(delta), day.total, after)}
            </Note>
          ) : null}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: space.xl },
  pad: { gap: space.md, paddingHorizontal: 20 },
  flex: { flex: 1, minWidth: 0 },
  between: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  h2: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    textAlign: 'right',
  },
  secTitle: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space.sm,
  },
  meta: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  metaCenter: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    textAlign: 'center',
  },
  bold: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    textAlign: 'center',
  },
  empty: { alignItems: 'center', gap: space.md },
  transcript: { marginTop: space.sm },
  action: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    boxShadow: elevation.card,
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
  },
  actionNeg: {
    backgroundColor: colors.negativeTint,
    borderColor: colors.negativeLineSoft,
  },
  actionOff: { opacity: 0.5 },
  actionIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  actionIconNeg: { backgroundColor: colors.negativeSoft },
  actionTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    textAlign: 'right',
  },
  actionSub: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    textAlign: 'right',
  },
  totalBar: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderTopWidth: 1,
    boxShadow: elevation.bottomBar,
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  big: {
    color: colors.accent,
    fontFamily: appFonts.display,
    fontSize: typeScale.title,
    fontVariant: ['tabular-nums'],
  },
  neg: { color: colors.negative },
});
