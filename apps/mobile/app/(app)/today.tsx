import { colors, radius, space, typeScale } from '@good-heart/design-system';
import {
  FARD_KEYS,
  isPrayed,
  QURAN_TIER_PAGES,
  type FardKey,
  type FardStatus,
} from '@good-heart/core';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FlameTile,
  StreakPill,
  StreakWeek,
} from '../../components/gamification';
import { BackupPrompts } from '../../components/backup-prompts';
import { LeafGlyph } from '../../components/brand';
import { brandCardGradient } from '../../components/gradient';
import { Icon, type IconName } from '../../components/icons';
import { Breathe, Enter, useCountUp } from '../../components/motion';
import { PrayerCard } from '../../components/prayer-card';
import { PrayerTimesCard } from '../../components/prayer-times-card';
import { QuickCheckSheet } from '../../components/quick-check-sheet';
import { TAB_BAR_CLEARANCE } from '../../components/tab-bar';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  IconButton,
  LoadingBlock,
  MicButton,
  PrimaryButton,
  ProgressBar,
  ScreenHeader,
} from '../../components/ui';
import { hijriLong } from '../../lib/hijri';
import { useLocale } from '../../lib/i18n/locale-context';
import type { JourneyData } from '../../lib/types';
import { copy } from '../../lib/copy';
import { prayerView, prayersPoints } from '../../lib/day-model';
import { useDay } from '../../lib/day-store';
import { heroLine } from '../../lib/hero';
import { authStorage } from '../../lib/storage';
import { weekFrom } from '../../lib/streaks';
import { appFonts } from '../../lib/fonts';
import {
  formatPoints,
  gregorian,
  groupedNumber,
  weekday,
} from '../../lib/format';
import { textStart } from '../../lib/rtl';

const FIRST_HINT_KEY = 'goodheart.first-hint-dismissed.v1';

export default function TodayScreen() {
  const {
    day,
    me,
    streaks,
    journey,
    yesterday,
    loading,
    error,
    lastSave,
    refresh,
    save,
    clearLastSave,
  } = useDay();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<FardKey | null>('fajr');
  const [busyKey, setBusyKey] = useState<FardKey | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [quick, setQuick] = useState<FardKey | null>(null);
  const [hintDismissed, setHintDismissed] = useState(
    () => authStorage.getItem(FIRST_HINT_KEY) === '1',
  );
  const dismissHint = () => {
    authStorage.setItem(FIRST_HINT_KEY, '1');
    setHintDismissed(true);
  };
  const { locale } = useLocale();
  // The hero is the five-prayers streak: all five prayed, alone or late.
  const fiveNow = streaks?.fivePrayers;
  const keptNow = fiveNow?.recent?.at(-1)?.state === 'done';
  const shownStreak = useCountUp(fiveNow?.current ?? 0);
  const shownSoFar = useCountUp(
    day ? prayersPoints(day.items, me?.jamaahExpected ?? true) : 0,
  );

  useEffect(() => {
    if (!lastSave) return;
    const timer = setTimeout(() => clearLastSave(), 6000);
    return () => clearTimeout(timer);
  }, [lastSave, clearLastSave]);

  if (loading && !day) {
    return <LoadingBlock label={copy.loading} />;
  }

  if (!day) {
    return (
      <AppScreen>
        <View style={styles.failed}>
          <Banner tone="negative">{error ?? copy.loadFailed}</Banner>
          <PrimaryButton
            label={copy.retry}
            onPress={() => {
              void refresh();
            }}
          />
        </View>
      </AppScreen>
    );
  }

  const locked = Boolean(day.lockedAt);
  const voiceOn = me?.features?.voice === true;
  const jamaahExpected = me?.jamaahExpected ?? true;
  const tierPages = me?.quranTier ?? QURAN_TIER_PAGES[0];
  const tierLevel = Math.max(
    1,
    QURAN_TIER_PAGES.indexOf(tierPages as (typeof QURAN_TIER_PAGES)[number]) +
      1,
  );
  const fiveStreak = fiveNow?.current ?? 0;
  const keptToday = keptNow;
  const week = weekFrom(fiveNow);
  const perfectCount = streaks?.perfectDay.current ?? 0;
  const prayedToday = FARD_KEYS.filter((key) =>
    isPrayed(day.items.fard?.[key]),
  ).length;
  const hero = heroLine({
    prayedToday,
    todayStatus: fiveNow?.todayStatus ?? (keptToday ? 'done' : 'open'),
    current: fiveStreak,
  });
  const heroText =
    hero.kind === 'kept'
      ? copy.heroKept(hero.day)
      : hero.kind === 'keepGoing'
        ? copy.heroKeepGoing(hero.day)
        : hero.kind === 'rest'
          ? copy.heroRest
          : hero.kind === 'broken'
            ? copy.heroBroken
            : copy.heroProgress(hero.prayed);
  // Nothing logged on any day yet: the very first visit.
  const firstDay = (journey?.lifetimeActiveDays ?? 0) === 0;
  const noPrayersYet =
    !locked && FARD_KEYS.every((key) => !day.items.fard?.[key]);
  const saveFeedback = lastSave
    ? lastSave.levelUp
      ? copy.levelUpBanner(lastSave.levelUp.from, lastSave.levelUp.to)
      : lastSave.xpDelta > 0
        ? copy.xpEarned(lastSave.xpDelta)
        : null
    : null;

  async function quickSet(key: FardKey, status: FardStatus | null) {
    setBusyKey(key);
    setSaveError(null);
    try {
      await save({ fard: { [key]: status } });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : copy.saveFailed);
    } finally {
      setBusyKey(null);
    }
  }

  const goManual = () => router.navigate('/(app)/manual-check');
  const goProfile = () => router.navigate('/(app)/profile');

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
              void refresh().finally(() => setRefreshing(false));
            }}
            tintColor={colors.accent}
          />
        }
      >
        <ScreenHeader
          eyebrow={`${weekday(day.date)} · ${hijriLong(day.date, locale)}`}
          title={copy.today}
          subtitle={gregorian(day.date)}
          trailing={
            <IconButton
              icon="profile"
              label={copy.profile}
              onPress={goProfile}
            />
          }
        />

        <View style={styles.pad}>
          {saveError ? <Banner tone="negative">{saveError}</Banner> : null}

          <Enter index={0}>
            <Card
              onPress={goProfile}
              accessibilityLabel={`${copy.fivePrayers}${copy.comma}${copy.daysCount(fiveStreak)}${copy.comma}${heroText}`}
              style={[styles.flameCard, brandCardGradient]}
            >
              <View style={styles.skRow}>
                <Breathe active={!keptToday && !locked}>
                  <FlameTile />
                </Breathe>
                <View style={styles.flex}>
                  <Text style={styles.kLabel}>{copy.fivePrayers}</Text>
                  <Text style={styles.meta}>{heroText}</Text>
                </View>
                <StreakPill
                  count={shownStreak}
                  unit={copy.dayUnit(fiveStreak)}
                />
              </View>
              {week.length > 0 ? <StreakWeek days={week} /> : null}
            </Card>
          </Enter>

          <View style={styles.secTitle}>
            <Text role="heading" aria-level={2} style={styles.h2}>
              {copy.prayers}
            </Text>
            <Text style={styles.meta}>
              {formatPoints(shownSoFar)} {copy.soFar}
            </Text>
          </View>
          <View style={styles.lockLine}>
            <Icon
              name={locked ? 'lock' : 'clock'}
              size={14}
              color={colors.muted}
            />
            <Text style={styles.metaInline}>
              {locked ? copy.dayLocked : copy.closesAtMidnight}
            </Text>
          </View>
          {saveFeedback ? (
            <Banner tone="accent" icon="sparkle">
              {saveFeedback}
            </Banner>
          ) : null}
          <BackupPrompts />
          {noPrayersYet && firstDay && !hintDismissed ? (
            <Banner
              tone="accent"
              icon="sparkle"
              onDismiss={dismissHint}
              dismissLabel={copy.close}
            >
              {copy.firstDayHint}
            </Banner>
          ) : noPrayersYet ? (
            <Banner tone="muted">{copy.openDayHint}</Banner>
          ) : null}
          {FARD_KEYS.map((key, i) => (
            <Enter key={key} index={i + 1}>
              <PrayerCard
                prayer={prayerView(day.items, key, jamaahExpected)}
                open={open === key}
                onToggle={() => setOpen(open === key ? null : key)}
                onQuickSet={(status) => {
                  void quickSet(key, status);
                }}
                onEdit={goManual}
                {...(voiceOn ? { onVoice: () => setQuick(key) } : {})}
                busy={busyKey === key}
                locked={locked}
              />
            </Enter>
          ))}

          {!locked && voiceOn ? (
            <Card style={[styles.recap, brandCardGradient]}>
              <MicButton
                size={56}
                label={copy.startRecap}
                onPress={() => router.navigate('/(app)/record')}
              />
              <View style={styles.flex}>
                <Text style={styles.bold}>{copy.voiceRecap}</Text>
                <Text style={styles.meta}>{copy.recapCardBody}</Text>
              </View>
            </Card>
          ) : locked ? (
            <PrimaryButton
              label={copy.scorecard}
              onPress={() => router.push('/(app)/scorecard')}
            />
          ) : (
            <PrimaryButton label={copy.logManually} onPress={goManual} />
          )}

          <View style={styles.secTitle}>
            <Text role="heading" aria-level={2} style={styles.h2}>
              {copy.progressSection}
            </Text>
          </View>

          {journey ? (
            <ProgressTile
              wide
              icon="chart"
              label={copy.journey}
              value={`${copy.level} ${journey.level} · ${copy.journeyStages[journey.stageId]}`}
              sub={`${groupedNumber(journey.totalXp)} ${copy.steps}`}
              progress={journeyProgress(journey)}
              onPress={() => router.push('/(app)/journey')}
            />
          ) : null}
          <View style={styles.grid2}>
            <ProgressTile
              icon="trophy"
              label={copy.perfectDayStreak}
              value={`${perfectCount} ${copy.dayUnit(perfectCount)}`}
              onPress={() => router.push('/(app)/history')}
            />
            <ProgressTile
              icon="book"
              label={copy.quranLevel}
              value={`${copy.level} ${tierLevel}`}
              sub={copy.daysCount(streaks?.quranTier.current ?? 0)}
              onPress={goProfile}
            />
          </View>
          {me?.features?.quests || me?.features?.garden ? (
            <View style={styles.grid2}>
              {me?.features?.quests ? (
                <ProgressTile
                  icon="star"
                  label={copy.questsEntry}
                  value={copy.questsEntrySub}
                  onPress={() => router.push('/(app)/quests')}
                />
              ) : null}
              {me?.features?.garden ? (
                <ProgressTile
                  icon="leaf"
                  label={copy.gardenEntry}
                  value={copy.gardenEntrySub}
                  onPress={() => router.push('/(app)/garden')}
                />
              ) : null}
            </View>
          ) : null}

          {yesterday ? (
            <Card
              style={styles.yCard}
              onPress={() => router.push('/(app)/history')}
              accessibilityLabel={`${copy.yesterday}${copy.comma}${yesterday.total} ${copy.pointsUnit}`}
            >
              <View>
                <Text style={styles.bold}>{copy.yesterday}</Text>
                <Text style={styles.meta}>
                  {weekday(yesterday.date)} · {yesterday.percent}%
                </Text>
              </View>
              <Chip tone={yesterday.total < 0 ? 'negative' : 'positive'}>
                {groupedNumber(yesterday.total)} {copy.pointsUnit}
              </Chip>
            </Card>
          ) : null}

          <PrayerTimesCard date={day.date} />
        </View>
      </ScrollView>
      {voiceOn ? (
        <QuickCheckSheet
          key={quick ?? 'closed'}
          prayer={quick}
          onClose={() => setQuick(null)}
        />
      ) : null}
    </AppScreen>
  );
}

function journeyProgress(j: JourneyData): number {
  const span = j.xpToNext.nextThreshold - j.xpToNext.currentThreshold;
  if (span <= 0) return 1;
  return Math.min(
    1,
    Math.max(0, (j.totalXp - j.xpToNext.currentThreshold) / span),
  );
}

/** Compact tile for the progress grid: icon, label, value, optional bar. */
function ProgressTile({
  icon,
  label,
  value,
  sub,
  progress,
  wide,
  onPress,
}: {
  icon: IconName | 'leaf';
  label: string;
  value: string;
  sub?: string;
  progress?: number;
  wide?: boolean;
  onPress: () => void;
}) {
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${label}${copy.comma}${value}${sub ? `${copy.comma}${sub}` : ''}`}
      style={[styles.tile, wide ? styles.tileWide : styles.tileHalf]}
    >
      <View style={styles.tileHead}>
        <View style={styles.tileIcon}>
          {icon === 'leaf' ? (
            <LeafGlyph size={18} />
          ) : (
            <Icon name={icon} size={18} color={colors.accent} strokeWidth={2} />
          )}
        </View>
        <Text style={styles.tileLabel} numberOfLines={1}>
          {label}
        </Text>
        {wide && sub ? <Text style={styles.metaInline}>{sub}</Text> : null}
      </View>
      <Text style={styles.tileValue} numberOfLines={2}>
        {value}
      </Text>
      {!wide && sub ? <Text style={styles.meta}>{sub}</Text> : null}
      {progress !== undefined ? (
        <ProgressBar percent={progress * 100} height={6} label={label} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 20 },
  failed: { gap: space.lg, padding: space.xl, paddingTop: space.xxl },
  flex: { flex: 1, minWidth: 0 },
  flameCard: { borderColor: colors.brandBorder, gap: 14 },
  skRow: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  kLabel: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    ...textStart,
  },
  meta: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    ...textStart,
  },
  metaInline: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
  },
  grid2: { flexDirection: 'row', gap: space.md },
  mini: { flex: 1, gap: 4 },
  miniLabel: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    ...textStart,
  },
  num: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.stat,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.stat * 1.2,
    ...textStart,
  },
  journeyChip: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    justifyContent: 'space-between',
  },
  journeyLine: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    ...textStart,
  },
  secTitle: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 2,
    marginTop: space.sm,
  },
  h2: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    ...textStart,
  },
  bold: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    ...textStart,
  },
  yCard: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  lockLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginHorizontal: 2,
    marginTop: -space.xs,
  },
  tile: { gap: 6 },
  tileWide: { alignSelf: 'stretch' },
  tileHalf: { flex: 1 },
  tileHead: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  tileIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: 10,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  tileLabel: {
    color: colors.muted,
    flex: 1,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    ...textStart,
  },
  tileValue: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    lineHeight: typeScale.body * 1.4,
    ...textStart,
  },
  recap: {
    alignItems: 'center',
    borderColor: colors.brandBorder,
    borderRadius: radius.card,
    flexDirection: 'row',
    gap: 14,
  },
});
