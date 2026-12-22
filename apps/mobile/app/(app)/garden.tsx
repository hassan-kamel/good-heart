import { colors, radius, space, typeScale } from '@good-heart/design-system';
import type { GardenMood, GardenStageId } from '@good-heart/core';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GardenArt, GardenStageChip } from '../../components/garden-art';
import { brandCardGradient } from '../../components/gradient';
import { TAB_BAR_CLEARANCE } from '../../components/tab-bar';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  LoadingBlock,
  PrimaryButton,
  ProgressBar,
  ScreenHeader,
} from '../../components/ui';
import { LocalError, fetchGarden } from '../../lib/local';
import { copy } from '../../lib/copy';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import type { GardenData } from '../../lib/types';
import { textStart } from '../../lib/rtl';

const MOOD_COPY: Record<GardenMood, string> = {
  thriving: copy.gardenMoodThriving,
  calm: copy.gardenMoodCalm,
  wilting: copy.gardenMoodWilting,
  resting: copy.gardenMoodResting,
};

export default function GardenScreen() {
  const { me } = useDay();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [garden, setGarden] = useState<GardenData | null>(null);

  const gardenOn = me?.features?.garden === true;

  const load = useCallback(async () => {
    if (!gardenOn) {
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const data = await fetchGarden();
      setGarden(data);
    } catch (err) {
      if (err instanceof LocalError && err.code === 'feature_disabled') {
        setGarden(null);
      } else {
        setError(err instanceof Error ? err.message : copy.gardenLoadFailed);
      }
    } finally {
      setLoading(false);
    }
  }, [gardenOn]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!gardenOn) {
    return (
      <AppScreen>
        <View style={styles.failed}>
          <Banner tone="muted">{copy.gardenLoadFailed}</Banner>
          <PrimaryButton
            label={copy.backToToday}
            onPress={() => router.replace('/(app)/today')}
          />
        </View>
      </AppScreen>
    );
  }

  if (loading && !garden) {
    return <LoadingBlock label={copy.loading} />;
  }

  if (!garden) {
    return (
      <AppScreen>
        <View style={styles.failed}>
          <Banner tone="negative">{error ?? copy.gardenLoadFailed}</Banner>
          <PrimaryButton
            label={copy.retry}
            onPress={() => {
              setLoading(true);
              void load();
            }}
          />
        </View>
      </AppScreen>
    );
  }

  const mood = garden.mood as GardenMood;
  const stageId = garden.stageId as GardenStageId;
  const next = garden.stages.find((s) => !s.unlocked);
  const progressToNext = next
    ? Math.min(
        100,
        Math.round(
          (garden.lifetimeActiveDays / Math.max(1, next.minLifetimeDays)) * 100,
        ),
      )
    : 100;

  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: TAB_BAR_CLEARANCE + insets.bottom + space.xxl },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load().finally(() => setRefreshing(false));
            }}
            tintColor={colors.accent}
          />
        }
      >
        <ScreenHeader
          title={copy.garden}
          subtitle={copy.gardenSubtitle}
          onBack={() => router.back()}
        />

        <View style={styles.pad}>
          {error ? <Banner tone="negative">{error}</Banner> : null}

          <Card style={[styles.heroCard, brandCardGradient]}>
            <GardenArt stageId={stageId} mood={mood} size={240} />
            <Text style={styles.stageName}>
              {copy.gardenStageNames[garden.stageId]}
            </Text>
            <Chip tone={moodTone(mood)}>{MOOD_COPY[mood]}</Chip>
            <Text style={styles.meta}>
              {copy.gardenVitality}: {garden.vitality}%
            </Text>
          </Card>

          <Card style={styles.ladder}>
            <Text role="heading" aria-level={2} style={styles.h2}>
              {copy.gardenStages}
            </Text>
            <Text style={styles.meta}>{copy.gardenStagesHint}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.stageRow}
            >
              {garden.stages.map((stage) => (
                <View key={stage.id} style={styles.stageCell}>
                  <GardenStageChip
                    stageId={stage.id as GardenStageId}
                    active={stage.id === garden.stageId}
                    unlocked={stage.unlocked}
                    mood={mood === 'resting' ? 'calm' : mood}
                  />
                  <Text
                    style={[
                      styles.stageLabel,
                      stage.id === garden.stageId && styles.stageLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {copy.gardenStageNames[stage.id]}
                  </Text>
                </View>
              ))}
            </ScrollView>
            {next ? (
              <View style={styles.next}>
                <Text style={styles.meta}>
                  {copy.gardenNextStage(
                    copy.gardenStageNames[next.id],
                    next.minLifetimeDays - garden.lifetimeActiveDays,
                  )}
                </Text>
                <ProgressBar percent={progressToNext} />
              </View>
            ) : (
              <Text style={styles.meta}>{copy.gardenMaxStage}</Text>
            )}
          </Card>

          <View style={styles.stats}>
            <Card style={styles.stat}>
              <Text style={styles.statLabel}>{copy.lifetimeDays}</Text>
              <Text style={styles.statNum}>{garden.lifetimeActiveDays}</Text>
            </Card>
            <Card style={styles.stat}>
              <Text style={styles.statLabel}>{copy.gardenWeekAvg}</Text>
              <Text style={styles.statNum}>{garden.avgDisplayPercent7d}%</Text>
            </Card>
          </View>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function moodTone(mood: GardenMood): 'positive' | 'mute' | 'warn' | 'negative' {
  if (mood === 'thriving') return 'positive';
  if (mood === 'calm') return 'mute';
  if (mood === 'resting') return 'mute';
  return 'warn';
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { gap: space.md },
  pad: { paddingHorizontal: space.lg, gap: space.md },
  lead: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    color: colors.muted,
    ...textStart,
  },
  heroCard: {
    alignItems: 'center',
    gap: space.sm,
    padding: space.lg,
    borderRadius: radius.card,
  },
  stageName: {
    fontFamily: appFonts.display,
    fontSize: typeScale.title,
    color: colors.text,
    textAlign: 'center',
  },
  meta: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    color: colors.muted,
    ...textStart,
  },
  h2: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    color: colors.text,
    ...textStart,
  },
  ladder: {
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.card,
  },
  stageRow: {
    flexDirection: 'row',
    gap: space.sm,
    paddingVertical: space.xs,
  },
  stageCell: {
    width: 56,
    alignItems: 'center',
    gap: 4,
  },
  stageLabel: {
    fontFamily: appFonts.ui,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
  },
  stageLabelActive: {
    fontFamily: appFonts.uiBold,
    color: colors.accent,
  },
  next: { gap: space.xs },
  stats: {
    flexDirection: 'row',
    gap: space.sm,
  },
  stat: {
    flex: 1,
    padding: space.md,
    borderRadius: radius.card,
    gap: space.xs,
  },
  statLabel: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    color: colors.muted,
    ...textStart,
  },
  statNum: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    color: colors.text,
    ...textStart,
  },
  failed: {
    flex: 1,
    justifyContent: 'center',
    padding: space.lg,
    gap: space.md,
  },
});
