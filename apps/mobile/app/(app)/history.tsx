import { colors, radius, space, typeScale } from '@good-heart/design-system';
import { DAILY_CEILING, FARD_KEYS } from '@good-heart/core';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { micGradient } from '../../components/gradient';
import { Icon } from '../../components/icons';
import { TAB_BAR_CLEARANCE } from '../../components/tab-bar';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  GhostButton,
  IconButton,
  LoadingBlock,
  Meta,
  Note,
  PillToggle,
  ScreenHeader,
} from '../../components/ui';
import { fetchHistory } from '../../lib/local';
import { copy, fardLabels } from '../../lib/copy';
import { prayerView } from '../../lib/day-model';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import {
  dateRange,
  dayMonth,
  formatPoints,
  groupedNumber,
  monthName,
  shiftHistoryAnchor,
  shortWeekday,
  weekday,
  withoutArticle,
} from '../../lib/format';
import type {
  DayItems,
  HistoryData,
  HistoryGranularity,
} from '../../lib/types';
import { useLoad } from '../../lib/use-load';
import { textStart, textEnd } from '../../lib/rtl';

const RANGES: readonly { value: HistoryGranularity; label: string }[] = [
  { value: 'daily', label: copy.ranges.daily },
  { value: 'weekly', label: copy.ranges.weekly },
  { value: 'monthly', label: copy.ranges.monthly },
  { value: 'yearly', label: copy.ranges.yearly },
];

type Bar = {
  key: string;
  label: string;
  value: string;
  height: number;
  on?: boolean;
  negative?: boolean;
};

/** History (handoff board 13): owner rollups from `GET /history`. */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { day, me, journey } = useDay();
  const [range, setRange] = useState<HistoryGranularity>('weekly');
  const [anchor, setAnchor] = useState<string | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);
  const history = useLoad(() => fetchHistory(range, anchor), [range, anchor]);
  const data = history.data?.granularity === range ? history.data : null;
  const isLatest = !anchor || (data != null && data.to >= data.today);

  const bars = data
    ? barsFor(data, day?.items, me?.jamaahExpected ?? true, isLatest)
    : [];
  const weeks = data?.weeks ?? [];
  const firstRate = weeks[0]?.jamaahRate ?? 0;
  const lastRate = weeks.at(-1)?.jamaahRate ?? 0;
  const maxPages = Math.max(1, ...weeks.map((w) => w.quranPages));

  const prev =
    data &&
    shiftHistoryAnchor(data.granularity, data.from, data.to, data.today, -1);
  const next =
    data &&
    shiftHistoryAnchor(data.granularity, data.from, data.to, data.today, 1);

  function changeRange(nextRange: HistoryGranularity) {
    setRange(nextRange);
    setAnchor(undefined);
  }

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
              void history.reload().finally(() => setRefreshing(false));
            }}
            tintColor={colors.accent}
          />
        }
      >
        <ScreenHeader
          title={copy.history}
          subtitle={data ? rangeMeta(data) : ''}
          trailing={
            <IconButton
              icon="clock"
              label={copy.scorecard}
              onPress={() => router.push('/(app)/scorecard')}
            />
          }
        />
        <View style={styles.pad}>
          <PillToggle
            label={copy.history}
            options={RANGES}
            value={range}
            onChange={changeRange}
          />
          {data ? (
            <View style={styles.periodNav}>
              <PeriodButton
                label={copy.prevPeriod}
                icon="back"
                disabled={!prev}
                onPress={() => prev && setAnchor(prev)}
              />
              <View style={styles.periodMid}>
                <Meta center>{rangeMeta(data)}</Meta>
                {!isLatest ? (
                  <GhostButton
                    label={copy.jumpToLatest}
                    onPress={() => setAnchor(undefined)}
                  />
                ) : null}
              </View>
              <PeriodButton
                label={copy.nextPeriod}
                icon="chevronStart"
                disabled={!next}
                onPress={() => next && setAnchor(next)}
              />
            </View>
          ) : null}
          {history.error ? (
            <Banner tone="negative">{history.error}</Banner>
          ) : null}
          {!data ? (
            history.loading ? (
              <LoadingBlock label={copy.loading} />
            ) : null
          ) : (
            <>
              <View style={styles.kpis}>
                <Card style={styles.kpi}>
                  <Text style={[styles.kpiNum, styles.goldInk]}>
                    {data.totals.perfectDays}
                  </Text>
                  <Meta>{copy.perfectDays}</Meta>
                </Card>
                <Card style={styles.kpi}>
                  <Text style={[styles.kpiNum, styles.accent]}>
                    {data.totals.jamaahRate}%
                  </Text>
                  <Meta>{copy.jamaah}</Meta>
                </Card>
                <Card style={styles.kpi}>
                  <Text style={styles.kpiNum}>{data.totals.quranPages}</Text>
                  <Meta>{copy.pagesKpi}</Meta>
                </Card>
              </View>

              <Card>
                <View style={styles.between}>
                  <Text role="heading" aria-level={2} style={styles.h2}>
                    {copy.points}
                  </Text>
                  <Chip tone="mute">{chartTag(range)}</Chip>
                </View>
                <View
                  style={styles.chart}
                  accessible
                  accessibilityLabel={bars
                    .map((b) => `${b.label} ${b.value}`)
                    .join(copy.comma)}
                >
                  {bars.map((bar) => (
                    <View key={bar.key} style={styles.col}>
                      <Text style={styles.colValue}>{bar.value}</Text>
                      <View
                        style={[
                          styles.colBar,
                          { height: `${Math.max(4, bar.height)}%` },
                          bar.on && micGradient,
                          bar.negative && styles.colBarNeg,
                        ]}
                      />
                      <Text style={styles.colLabel} numberOfLines={1}>
                        {bar.label}
                      </Text>
                    </View>
                  ))}
                </View>
                <View style={styles.foot}>
                  <Meta>{copy.total}</Meta>
                  <Text style={styles.sum}>
                    {groupedNumber(data.totals.points)}
                  </Text>
                </View>
              </Card>

              <Card>
                <View style={styles.between}>
                  <Text role="heading" aria-level={2} style={styles.h2}>
                    {copy.jamaahRate}
                  </Text>
                  <Chip>{lastRate}%</Chip>
                </View>
                <View
                  style={styles.spark}
                  accessible
                  accessibilityLabel={copy.last8Weeks(firstRate, lastRate)}
                >
                  {weeks.map((w, i) => (
                    <View
                      key={w.from}
                      style={[
                        styles.sparkBar,
                        { height: `${Math.max(4, w.jamaahRate)}%` },
                        i === weeks.length - 1 && styles.sparkLast,
                      ]}
                    />
                  ))}
                </View>
                <Meta>{copy.last8Weeks(firstRate, lastRate)}</Meta>
              </Card>

              <Card>
                <Text
                  role="heading"
                  aria-level={2}
                  style={[styles.h2, styles.mb]}
                >
                  {copy.quranPerWeek}
                </Text>
                {weeks.map((w, i) => (
                  <View key={w.from} style={styles.hbar}>
                    <Text style={styles.hbarLabel}>
                      {copy.weekShort(i + 1)}
                    </Text>
                    <View style={styles.hbarTrack}>
                      <View
                        style={[
                          styles.hbarFill,
                          micGradient,
                          {
                            width: `${Math.max(3, Math.round((w.quranPages / maxPages) * 100))}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.hbarValue, textEnd()]}>
                      {w.quranPages}
                    </Text>
                  </View>
                ))}
                <View style={styles.mt}>
                  <Note>
                    {copy.pagesSinceJoining(journey?.lifetimeQuranPages ?? 0)}
                  </Note>
                </View>
              </Card>
            </>
          )}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function PeriodButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: 'back' | 'chevronStart';
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.periodBtn, disabled && styles.periodBtnOff]}
    >
      <Icon name={icon} size={16} color={colors.text} strokeWidth={2} />
    </Pressable>
  );
}

function chartTag(range: HistoryGranularity): string {
  switch (range) {
    case 'daily':
      return copy.byPrayer;
    case 'weekly':
      return copy.dayOfCeiling(DAILY_CEILING);
    case 'monthly':
      return copy.byWeek;
    case 'yearly':
      return copy.byMonth;
  }
}

function rangeMeta(data: HistoryData): string {
  switch (data.granularity) {
    case 'daily':
      return copy.todayRange(`${weekday(data.today)} ${dayMonth(data.today)}`);
    case 'weekly':
      return copy.thisWeekRange(dateRange(data.from, data.to));
    case 'monthly':
      return `${monthName(data.from)} ${data.from.slice(0, 4)}`;
    case 'yearly': {
      const first = data.buckets[0];
      return first
        ? copy.sinceMonth(data.from.slice(0, 4), monthName(first.from))
        : data.from.slice(0, 4);
    }
  }
}

function barsFor(
  data: HistoryData,
  items: DayItems | undefined,
  jamaahExpected: boolean,
  isLatest: boolean,
): Bar[] {
  if (data.granularity === 'daily') {
    // Live prayer breakdown only for the current day; past days use the day total.
    if (isLatest && data.from === data.today) {
      const source = items ?? {};
      const prayers = FARD_KEYS.map((key) => {
        const points = prayerView(source, key, jamaahExpected).totalPoints;
        return { key, label: withoutArticle(fardLabels[key]), points };
      });
      const rest =
        data.totals.points - prayers.reduce((s, p) => s + p.points, 0);
      const all = [
        ...prayers,
        { key: 'evening', label: copy.evening, points: rest },
      ];
      const max = Math.max(1, ...all.map((b) => Math.abs(b.points)));
      return all.map((b) => ({
        key: b.key,
        label: b.label,
        value: formatPoints(b.points),
        height: (Math.abs(b.points) / max) * 100,
        negative: b.points < 0,
      }));
    }
    return [
      {
        key: data.from,
        label: shortWeekday(data.from),
        value: groupedNumber(data.totals.points),
        height: 100,
        on: data.totals.perfectDays > 0,
      },
    ];
  }
  if (data.granularity === 'weekly') {
    return data.buckets.map((b) => ({
      key: b.key,
      label: shortWeekday(b.from),
      value: b.points === null ? '' : `${b.percent}%`,
      height: b.points === null ? 0 : b.percent,
      on: b.perfectDays > 0,
    }));
  }
  const max = Math.max(1, ...data.buckets.map((b) => b.points ?? 0));
  return data.buckets.map((b, i) => ({
    key: b.key,
    label:
      data.granularity === 'monthly'
        ? copy.weekShort(i + 1)
        : monthName(b.from),
    value: b.points === null ? '' : groupedNumber(b.points),
    height: ((b.points ?? 0) / max) * 100,
    on: b.percent >= 85,
  }));
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 20 },
  periodNav: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
  },
  periodMid: { flex: 1, gap: 4 },
  periodBtn: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  periodBtnOff: { backgroundColor: colors.borderSoft, opacity: 0.4 },
  between: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  h2: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    ...textStart,
  },
  mb: { marginBottom: 6 },
  mt: { marginTop: 10 },
  kpis: { flexDirection: 'row', gap: 10 },
  kpi: { flex: 1, paddingHorizontal: space.md, paddingVertical: 14 },
  kpiNum: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.stat,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.stat * 1.2,
    ...textStart,
  },
  goldInk: { color: colors.goldInk },
  accent: { color: colors.accent },
  chart: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: space.sm,
    height: 160,
    paddingTop: 10,
  },
  col: {
    alignItems: 'center',
    flex: 1,
    gap: 6,
    height: '100%',
    justifyContent: 'flex-end',
  },
  colBar: {
    alignSelf: 'stretch',
    backgroundColor: colors.accentSoftStrong,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    flexShrink: 1,
  },
  colBarNeg: { backgroundColor: colors.negativeSoft },
  colValue: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
  },
  colLabel: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
  },
  foot: {
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space.md,
    paddingTop: space.md,
  },
  sum: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    fontVariant: ['tabular-nums'],
  },
  spark: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 6,
    height: 90,
    marginBottom: space.sm,
    marginTop: 10,
  },
  sparkBar: {
    backgroundColor: colors.accentSoftStrong,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    flex: 1,
  },
  sparkLast: { backgroundColor: colors.accent },
  hbar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 5,
  },
  hbarLabel: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    minWidth: 28,
    ...textStart,
  },
  hbarTrack: {
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    flex: 1,
    height: 10,
    overflow: 'hidden',
  },
  hbarFill: { borderRadius: radius.pill, height: '100%' },
  hbarValue: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
    minWidth: 22,
  },
});
