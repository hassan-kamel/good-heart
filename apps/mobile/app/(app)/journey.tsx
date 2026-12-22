import { colors, space, typeScale } from '@good-heart/design-system';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MilestoneProgress } from '../../components/gamification';
import {
  AppScreen,
  Banner,
  Body,
  Card,
  LoadingBlock,
  Meta,
  PrimaryButton,
  ProgressBar,
  ScreenHeader,
} from '../../components/ui';
import { copy } from '../../lib/copy';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import { groupedNumber, progressLabel } from '../../lib/format';
import type { JourneyData } from '../../lib/types';
import { textStart, textEnd } from '../../lib/rtl';

const TRACKS = [
  { key: 'prayer', label: copy.trackPrayer },
  { key: 'quran', label: copy.trackQuran },
  { key: 'remembrance', label: copy.trackRemembrance },
] as const;

export default function JourneyScreen() {
  const { journey, loading, error, refresh } = useDay();

  if (loading && !journey) return <LoadingBlock label={copy.loading} />;

  if (!journey) {
    return (
      <AppScreen>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader
            title={copy.journey}
            onBack={() =>
              router.canGoBack()
                ? router.back()
                : router.navigate('/(app)/profile')
            }
            backLabel={copy.back}
          />
          <View style={styles.pad}>
            <Banner tone="negative">{error ?? copy.loadFailed}</Banner>
            <PrimaryButton
              label={copy.retry}
              onPress={() => {
                void refresh();
              }}
            />
          </View>
        </ScrollView>
      </AppScreen>
    );
  }

  const empty = journey.totalXp <= 0;
  const progress = levelProgress(journey);

  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <ScreenHeader
          title={copy.journey}
          onBack={() =>
            router.canGoBack()
              ? router.back()
              : router.navigate('/(app)/profile')
          }
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          <Card style={styles.card}>
            <Text style={styles.stage}>
              {copy.journeyStages[journey.stageId]}
            </Text>
            <Text style={styles.level}>
              {copy.level} {journey.level}
            </Text>
            <Meta>
              {copy.steps}: {groupedNumber(journey.totalXp)}
            </Meta>
            <Meta>
              {copy.lifetimeDays}: {journey.lifetimeActiveDays}
            </Meta>

            <View style={styles.progress}>
              <MilestoneProgress
                current={progress.current}
                target={progress.target}
                label={copy.stepsToNext(journey.xpToNext.remaining)}
                showPercent
              />
            </View>

            {empty ? (
              <View style={styles.empty}>
                <Body tone="muted">{copy.journeyEmpty}</Body>
                <Meta>{copy.journeyEmptyBody}</Meta>
              </View>
            ) : null}
          </Card>

          <Card style={styles.tracks}>
            {TRACKS.map((track, index) => {
              const row = journey.tracks[track.key];
              return (
                <View
                  key={track.key}
                  style={[styles.trackRow, index > 0 && styles.trackDivider]}
                >
                  <View style={styles.trackHead}>
                    <Text style={styles.trackLabel}>{track.label}</Text>
                    <Text style={[styles.trackMeta, textEnd()]}>
                      {copy.trackLevel(row.level)} · {groupedNumber(row.xp)}{' '}
                      {copy.steps}
                    </Text>
                  </View>
                  <ProgressBar
                    percent={trackFillPercent(row.level)}
                    height={6}
                    tone="gradient"
                    label={`${track.label} ${progressLabel(row.level, row.level + 1)}`}
                  />
                </View>
              );
            })}
          </Card>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function levelProgress(journey: JourneyData): {
  current: number;
  target: number;
} {
  const { currentThreshold, nextThreshold, remaining } = journey.xpToNext;
  const span = Math.max(1, nextThreshold - currentThreshold);
  if (remaining <= 0 && journey.totalXp >= nextThreshold) {
    return { current: span, target: span };
  }
  const earned = Math.min(span, Math.max(0, span - remaining));
  return { current: earned, target: span };
}

/** Soft visual fill from track level (1–10+); not a hard XP curve. */
function trackFillPercent(level: number): number {
  return Math.max(3, Math.min(100, level * 12));
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: space.xxl, paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 18 },
  card: { gap: space.sm },
  stage: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    ...textStart,
  },
  level: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: typeScale.title,
    ...textStart,
  },
  progress: { marginTop: space.sm },
  empty: { gap: 4, marginTop: space.sm },
  tracks: { gap: 0, paddingVertical: space.sm },
  trackRow: { gap: 6, paddingVertical: space.md },
  trackDivider: { borderColor: colors.borderSoft, borderTopWidth: 1 },
  trackHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  trackLabel: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    ...textStart,
  },
  trackMeta: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
  },
});
