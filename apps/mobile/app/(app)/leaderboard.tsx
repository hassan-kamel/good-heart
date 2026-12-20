import { colors, space, typeScale } from '@good-heart/design-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeaderboardPodium, RankRow } from '../../components/gamification';
import { Icon } from '../../components/icons';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  LoadingBlock,
  Meta,
  Note,
  PillToggle,
  PrimaryButton,
  ScreenHeader,
} from '../../components/ui';
import { fetchLeaderboard, updatePreferences } from '../../lib/api';
import { copy } from '../../lib/copy';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import { dateRangeAr, formatPoints } from '../../lib/format';
import type { RankRowData } from '../../lib/types';
import { useRemote } from '../../lib/use-remote';

/**
 * Leaderboard (handoff board 11, Trophy Leaderboard Card). Ranked by sealed
 * points up to yesterday; members opt in with `isPublic`.
 */
export default function LeaderboardScreen() {
  const insets = useSafeAreaInsets();
  const { refresh } = useDay();
  const [page, setPage] = useState(1);
  const [joining, setJoining] = useState(false);
  const board = useRemote(() => fetchLeaderboard(page), [page]);
  const data = board.data?.data;
  const meta = board.data?.meta;
  const mine = data?.me;
  const meOnPage =
    data?.rows.some((r) => r.isMe) || data?.podium.some((r) => r.isMe);

  async function showMe() {
    setJoining(true);
    try {
      await updatePreferences({ isPublic: true });
      await Promise.all([board.reload(), refresh()]);
    } finally {
      setJoining(false);
    }
  }

  const row = (r: RankRowData, index = 0) => (
    <RankRow
      key={`${r.rank}-${r.displayName}-${index}`}
      rank={r.rank}
      initial={r.initial}
      name={r.displayName}
      change={r.change}
      byline={copy.todayPointsByline(r.level, formatPoints(r.yesterday))}
      points={r.points}
      isMe={r.isMe}
    />
  );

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
          title={copy.leaderboard}
          subtitle={copy.leaderboardSubtitle}
          onBack={() =>
            router.canGoBack()
              ? router.back()
              : router.navigate('/(app)/profile')
          }
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          <PillToggle
            label={copy.leaderboard}
            options={[
              { value: 'global', label: copy.global },
              { value: 'groups', label: copy.groups },
            ]}
            value="global"
            onChange={(v) => {
              if (v === 'groups') router.replace('/(app)/groups');
            }}
          />
          {board.error ? <Banner tone="negative">{board.error}</Banner> : null}
          {!data ? (
            board.loading ? (
              <LoadingBlock label={copy.loading} />
            ) : null
          ) : (
            <>
              {!data.isPublic ? (
                <Card style={styles.optIn}>
                  <Icon
                    name="users"
                    size={22}
                    color={colors.accent}
                    strokeWidth={2}
                  />
                  <Text style={styles.bold}>{copy.hiddenFromBoard}</Text>
                  <Meta center>{copy.hiddenFromBoardBody}</Meta>
                  <PrimaryButton
                    label={copy.showMe}
                    busy={joining}
                    onPress={() => void showMe()}
                  />
                </Card>
              ) : null}

              <Card style={styles.lbCard}>
                <View style={styles.lbTop}>
                  <View style={styles.flex}>
                    <Text role="heading" aria-level={2} style={styles.h2}>
                      {copy.leaders}
                    </Text>
                    <Meta>{dateRangeAr(data.window.from, data.window.to)}</Meta>
                  </View>
                  <Chip tone="mute">
                    {copy.participants(data.participants)}
                  </Chip>
                </View>

                {data.participants === 0 ? (
                  <Meta center>{copy.emptyBoard}</Meta>
                ) : (
                  <>
                    <LeaderboardPodium
                      top={data.podium.map((p) => ({
                        rank: p.rank,
                        name: p.displayName,
                        initial: p.initial,
                        points: p.points,
                      }))}
                    />
                    {data.rows.length > 0 ? (
                      <View style={styles.rows}>
                        {data.rows.map((r, i) => row(r, i))}
                      </View>
                    ) : null}
                  </>
                )}

                {mine && !meOnPage ? (
                  <View style={styles.pinned}>
                    {row(mine)}
                    {mine.ahead ? (
                      <Text style={styles.gap}>
                        {copy.gapToNext(
                          mine.ahead.gap,
                          mine.ahead.displayName,
                          mine.ahead.rank,
                        )}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {meta && meta.totalPages > 1 ? (
                  <View style={styles.pager}>
                    <Meta>{copy.pageOf(meta.page, meta.totalPages)}</Meta>
                    <View style={styles.pg}>
                      <PageButton
                        label={copy.prevPage}
                        icon="back"
                        disabled={meta.page <= 1}
                        onPress={() => setPage(meta.page - 1)}
                      />
                      <PageButton
                        label={copy.nextPage}
                        icon="chevronStart"
                        disabled={meta.page >= meta.totalPages}
                        onPress={() => setPage(meta.page + 1)}
                      />
                    </View>
                  </View>
                ) : null}
              </Card>
              <Note>{copy.leaderboardNote}</Note>
            </>
          )}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function PageButton({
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
      style={[styles.pgBtn, disabled && styles.pgBtnOff]}
    >
      <Icon name={icon} size={16} color={colors.text} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 20 },
  flex: { flex: 1 },
  h2: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    textAlign: 'right',
  },
  bold: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    textAlign: 'center',
  },
  optIn: { alignItems: 'center', gap: space.sm },
  lbCard: { paddingHorizontal: 14 },
  lbTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  rows: {
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    gap: 4,
    paddingTop: space.sm,
  },
  pinned: {
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderTopWidth: 1,
    marginTop: 6,
    paddingTop: space.sm,
  },
  gap: {
    color: colors.accent,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    marginHorizontal: space.sm,
    marginTop: 6,
    textAlign: 'right',
  },
  pager: {
    alignItems: 'center',
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space.md,
    paddingTop: space.md,
  },
  pg: { flexDirection: 'row', gap: 6 },
  pgBtn: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  pgBtnOff: { backgroundColor: colors.borderSoft, opacity: 0.4 },
});
