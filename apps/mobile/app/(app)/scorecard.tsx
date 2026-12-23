import { colors, radius, space, typeScale } from '@good-heart/design-system';
import {
  DAILY_CEILING,
  FARD_KEYS,
  computeScore,
  fardScorePoints,
  type MiscAdhkarKey,
  type QuranTierPages,
} from '@good-heart/core';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useCountUp } from '../../components/motion';
import {
  MilestoneProgress,
  PointsAwardsList,
  PointsBadge,
  StreakBadge,
  type AwardItem,
} from '../../components/gamification';
import { Icon } from '../../components/icons';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  LoadingBlock,
  Meta,
  PrimaryButton,
  ScreenHeader,
} from '../../components/ui';
import { copy, fardLabels } from '../../lib/copy';
import { jamaahCount, quranPages } from '../../lib/day-model';
import { useDay } from '../../lib/day-store';
import { hijriLong } from '../../lib/hijri';
import { getLocale } from '../../lib/i18n/locale-store';
import { appFonts } from '../../lib/fonts';
import {
  formatPoints,
  groupedNumber,
  gregorian,
  weekday,
} from '../../lib/format';
import type { ScoreBreakdown, StreakSlice } from '../../lib/types';
import { textStart } from '../../lib/rtl';

const RING = 188;
const STROKE = 13;
const R = 84;
const CIRC = 2 * Math.PI * R;
const STREAK_GOAL = 50;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function joinList(list: string[]): string {
  const last = list.at(-1) ?? '';
  if (list.length <= 1) return last;
  return copy.listAnd(list.slice(0, -1).join(copy.comma), last);
}

/** «بطاقة اليوم» (handoff board 9): Heart ring progress. */
export default function ScorecardScreen() {
  const { day, me, streaks, journey, yesterday, loading, error, refresh } =
    useDay();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const shownTotal = useCountUp(day?.total ?? 0, 900);

  const percent = Math.max(0, Math.min(100, day?.percent ?? 0));
  const ringTarget = Math.max(percent, percent > 0 ? 3 : 0) / 100;

  useEffect(() => {
    if (!day) return;
    progress.value = reduceMotion
      ? ringTarget
      : withTiming(ringTarget, {
          duration: 900,
          easing: Easing.out(Easing.cubic),
        });
  }, [day, progress, reduceMotion, ringTarget]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRC * (1 - progress.value),
  }));

  if (loading && !day) return <LoadingBlock label={copy.loading} />;
  if (!day) {
    return (
      <AppScreen>
        <View style={styles.pad}>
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
  const jamaahExpected = me?.jamaahExpected ?? true;
  const tierPages = (me?.quranTier ?? 1) as QuranTierPages;
  const b: ScoreBreakdown =
    day.breakdown ??
    computeScore(day.items, { jamaahExpected, quranTierPages: tierPages })
      .parts;
  const fard = day.items.fard ?? {};
  const jamaah = FARD_KEYS.filter((k) => fard[k] === 'jamaah');
  const alone = FARD_KEYS.filter((k) => fard[k] === 'alone');
  const missed = FARD_KEYS.filter(
    (k) => fard[k] === 'missed' || fard[k] === 'qada',
  );

  const awards: AwardItem[] = [];
  const fardGross = b.fard - b.fardPenalty;
  if (fardGross !== 0) {
    awards.push({
      key: 'fard',
      icon: 'check',
      title: copy.fardGross,
      sub: [
        jamaah.length ? copy.jamaahCount(jamaah.length) : '',
        alone.length ? copy.aloneCount(alone.length) : '',
      ]
        .filter(Boolean)
        .join(' · '),
      points: fardGross,
    });
  }
  const sunnah = b.sunnah + b.postPrayerAdhkar + b.dailyAdhkar;
  if (sunnah !== 0) {
    awards.push({
      key: 'sunnah',
      icon: 'plus',
      title: copy.sunnahAndAdhkar,
      sub: '',
      points: sunnah,
    });
  }
  if (b.night !== 0) {
    awards.push({
      key: 'night',
      icon: 'moon',
      title: copy.nawafil,
      sub: '',
      points: b.night,
    });
  }
  const quran = b.quran + b.hifz;
  if (quran !== 0) {
    awards.push({
      key: 'quran',
      icon: 'book',
      title: copy.quran,
      sub: copy.pagesCount(quranPages(day.items)),
      points: quran,
    });
  }
  if (b.misc !== 0) {
    const names = Object.entries(day.items.misc ?? {})
      .filter(([, on]) => on)
      .map(([key]) => copy.miscAdhkar[key as MiscAdhkarKey])
      .slice(0, 3);
    awards.push({
      key: 'misc',
      icon: 'star',
      title: copy.misc,
      sub: names.join(' · '),
      points: b.misc,
    });
  }
  if (b.fasting !== 0) {
    awards.push({
      key: 'fasting',
      icon: 'moon',
      title: copy.fastingPart,
      sub: '',
      points: b.fasting,
    });
  }
  if (b.qadaBacklog !== 0) {
    awards.push({
      key: 'qada',
      icon: 'clock',
      title: copy.qadaPart,
      sub: '',
      points: b.qadaBacklog,
    });
  }
  for (const key of missed) {
    const status = fard[key];
    awards.push({
      key: `missed-${key}`,
      icon: 'x',
      title: `${fardLabels[key]} ${copy.prayerResults[status === 'qada' ? 'qada' : 'missed']}`,
      sub: copy.deduction,
      points: fardScorePoints(status, jamaahExpected),
    });
  }

  const extrasDone = sunnah > 0;
  const requirements = [
    ...(jamaah.length
      ? [
          {
            met: true,
            text: copy.prayedInJamaah(
              joinList(jamaah.map((k) => fardLabels[k])),
            ),
          },
        ]
      : []),
    ...missed.map((k) => ({
      met: false,
      text: copy.prayerMissed(fardLabels[k]),
    })),
    ...alone.map((k) => ({
      met: false,
      text: copy.prayedAlone(fardLabels[k]),
    })),
    { met: extrasDone, text: copy.sunnahAndAdhkarDone },
  ];

  const lifetime = journey?.lifetimePoints;
  const vsYesterday = yesterday ? day.total - yesterday.total : null;
  const quranStreak = streaks?.quranTier;
  const toGoal =
    quranStreak && quranStreak.current < STREAK_GOAL
      ? STREAK_GOAL - quranStreak.current
      : 0;

  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + space.xl },
        ]}
      >
        <ScreenHeader
          title={
            locked
              ? `${copy.sealedScorecard} · ${weekday(day.date)}`
              : `${copy.scorecard} · ${weekday(day.date)}`
          }
          subtitle={
            locked
              ? copy.sealedScorecardSub
              : `${hijriLong(day.date, getLocale())} · ${gregorian(day.date)}`
          }
          onBack={() =>
            router.canGoBack() ? router.back() : router.navigate('/(app)/today')
          }
          backLabel={copy.back}
        />

        <View style={styles.pad}>
          {locked ? <Banner icon="lock">{copy.dayLocked}</Banner> : null}

          <Card style={styles.ringCard}>
            <View
              style={styles.ring}
              accessible
              accessibilityLabel={`${day.total} ${copy.pointsUnit} ${copy.ofDailyCeiling(DAILY_CEILING, day.percent)}`}
            >
              {/* Mirrored so the arc fills counter-clockwise, as in RTL. */}
              <Svg
                width={RING}
                height={RING}
                viewBox="0 0 188 188"
                aria-hidden
                style={styles.mirror}
              >
                <Defs>
                  <LinearGradient id="score-ring" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor={colors.leafBright} />
                    <Stop offset="1" stopColor={colors.leafDeep} />
                  </LinearGradient>
                </Defs>
                <Circle
                  cx={94}
                  cy={94}
                  r={R}
                  fill="none"
                  stroke={colors.borderSoft}
                  strokeWidth={STROKE}
                />
                <AnimatedCircle
                  cx={94}
                  cy={94}
                  r={R}
                  fill="none"
                  stroke="url(#score-ring)"
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  strokeDasharray={`${CIRC} ${CIRC}`}
                  animatedProps={ringProps}
                  transform="rotate(-90 94 94)"
                />
              </Svg>
              <View style={styles.ringCenter}>
                <Text style={[styles.count, day.total < 0 && styles.neg]}>
                  {shownTotal}
                </Text>
                <Text style={styles.of}>
                  {copy.ofDailyCeiling(DAILY_CEILING, day.percent)}
                </Text>
              </View>
            </View>
            <View style={styles.badges}>
              {lifetime !== undefined ? (
                <PointsBadge
                  value={groupedNumber(lifetime)}
                  label={copy.lifetimePoints}
                />
              ) : null}
              {/* A loss against yesterday shows only once today has closed:
                  mid-day it reads as failure for a day still in progress. */}
              {vsYesterday !== null && (locked || vsYesterday >= 0) ? (
                <PointsBadge
                  value={formatPoints(vsYesterday)}
                  label={copy.vsYesterday}
                  tone={vsYesterday < 0 ? 'negative' : 'positive'}
                />
              ) : null}
            </View>
            {journey ? (
              <Meta tone="accent" center>
                {copy.level} {journey.level} ·{' '}
                {copy.journeyStages[journey.stageId]}
              </Meta>
            ) : null}
          </Card>

          <Card>
            <View style={styles.between}>
              <Text style={styles.cardTitle}>{copy.pointsToday}</Text>
              <Chip tone="mute">{copy.itemsCount(awards.length)}</Chip>
            </View>
            {awards.length > 0 ? (
              <PointsAwardsList items={awards} total={day.total} />
            ) : (
              <Meta>{copy.noAwardsYet}</Meta>
            )}
          </Card>

          <Card>
            <View style={styles.ms}>
              <View style={[styles.msIcon, day.isPerfect && styles.msIconOn]}>
                <Icon
                  name="trophy"
                  size={24}
                  color={day.isPerfect ? colors.onAccent : colors.accent}
                  strokeWidth={2}
                />
              </View>
              <View style={styles.flex}>
                <View style={styles.between}>
                  <Text style={styles.bold}>{copy.perfectBadge}</Text>
                  <Chip tone={day.isPerfect ? 'positive' : 'mute'}>
                    {day.isPerfect ? copy.earnedToday : copy.notEarnedToday}
                  </Chip>
                </View>
                <MilestoneProgress
                  current={jamaahCount(day.items)}
                  target={5}
                  label={copy.jamaahPrayers}
                  requirements={requirements}
                  showPercent={false}
                />
              </View>
            </View>
          </Card>

          <Card>
            <Text style={styles.cardTitle}>{copy.streaksAfterToday}</Text>
            <View style={styles.sbGrid}>
              <StreakBadge
                title={copy.perfectDay}
                length={streakLength(streaks?.perfectDay, day.date)}
                state={streakState(streaks?.perfectDay, day.date)}
              />
              <StreakBadge
                title={copy.fivePrayers}
                length={streakLength(streaks?.fivePrayers, day.date)}
                state={streakState(streaks?.fivePrayers, day.date)}
              />
              <StreakBadge
                title={copy.quranLevel}
                length={streakLength(quranStreak, day.date)}
                state={streakState(quranStreak, day.date)}
              />
            </View>
            {toGoal > 0 ? (
              <Text style={styles.next}>
                {copy.nextMilestone(
                  copy.daysCount(toGoal),
                  copy.streakGoalName(STREAK_GOAL),
                )}
              </Text>
            ) : null}
          </Card>

          <PrimaryButton
            label={copy.backToToday}
            onPress={() => router.navigate('/(app)/today')}
          />
        </View>
      </ScrollView>
    </AppScreen>
  );
}

/** A streak that ended today shows the run it had, struck through. */
function streakLength(slice: StreakSlice | undefined, today: string): number {
  if (!slice) return 0;
  return slice.lastBrokenOn === today ? (slice.endedRun ?? 0) : slice.current;
}

function streakState(
  slice: StreakSlice | undefined,
  today: string,
): 'active' | 'broken' | 'up' {
  if (!slice) return 'active';
  if (slice.lastBrokenOn === today) return 'broken';
  return slice.recent?.at(-1)?.state === 'done' ? 'up' : 'active';
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 20 },
  flex: { flex: 1, minWidth: 0 },
  between: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitle: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    ...textStart,
  },
  bold: {
    color: colors.text,
    flexShrink: 1,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    ...textStart,
  },
  ringCard: { alignItems: 'center', gap: space.sm, paddingVertical: 20 },
  ring: { height: RING, width: RING },
  mirror: { transform: [{ scaleX: -1 }] },
  ringCenter: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  count: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: typeScale.hero,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.hero * 1.05,
  },
  of: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
  },
  neg: { color: colors.negative },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'center',
  },
  ms: { alignItems: 'flex-start', flexDirection: 'row', gap: 14 },
  msIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderColor: colors.leafPale,
    borderRadius: radius.card,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  msIconOn: { backgroundColor: colors.accent, borderStyle: 'solid' },
  sbGrid: { flexDirection: 'row', gap: space.sm, marginTop: 10 },
  next: {
    color: colors.accent,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    marginTop: 10,
    ...textStart,
  },
});
