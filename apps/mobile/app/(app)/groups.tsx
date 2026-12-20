import { colors, radius, space, typeScale } from '@good-heart/design-system';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeaderboardPodium, RankRow } from '../../components/gamification';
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
  PrimaryButton,
  ScreenHeader,
  SecondaryButton,
} from '../../components/ui';
import {
  ApiError,
  createCircle,
  createCircleGoal,
  decideJoinRequest,
  fetchJoinRequests,
  fetchMyCircles,
  leaveCircle,
  requestToJoin,
  searchCircles,
} from '../../lib/api';
import { copy } from '../../lib/copy';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import { formatPoints } from '../../lib/format';
import type {
  CircleCard,
  CircleSearchResult,
  JoinRequest,
} from '../../lib/types';
import { useRemote } from '../../lib/use-remote';

const TOP = 3;

/**
 * Groups (handoff board 12). Find a group by name and ask to join; the owner
 * approves. Members see totals and yesterday's points only.
 */
export default function GroupsScreen() {
  const insets = useSafeAreaInsets();
  const { me } = useDay();
  const goalsOn = me?.features?.circleGoals === true;
  const circles = useRemote(fetchMyCircles, []);
  const [open, setOpen] = useState<string | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: TAB_BAR_CLEARANCE + insets.bottom + space.xxl },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void circles.reload().finally(() => setRefreshing(false));
            }}
            tintColor={colors.accent}
          />
        }
      >
        <ScreenHeader
          title={copy.groups}
          subtitle={copy.groupsSubtitle}
          trailing={
            <IconButton
              icon="profile"
              label={copy.profile}
              onPress={() => router.navigate('/(app)/profile')}
            />
          }
        />
        <View style={styles.pad}>
          <PillToggle
            label={copy.groups}
            options={[
              { value: 'global', label: copy.global },
              { value: 'groups', label: copy.groups },
            ]}
            value="groups"
            onChange={(v) => {
              if (v === 'global') router.push('/(app)/leaderboard');
            }}
          />
          {circles.error ? (
            <Banner tone="negative">{circles.error}</Banner>
          ) : null}
          {circles.loading && !circles.data ? (
            <LoadingBlock label={copy.loading} />
          ) : null}
          {circles.data && circles.data.length === 0 ? (
            <Meta center>{copy.noGroups}</Meta>
          ) : null}
          {circles.data?.map((circle) => (
            <GroupCard
              key={circle.id}
              circle={circle}
              goalsOn={goalsOn}
              open={open === circle.id}
              onToggle={() => setOpen(open === circle.id ? null : circle.id)}
              onChanged={() => void circles.reload()}
            />
          ))}

          {joinOpen ? (
            <JoinPanel
              onClose={() => setJoinOpen(false)}
              onChanged={() => void circles.reload()}
            />
          ) : (
            <Card
              style={styles.joinCard}
              onPress={() => setJoinOpen(true)}
              accessibilityLabel={copy.joinOrCreate}
            >
              <View style={[styles.cIc, styles.cIcWhite]}>
                <Icon
                  name="plus"
                  size={22}
                  color={colors.accent}
                  strokeWidth={2}
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.bold}>{copy.joinOrCreate}</Text>
                <Meta>{copy.joinOrCreateSub}</Meta>
              </View>
            </Card>
          )}
          <Note>{copy.groupsNote}</Note>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function GroupCard({
  circle,
  goalsOn,
  open,
  onToggle,
  onChanged,
}: {
  circle: CircleCard;
  goalsOn: boolean;
  open: boolean;
  onToggle: () => void;
  onChanged: () => void;
}) {
  const preview = circle.members.slice(0, TOP);
  const more = circle.members.length > TOP;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canSetGoal =
    goalsOn &&
    !circle.goal &&
    (circle.role === 'owner' || circle.role === 'admin');

  async function leave() {
    setBusy(true);
    setError(null);
    try {
      await leaveCircle(circle.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.saveFailed);
    } finally {
      setBusy(false);
    }
  }

  async function setGoal(kind: 'jamaah_count' | 'days') {
    setBusy(true);
    setError(null);
    try {
      await createCircleGoal(circle.id, {
        kind,
        label:
          kind === 'days'
            ? 'الخمس جماعة كل يوم'
            : 'هدف المجموعة: 60 صلاة جماعة',
        target: kind === 'days' ? 7 : 60,
      });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.goalCreateFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={styles.cCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${circle.name}، ${copy.openCircle}`}
        onPress={() => router.push(`/(app)/circle/${circle.id}`)}
        style={styles.cHead}
      >
        <View style={styles.cIc}>
          <Icon name="users" size={22} color={colors.accent} strokeWidth={2} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.bold}>{circle.name}</Text>
          <View style={styles.tagRow}>
            <Chip tone={circle.activity === 'active' ? 'positive' : 'mute'}>
              {circle.activity === 'active' ? copy.active : copy.quiet}
            </Chip>
            <Text style={styles.metaSm}>
              {copy.members(circle.memberCount)}
            </Text>
          </View>
        </View>
        {circle.myWeekRank > 0 ? (
          <View
            style={styles.wkRank}
            accessible
            accessibilityLabel={`#${circle.myWeekRank} ${copy.thisWeek}`}
          >
            <Text style={styles.wkRankNum}>#{circle.myWeekRank}</Text>
            <Text style={styles.wkRankLabel}>{copy.thisWeek}</Text>
          </View>
        ) : null}
        <Icon
          name="chevronStart"
          size={16}
          color={colors.muted}
          strokeWidth={2}
        />
      </Pressable>

      {goalsOn && circle.goal ? <GroupGoalBar goal={circle.goal} /> : null}
      {canSetGoal ? (
        <View style={styles.goalActions}>
          <SecondaryButton
            label={copy.setJamaahGoal}
            onPress={() => void setGoal('jamaah_count')}
          />
          <SecondaryButton
            label={copy.setDaysGoal}
            onPress={() => void setGoal('days')}
          />
        </View>
      ) : null}

      {circle.pendingRequests ? (
        <PendingRequests
          circleId={circle.id}
          count={circle.pendingRequests}
          onChanged={onChanged}
        />
      ) : null}

      {open && circle.members.length > 0 ? (
        <>
          <View style={styles.standingsHead}>
            <Text style={styles.standingsTitle}>{copy.circleLeaders}</Text>
            <Chip tone="mute">{copy.thisWeek}</Chip>
          </View>
          <LeaderboardPodium
            top={circle.members.slice(0, 3).map((p) => ({
              rank: p.rank,
              name: p.displayName,
              initial: p.initial,
              points: p.points,
            }))}
          />
          {circle.members.length > 3 ? (
            <View style={styles.rows}>
              {circle.members.slice(3).map((m, index) => (
                <RankRow
                  key={`${m.rank}-${m.displayName}-${index}`}
                  compact
                  rank={m.rank}
                  initial={m.initial}
                  name={m.displayName}
                  change={m.change}
                  byline={copy.yesterdayPoints(formatPoints(m.yesterday))}
                  points={m.points}
                  isMe={m.isMe}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : (
        <View style={styles.rows}>
          {preview.map((m, index) => (
            <RankRow
              key={`${m.rank}-${m.displayName}-${index}`}
              compact
              rank={m.rank}
              rankTone={m.rank === 1 ? 'gold' : undefined}
              initial={m.initial}
              name={m.displayName}
              change={m.change}
              byline={copy.yesterdayPoints(formatPoints(m.yesterday))}
              points={m.points}
              isMe={m.isMe}
            />
          ))}
        </View>
      )}
      {error ? <Banner tone="negative">{error}</Banner> : null}
      {open && circle.role !== 'owner' ? (
        <GhostButton
          icon="signOut"
          label={copy.leaveGroup}
          onPress={() => void leave()}
        />
      ) : null}
      {busy ? <ActivityIndicator color={colors.accent} /> : null}
      {more || circle.role !== 'owner' || circle.members.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={onToggle}
          style={styles.more}
        >
          <Text style={styles.moreText}>
            {open
              ? copy.hide
              : more
                ? copy.showMoreMembers(circle.memberCount)
                : copy.groupOptions}
          </Text>
          <View style={open ? styles.flip : null}>
            <Icon
              name="chevronDown"
              size={16}
              color={colors.accent}
              strokeWidth={2}
            />
          </View>
        </Pressable>
      ) : null}
    </Card>
  );
}

function GroupGoalBar({ goal }: { goal: NonNullable<CircleCard['goal']> }) {
  const pct = Math.round(Math.min(1, goal.ratio) * 100);
  if (goal.kind === 'days') {
    const filled = Math.min(goal.target, goal.current);
    return (
      <View
        style={styles.goal}
        accessibilityLabel={`${goal.label} ${copy.groupGoalOf(goal.current, goal.target)}`}
      >
        <View style={styles.goalLbl}>
          <Text style={styles.goalLblText}>{goal.label}</Text>
          <Text style={styles.goalLblText}>
            {goal.completed
              ? copy.groupGoalDone
              : copy.groupGoalOf(goal.current, goal.target)}
          </Text>
        </View>
        <View style={styles.goalDays}>
          {Array.from({ length: goal.target }, (_, i) => (
            <View
              key={i}
              style={[styles.goalDay, i < filled ? styles.goalDayOn : null]}
            />
          ))}
        </View>
      </View>
    );
  }
  return (
    <View
      style={styles.goal}
      accessibilityLabel={`${goal.label} ${copy.groupGoalOf(goal.current, goal.target)}`}
    >
      <View style={styles.goalLbl}>
        <Text style={styles.goalLblText}>{goal.label}</Text>
        <Text style={styles.goalLblText}>
          {goal.completed
            ? copy.groupGoalDone
            : copy.groupGoalOf(goal.current, goal.target)}
        </Text>
      </View>
      <View style={styles.goalTrack}>
        <View style={[styles.goalFill, { width: `${pct}%` }]} />
      </View>
    </View>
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
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (show && !list)
      void fetchJoinRequests(circleId)
        .then(setList)
        .catch(() => setList([]));
  }, [show, list, circleId]);

  const [error, setError] = useState<string | null>(null);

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
    <View style={styles.pending}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: show }}
        onPress={() => setShow(!show)}
        style={styles.pendingHead}
      >
        <Chip tone="warn">{copy.pendingRequests(count)}</Chip>
        <View style={show ? styles.flip : null}>
          <Icon
            name="chevronDown"
            size={16}
            color={colors.muted}
            strokeWidth={2}
          />
        </View>
      </Pressable>
      {error ? <Banner tone="negative">{error}</Banner> : null}
      {show
        ? (list ?? []).map((r) => (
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
          ))
        : null}
    </View>
  );
}

function JoinPanel({
  onClose,
  onChanged,
}: {
  onClose: () => void;
  onChanged: () => void;
}) {
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [results, setResults] = useState<CircleSearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }
    const id = setTimeout(() => {
      void searchCircles(term)
        .then((r) => {
          setResults(r);
          setSearched(true);
        })
        .catch(() => setResults([]));
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  async function join(id: string) {
    try {
      const status = await requestToJoin(id);
      const next =
        status === 'member'
          ? ('member' as const)
          : status === 'declined'
            ? ('declined' as const)
            : ('requested' as const);
      setResults((list) =>
        list.map((c) => (c.id === id ? { ...c, status: next } : c)),
      );
    } catch {
      setError(copy.requestActionFailed);
    }
  }

  async function create() {
    setBusy(true);
    setError(null);
    try {
      await createCircle(name.trim());
      setName('');
      onChanged();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? copy.nameTaken
          : copy.saveFailed,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={styles.joinPanel}>
      <View style={styles.between}>
        <Text style={styles.bold}>{copy.joinOrCreate}</Text>
        <IconButton icon="x" label={copy.close} onPress={onClose} />
      </View>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder={copy.searchGroups}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={copy.searchGroups}
        textAlign="right"
        style={styles.input}
      />
      {results.map((c) => (
        <View key={c.id} style={styles.resultRow}>
          <View style={styles.flex}>
            <Text style={styles.bold}>{c.name}</Text>
            <Text style={styles.metaSm}>{copy.members(c.memberCount)}</Text>
          </View>
          {c.status === 'none' ? (
            <View style={styles.reqBtn}>
              <SecondaryButton
                label={copy.requestJoin}
                onPress={() => void join(c.id)}
              />
            </View>
          ) : (
            <Chip tone={c.status === 'declined' ? 'warn' : 'mute'}>
              {c.status === 'member'
                ? copy.member
                : c.status === 'declined'
                  ? copy.declined
                  : copy.requested}
            </Chip>
          )}
        </View>
      ))}
      {searched && results.length === 0 ? <Meta>{copy.noResults}</Meta> : null}

      <View style={styles.divider} />
      <Text style={styles.label}>{copy.newGroupName}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={copy.newGroupName}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={copy.newGroupName}
        textAlign="right"
        maxLength={40}
        style={styles.input}
      />
      {error ? <Banner tone="negative">{error}</Banner> : null}
      <PrimaryButton
        label={copy.createGroup}
        busy={busy}
        disabled={name.trim().length < 2}
        onPress={() => void create()}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 20 },
  flex: { flex: 1, minWidth: 0 },
  flip: { transform: [{ rotate: '180deg' }] },
  between: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bold: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    textAlign: 'right',
  },
  label: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  metaSm: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: 13,
  },
  cCard: { gap: space.md },
  goal: {
    backgroundColor: colors.borderSoft,
    borderRadius: 12,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  goalLbl: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  goalLblText: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  goalTrack: {
    backgroundColor: colors.surface,
    borderRadius: 999,
    height: 6,
    overflow: 'hidden',
  },
  goalFill: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: '100%',
  },
  goalDays: {
    flexDirection: 'row',
    gap: 4,
  },
  goalDay: {
    backgroundColor: colors.surface,
    borderRadius: 999,
    flex: 1,
    height: 8,
  },
  goalDayOn: { backgroundColor: colors.accent },
  goalActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cHead: { alignItems: 'flex-start', flexDirection: 'row', gap: space.md },
  standingsHead: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  standingsTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  cIc: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.tile,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  cIcWhite: { backgroundColor: colors.surface },
  tagRow: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 4 },
  wkRank: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: 12,
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  wkRankNum: {
    color: colors.goldInk,
    fontFamily: appFonts.display,
    fontSize: typeScale.stat,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.stat * 1.1,
  },
  wkRankLabel: {
    color: colors.goldInk,
    fontFamily: appFonts.uiBold,
    fontSize: 12,
  },
  rows: { gap: 2 },
  more: {
    alignItems: 'center',
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 40,
    paddingHorizontal: 6,
    paddingTop: space.sm,
  },
  moreText: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
  },
  pending: {
    backgroundColor: colors.borderSoft,
    borderRadius: 12,
    gap: space.sm,
    padding: 10,
  },
  pendingHead: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reqRow: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  reqBtn: { minWidth: 96 },
  joinCard: {
    alignItems: 'center',
    backgroundColor: colors.brandTint,
    borderColor: colors.leafPale,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    boxShadow: 'none',
    flexDirection: 'row',
    gap: space.md,
  },
  joinPanel: { gap: space.md },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.input,
    borderWidth: 1,
    color: colors.text,
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    minHeight: 52,
    paddingHorizontal: 14,
    writingDirection: 'rtl',
  },
  resultRow: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  divider: { backgroundColor: colors.borderSoft, height: 1 },
});
