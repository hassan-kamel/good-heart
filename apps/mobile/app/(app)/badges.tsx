import { colors, radius, space, typeScale } from '@good-heart/design-system';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeDetailSheet,
  BadgeLadder,
  BadgeTile,
  badgeCelebration,
  nearestBadges,
  BadgeNearRow,
} from '../../components/badges';
import {
  Celebration,
  useCountUp,
  type CelebrationContent,
} from '../../components/motion';
import { TAB_BAR_CLEARANCE } from '../../components/tab-bar';
import {
  AppScreen,
  Banner,
  Card,
  LoadingBlock,
  Meta,
  PrimaryButton,
  ProgressBar,
  ScreenHeader,
} from '../../components/ui';
import { fetchBadges, markBadgesSeen } from '../../lib/api';
import { copy } from '../../lib/copy';
import { appFonts } from '../../lib/fonts';
import { haptic } from '../../lib/haptics';
import type { BadgeGroup, BadgeListItem } from '../../lib/types';
import { useRemote } from '../../lib/use-remote';

type Filter = 'all' | BadgeGroup | 'secret';
const FILTERS: readonly Filter[] = [
  'all',
  'salah',
  'quran',
  'adhkar',
  'fasting',
  'steady',
  'season',
  'secret',
];

function inFilter(b: BadgeListItem, f: Filter): boolean {
  if (f === 'all') return true;
  if (f === 'secret') return b.secret;
  return b.group === f && !b.secret;
}

/** Earned first (new on top), then closest to done, then the rest. */
function order(a: BadgeListItem, b: BadgeListItem): number {
  if (a.earned !== b.earned) return a.earned ? -1 : 1;
  if (a.earned) return Number(b.isNew) - Number(a.isNew);
  if (a.secret !== b.secret) return a.secret ? 1 : -1;
  return b.progress / b.target - a.progress / a.target;
}

/** «الشارات»: every badge, filters by category, and the Fajr ladder. */
export default function BadgesScreen() {
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useRemote(fetchBadges, []);
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<BadgeListItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Dev builds only: long-press a badge to replay its ceremony.
  const [preview, setPreview] = useState<CelebrationContent | null>(null);
  const previewBadge = __DEV__
    ? (b: BadgeListItem) =>
        setPreview(
          badgeCelebration({
            key: b.key,
            tier: b.tier,
            earnedOn: b.earnedOn ?? '',
            xp: b.xp,
          }),
        )
    : undefined;

  // This route stays mounted between visits: reload when it regains focus.
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedOnce.current) void reloadRef.current();
      focusedOnce.current = true;
    }, []),
  );

  // The «جديد» tags show for this visit; the server forgets them now.
  useEffect(() => {
    const fresh = data?.badges.filter((b) => b.isNew).map((b) => b.key) ?? [];
    if (fresh.length > 0) void markBadgesSeen(fresh).catch(() => undefined);
  }, [data]);

  const badges = useMemo(() => data?.badges ?? [], [data]);
  const shown = useMemo(
    () => badges.filter((b) => inFilter(b, filter)).sort(order),
    [badges, filter],
  );
  const fajr = badges.filter((b) => b.ladder === 'fajr');
  const near = nearestBadges(badges, 3);
  const earnedXp = badges.reduce((s, b) => s + (b.earned ? b.xp : 0), 0);
  const shownCount = useCountUp(data?.earnedCount ?? 0, 800);
  const back = () =>
    router.canGoBack() ? router.back() : router.navigate('/(app)/profile');

  if (loading && !data) return <LoadingBlock label={copy.loading} />;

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
            onRefresh={async () => {
              setRefreshing(true);
              await reload();
              setRefreshing(false);
            }}
          />
        }
      >
        <ScreenHeader
          title={copy.badgesTitle}
          subtitle={copy.badgesSub}
          onBack={back}
          backLabel={copy.back}
        />

        {!data ? (
          <View style={styles.pad}>
            <Banner tone="negative">{error ?? copy.loadFailed}</Banner>
            <PrimaryButton label={copy.retry} onPress={() => void reload()} />
          </View>
        ) : (
          <View style={styles.pad}>
            <Card>
              <View style={styles.summary}>
                <Text style={styles.count}>{shownCount}</Text>
                <View style={styles.flex}>
                  <Text style={styles.countLabel}>
                    {copy.earnedCount(data.earnedCount, data.total)}
                  </Text>
                  <Meta>{copy.badgeXp(earnedXp)}</Meta>
                </View>
              </View>
              <ProgressBar
                percent={(data.earnedCount / Math.max(1, data.total)) * 100}
                height={8}
                tone="gradient"
                label={copy.earnedCount(data.earnedCount, data.total)}
              />
            </Card>

            {near.length > 0 && filter === 'all' ? (
              <Card>
                <Text style={styles.cardTitle}>{copy.badgesNearest}</Text>
                {near.map((b) => (
                  <BadgeNearRow key={b.key} badge={b} onPress={setOpen} />
                ))}
              </Card>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filters}
              role="tablist"
              aria-label={copy.badgesTitle}
            >
              {FILTERS.map((f) => {
                const on = f === filter;
                return (
                  <Pressable
                    key={f}
                    role="tab"
                    aria-selected={on}
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      haptic.select();
                      setFilter(f);
                    }}
                    style={[styles.filter, on && styles.filterOn]}
                  >
                    <Text
                      style={[styles.filterText, on && styles.filterTextOn]}
                    >
                      {copy.badgeGroups[f]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {fajr.length > 0 && (filter === 'all' || filter === 'salah') ? (
              <Card>
                <Text style={styles.cardTitle}>{copy.badgeLadderTitle}</Text>
                <Meta>{copy.badgeLadderSub}</Meta>
                <BadgeLadder rungs={fajr} onPress={setOpen} />
              </Card>
            ) : null}

            <Card>
              {shown.length === 0 ? (
                <Meta>{copy.badgesEmpty}</Meta>
              ) : (
                <View style={styles.grid}>
                  {shown.map((b, i) => (
                    <BadgeTile
                      key={b.key}
                      badge={b}
                      onPress={setOpen}
                      onLongPress={previewBadge}
                      index={i}
                    />
                  ))}
                </View>
              )}
            </Card>
          </View>
        )}
      </ScrollView>
      <BadgeDetailSheet badge={open} onClose={() => setOpen(null)} />
      <Celebration content={preview} onClose={() => setPreview(null)} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { gap: space.lg },
  pad: { paddingHorizontal: space.lg, gap: space.lg },
  flex: { flex: 1, gap: 2 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginBottom: space.sm,
  },
  count: {
    fontFamily: appFonts.display,
    fontSize: typeScale.hero,
    color: colors.accent,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.hero * 1.1,
  },
  countLabel: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    color: colors.text,
  },
  cardTitle: {
    fontFamily: appFonts.display,
    fontSize: typeScale.section,
    color: colors.text,
  },
  filters: { gap: space.sm, paddingVertical: space.xs },
  filter: {
    paddingHorizontal: space.lg,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterText: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    color: colors.textSecondary,
  },
  filterTextOn: { color: colors.onAccent },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    rowGap: space.sm,
    columnGap: space.xs,
  },
});
