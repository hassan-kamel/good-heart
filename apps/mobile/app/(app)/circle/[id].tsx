import { colors, space, typeScale } from '@good-heart/design-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeaderboardPodium, RankRow } from '../../../components/gamification';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  GhostButton,
  LoadingBlock,
  Meta,
  Note,
  PrimaryButton,
  ScreenHeader,
  SecondaryButton,
} from '../../../components/ui';
import {
  decideJoinRequest,
  fetchCircle,
  fetchJoinRequests,
  leaveCircle,
} from '../../../lib/api';
import { copy } from '../../../lib/copy';
import { appFonts } from '../../../lib/fonts';
import { formatPoints } from '../../../lib/format';
import type { CircleCard, JoinRequest, RankRowData } from '../../../lib/types';
import { useRemote } from '../../../lib/use-remote';

/**
 * Per-circle standings (Lane E). Uses `GET /circles/:id`; ranks are sealed
 * aggregates only (totals + yesterday), never prayer detail.
 */
export default function CircleDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const circleId = typeof id === 'string' ? id : '';
  const [refreshing, setRefreshing] = useState(false);
  const remote = useRemote(
    () =>
      circleId ? fetchCircle(circleId) : Promise.reject(new Error('missing')),
    [circleId],
  );
  const circle = remote.data;

  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + space.xl },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void remote.reload().finally(() => setRefreshing(false));
            }}
            tintColor={colors.accent}
          />
        }
      >
        <ScreenHeader
          title={circle?.name ?? copy.circleStandings}
          subtitle={copy.circleStandingsSub}
          onBack={() =>
            router.canGoBack()
              ? router.back()
              : router.navigate('/(app)/groups')
          }
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          {remote.error ? (
            <Banner tone="negative">{copy.circleLoadFailed}</Banner>
          ) : null}
          {!circle ? (
            remote.loading ? (
              <LoadingBlock label={copy.loading} />
            ) : null
          ) : (
            <CircleStandings
              circle={circle}
              onChanged={() => void remote.reload()}
            />
          )}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function CircleStandings({
  circle,
  onChanged,
}: {
  circle: CircleCard;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const podium = circle.members.slice(0, 3);
  const rest = circle.members.slice(3);

  async function leave() {
    setBusy(true);
    setError(null);
    try {
      await leaveCircle(circle.id);
      router.replace('/(app)/groups');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.saveFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <View style={styles.metaRow}>
        <Chip tone={circle.activity === 'active' ? 'positive' : 'mute'}>
          {circle.activity === 'active' ? copy.active : copy.quiet}
        </Chip>
        <Meta>{copy.members(circle.memberCount)}</Meta>
        {circle.myWeekRank > 0 ? (
          <Chip tone="mute">
            #{circle.myWeekRank} {copy.thisWeek}
          </Chip>
        ) : null}
      </View>

      {circle.pendingRequests ? (
        <PendingRequests
          circleId={circle.id}
          count={circle.pendingRequests}
          onChanged={onChanged}
        />
      ) : null}

      <Card style={styles.lbCard}>
        <View style={styles.lbTop}>
          <Text role="heading" aria-level={2} style={styles.h2}>
            {copy.circleLeaders}
          </Text>
          <Chip tone="mute">{copy.thisWeek}</Chip>
        </View>

        {circle.members.length === 0 ? (
          <Meta center>{copy.emptyBoard}</Meta>
        ) : (
          <>
            <LeaderboardPodium
              top={podium.map((p) => ({
                rank: p.rank,
                name: p.displayName,
                initial: p.initial,
                points: p.points,
              }))}
            />
            {rest.length > 0 ? (
              <View style={styles.rows}>
                {rest.map((m, i) => (
                  <MemberRow key={`${m.rank}-${m.displayName}-${i}`} m={m} />
                ))}
              </View>
            ) : null}
          </>
        )}
      </Card>

      {error ? <Banner tone="negative">{error}</Banner> : null}
      {circle.role !== 'owner' ? (
        <GhostButton
          icon="signOut"
          label={copy.leaveGroup}
          onPress={() => void leave()}
        />
      ) : null}
      {busy ? <ActivityIndicator color={colors.accent} /> : null}
      <Note>{copy.groupsNote}</Note>
    </>
  );
}

function MemberRow({ m }: { m: RankRowData }) {
  return (
    <RankRow
      rank={m.rank}
      rankTone={m.rank === 1 ? 'gold' : undefined}
      initial={m.initial}
      name={m.displayName}
      change={m.change}
      byline={copy.yesterdayPoints(formatPoints(m.yesterday))}
      points={m.points}
      isMe={m.isMe}
    />
  );
}

function PendingRequests({
  circleId,
  count,
  onChanged,
}: {
  circleId: string;
  count: number;
  onChanged: () => void;
}) {
  const [list, setList] = useState<JoinRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchJoinRequests(circleId)
      .then((rows) => {
        if (!cancelled) setList(rows);
      })
      .catch(() => {
        if (!cancelled) {
          setList([]);
          setError(copy.requestActionFailed);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [circleId]);

  async function decide(id: string, approve: boolean) {
    setError(null);
    try {
      await decideJoinRequest(circleId, id, approve);
      setList((l) => l?.filter((r) => r.id !== id) ?? null);
      onChanged();
    } catch {
      setError(copy.requestActionFailed);
    }
  }

  return (
    <Card style={styles.pending}>
      <Chip tone="warn">{copy.pendingRequests(count)}</Chip>
      {error ? <Banner tone="negative">{error}</Banner> : null}
      {(list ?? []).map((r) => (
        <View key={r.id} style={styles.reqRow}>
          <Text style={[styles.bold, styles.flex]}>{r.displayName}</Text>
          <View style={styles.reqBtn}>
            <SecondaryButton
              label={copy.reject}
              onPress={() => void decide(r.id, false)}
            />
          </View>
          <View style={styles.reqBtn}>
            <PrimaryButton
              label={copy.approve}
              onPress={() => void decide(r.id, true)}
            />
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 20 },
  flex: { flex: 1, minWidth: 0 },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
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
    textAlign: 'right',
  },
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
  pending: { gap: space.sm },
  reqRow: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  reqBtn: { minWidth: 96 },
});
