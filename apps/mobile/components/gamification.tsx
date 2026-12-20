import {
  colors,
  elevation,
  radius,
  space,
  typeScale,
} from '@good-heart/design-system';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { copy } from '../lib/copy';
import { appFonts } from '../lib/fonts';
import { formatPoints, groupedNumber, progressLabel } from '../lib/format';
import type { StreakDayState } from '../lib/types';
import { brandCardGradient, goldCardGradient, micGradient } from './gradient';
import { Icon, type IconName } from './icons';
import { enter, popIn } from './motion';
import { Avatar, Chip, ProgressBar } from './ui';

/*
 * Gamification patterns ported from Trophy UI (ui.trophy.so) anatomy into
 * React Native and the design-system tokens (handoff §4). Trophy is React +
 * Tailwind and does not run on native, so only the anatomy is reused.
 */

/* ---------------------------------------------------------------- */
/* Streaks                                                           */
/* ---------------------------------------------------------------- */

/** Flame tile used by streak cards and badges. */
export function FlameTile({
  size = 48,
  muted,
}: {
  size?: number;
  muted?: boolean;
}) {
  return (
    <View
      aria-hidden
      style={[
        styles.flame,
        {
          width: size,
          height: size,
          borderRadius: size >= 44 ? 14 : radius.pill,
        },
        muted && styles.flameMuted,
      ]}
    >
      <Icon
        name="flame"
        size={Math.round(size * 0.5)}
        color={muted ? colors.muted : colors.goldInk}
        strokeWidth={2}
      />
    </View>
  );
}

/** Count + unit pill ("3 أيام"). */
export function StreakPill({ count, unit }: { count: number; unit: string }) {
  return (
    <View style={styles.streakPill}>
      <Text style={styles.streakPillNum}>{count}</Text>
      <Text style={styles.streakPillUnit}>{unit}</Text>
    </View>
  );
}

export type StreakDay = { label: string; state: StreakDayState };

/** Seven dots: done / missed / today / rest / none, with day labels. */
export function StreakWeek({
  days,
  size = 'sm',
}: {
  days: readonly StreakDay[];
  size?: 'sm' | 'lg';
}) {
  const lg = size === 'lg';
  const dot = lg ? 34 : 22;
  return (
    <View
      style={styles.week}
      accessible
      accessibilityLabel={`${copy.last7Days}: ${days
        .map((d) => `${d.label} ${stateLabel(d.state)}`)
        .join('، ')}`}
    >
      {days.map((day, index) => {
        const isToday = index === days.length - 1;
        return (
          <View key={index} style={styles.weekDay}>
            <View
              style={[
                styles.weekDot,
                { width: dot, height: dot },
                day.state === 'done' && styles.dotDone,
                day.state === 'done' && lg && styles.dotDoneHalo,
                day.state === 'missed' && styles.dotMissed,
                isToday && day.state !== 'done' && styles.dotToday,
                isToday && day.state === 'done' && styles.dotTodayDone,
              ]}
            >
              {lg && day.state === 'done' ? (
                <Icon
                  name="check"
                  size={15}
                  color={colors.onAccent}
                  strokeWidth={3}
                />
              ) : null}
              {lg && day.state === 'missed' ? (
                <Icon
                  name="x"
                  size={14}
                  color={colors.negative}
                  strokeWidth={3}
                />
              ) : null}
            </View>
            <Text
              style={[
                styles.weekLabel,
                lg && styles.weekLabelLg,
                isToday && styles.weekLabelToday,
              ]}
            >
              {day.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function stateLabel(state: StreakDayState): string {
  switch (state) {
    case 'done':
      return 'مكتمل';
    case 'missed':
      return 'فائت';
    case 'today':
      return 'لم يكتمل بعد';
    case 'rest':
      return 'معفى';
    case 'none':
      return 'لا سجل';
  }
}

/**
 * Streak badge tile (Trophy Streak Badge): broken streaks are greyed with the
 * number struck through and «انتهت»; a streak that grew today is gold-tinted
 * with +1.
 */
export function StreakBadge({
  length,
  title,
  state,
}: {
  length: number;
  title: string;
  state: 'active' | 'broken' | 'up';
}) {
  const broken = state === 'broken';
  return (
    <View
      style={[
        styles.badge,
        broken && styles.badgeBroken,
        state === 'up' && styles.badgeUp,
      ]}
      accessible
      accessibilityLabel={`${title}، ${length}${broken ? `، ${copy.ended}` : state === 'up' ? '، +1' : ''}`}
    >
      <FlameTile size={36} muted={broken} />
      <Text style={[styles.badgeNum, broken && styles.badgeNumBroken]}>
        {length}
      </Text>
      <Text style={styles.badgeTitle}>{title}</Text>
      {broken ? <Chip tone="negative">{copy.ended}</Chip> : null}
      {state === 'up' ? <Chip>+1</Chip> : null}
    </View>
  );
}

export type StreakOption = {
  key: string;
  label: string;
  current: number;
  unit: string;
  longest: number;
  total: number;
  totalLabel: string;
  days: StreakDay[];
};

/** Profile streak card (Trophy Streak Card). */
export function StreakCard({ streaks }: { streaks: readonly StreakOption[] }) {
  const [selected, setSelected] = useState(streaks[0]?.key ?? '');
  const [howOpen, setHowOpen] = useState(false);
  const streak = streaks.find((s) => s.key === selected) ?? streaks[0];
  if (!streak) return null;

  return (
    <View style={styles.card} role="region" aria-label={copy.dailyStreak}>
      <View style={styles.between}>
        <Text style={styles.cardTitle}>{copy.dailyStreak}</Text>
        <View style={styles.flamePill}>
          <Icon
            name="flame"
            size={13}
            color={colors.goldInk}
            strokeWidth={2.2}
          />
          <Text style={styles.flamePillText}>
            {copy.longestShort(streak.longest)}
          </Text>
        </View>
      </View>
      <View style={styles.seg} role="tablist">
        {streaks.map((s) => {
          const on = s.key === streak.key;
          return (
            <Pressable
              key={s.key}
              role="tab"
              aria-selected={on}
              accessibilityState={{ selected: on }}
              onPress={() => setSelected(s.key)}
              style={[styles.segItem, on && styles.segItemOn]}
            >
              <Text style={[styles.segLabel, on && styles.segLabelOn]}>
                {s.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.skMain}>
        <View>
          <Text style={styles.skNum}>{streak.current}</Text>
          <Text style={styles.skUnit}>{streak.unit}</Text>
        </View>
        <FlameTile size={44} />
      </View>
      <StreakWeek days={streak.days} size="lg" />
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{streak.longest}</Text>
          <Text style={styles.statLabel}>{copy.longest}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{streak.total}</Text>
          <Text style={styles.statLabel}>{streak.totalLabel}</Text>
        </View>
      </View>
      <View style={styles.how}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: howOpen }}
          onPress={() => setHowOpen(!howOpen)}
          style={styles.howBtn}
        >
          <Text style={styles.howBtnText}>{copy.howStreaksWork}</Text>
          <View style={howOpen ? styles.flip : null}>
            <Icon
              name="chevronDown"
              size={16}
              color={colors.muted}
              strokeWidth={2}
            />
          </View>
        </Pressable>
        {howOpen ? (
          <View style={styles.howBody}>
            {copy.howStreaks.map((line, index) => (
              <View key={index} style={styles.howRow}>
                <Text style={styles.howNum}>{index + 1}</Text>
                <Text style={styles.howText}>{line}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/* ---------------------------------------------------------------- */
/* Points                                                            */
/* ---------------------------------------------------------------- */

/** Icon disc + formatted value + label; negative variant. */
export function PointsBadge({
  value,
  label,
  tone = 'positive',
}: {
  value: string;
  label: string;
  tone?: 'positive' | 'negative';
}) {
  const negative = tone === 'negative';
  return (
    <View style={styles.pb} accessible accessibilityLabel={`${value} ${label}`}>
      <View style={[styles.pbIcon, negative ? styles.pbIconNeg : micGradient]}>
        <Icon
          name={negative ? 'chevronDown' : 'star'}
          size={13}
          color={colors.onAccent}
          strokeWidth={2.5}
        />
      </View>
      <Text style={styles.pbValue}>{value}</Text>
      <Text style={styles.pbLabel}>{label}</Text>
    </View>
  );
}

export type AwardItem = {
  key: string;
  icon: IconName;
  title: string;
  sub: string;
  points: number;
};

/** Points awards list (Trophy Points Awards) with a total row. */
export function PointsAwardsList({
  items,
  total,
}: {
  items: readonly AwardItem[];
  total: number;
}) {
  return (
    <View>
      {items.map((item, index) => {
        const negative = item.points < 0;
        return (
          <View
            key={item.key}
            style={[styles.aw, index > 0 && styles.awDivider]}
          >
            <View style={[styles.awIcon, negative && styles.awIconNeg]}>
              <Icon
                name={item.icon}
                size={18}
                color={negative ? colors.negative : colors.accent}
                strokeWidth={2.2}
              />
            </View>
            <View style={styles.flex}>
              <Text style={styles.awTitle}>{item.title}</Text>
              {item.sub ? <Text style={styles.awSub}>{item.sub}</Text> : null}
            </View>
            <Chip tone={negative ? 'negative' : 'positive'}>
              {formatPoints(item.points)}
            </Chip>
          </View>
        );
      })}
      <View style={styles.awTotal}>
        <Text style={styles.metaText}>{copy.total}</Text>
        <Text style={[styles.awTotalNum, total < 0 && styles.negativeText]}>
          {total}
        </Text>
      </View>
    </View>
  );
}

/* ---------------------------------------------------------------- */
/* Milestones                                                        */
/* ---------------------------------------------------------------- */

/** Requirement checklist (optional) and an «x من y · n%» bar. */
export function MilestoneProgress({
  current,
  target,
  label,
  requirements,
  showPercent = true,
}: {
  current: number;
  target: number;
  label: string;
  requirements?: readonly { met: boolean; text: string }[];
  showPercent?: boolean;
}) {
  const percent = target > 0 ? (current / target) * 100 : 0;
  return (
    <View style={styles.msp}>
      {requirements && requirements.length > 0 ? (
        <View style={styles.req}>
          {requirements.map((r, index) => (
            <View key={index} style={styles.reqRow}>
              <View style={[styles.reqDot, !r.met && styles.reqDotNo]}>
                <Icon
                  name={r.met ? 'check' : 'x'}
                  size={10}
                  color={r.met ? colors.onAccent : colors.negative}
                  strokeWidth={3}
                />
              </View>
              <Text style={[styles.reqText, !r.met && styles.reqTextNo]}>
                {r.text}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.barLabel}>
        <Text style={styles.barLabelText}>{label}</Text>
        <Text style={styles.barLabelText}>
          {showPercent
            ? progressLabel(current, target)
            : `${current} من ${target}`}
        </Text>
      </View>
      <ProgressBar percent={percent} height={6} tone="gradient" label={label} />
    </View>
  );
}

/** Highlighted achievement (gold-tinted tile with a medal). */
export function HighlightBadge({
  icon,
  title,
  sub,
}: {
  icon: IconName;
  title: string;
  sub: string;
}) {
  return (
    <View style={[styles.hlBadge, goldCardGradient]}>
      <View style={[styles.medal, micGradient]}>
        <Icon name={icon} size={26} color={colors.onAccent} strokeWidth={2} />
      </View>
      <Text style={styles.hlTitle}>{title}</Text>
      <Text style={styles.hlSub}>{sub}</Text>
    </View>
  );
}

export type Milestone = {
  key: string;
  icon: IconName;
  title: string;
  description: string;
  state: 'achieved' | 'progress' | 'locked';
  date?: string;
  current?: number;
  target?: number;
  /** Earned since the user last opened the badge list. */
  isNew?: boolean;
};

/** 80% or more of the way: worth a «قريب» nudge. */
function isNear(m: Milestone): boolean {
  return (
    m.state === 'progress' &&
    m.target !== undefined &&
    m.target > 0 &&
    (m.current ?? 0) / m.target >= 0.8
  );
}

const SEAL =
  'M52 4l12 9 15-1 5 14 13 8-4 14 4 14-13 8-5 14-15-1-12 9-12-9-15 1-5-14-13-8 4-14-4-14 13-8 5-14 15 1z';

/** Scalloped seal: gradient when earned, dashed outline when not. */
export function BadgeSeal({
  icon,
  earned,
  size = 64,
}: {
  icon: IconName;
  earned: boolean;
  size?: number;
}) {
  const id = `seal-${icon}`;
  return (
    <View style={{ width: size, height: size }} aria-hidden>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 104 104"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.leafDeep} />
            <Stop offset="1" stopColor={colors.leafBright} />
          </LinearGradient>
        </Defs>
        <Path
          d={SEAL}
          fill={earned ? `url(#${id})` : colors.borderSoft}
          stroke={earned ? 'none' : colors.border}
          strokeWidth={earned ? 0 : 2}
          {...(earned ? {} : { strokeDasharray: '6 5' })}
        />
      </Svg>
      <View style={styles.sealIcon}>
        <Icon
          name={earned ? icon : 'lock'}
          size={size * 0.36}
          color={earned ? colors.onAccent : colors.muted}
          strokeWidth={2.2}
        />
      </View>
    </View>
  );
}

/** Horizontal shelf of earned badges, newest first, with «جديد» tags. */
export function BadgeShelf({ badges }: { badges: readonly Milestone[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.shelf}
    >
      {badges.map((b) => (
        <View
          key={b.key}
          style={styles.shelfItem}
          accessible
          accessibilityLabel={`${b.title}${b.isNew ? `، ${copy.tagNew}` : ''}`}
        >
          <BadgeSeal icon={b.icon} earned />
          {b.isNew ? (
            <Animated.View {...enter(popIn)} style={styles.newTag}>
              <Text style={styles.newTagText}>{copy.tagNew}</Text>
            </Animated.View>
          ) : null}
          <Text style={styles.shelfTitle} numberOfLines={2}>
            {b.title}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

/** Milestone list row (Trophy Milestone Card rows). */
export function MilestoneRow({ milestone }: { milestone: Milestone }) {
  const { state } = milestone;
  return (
    <View style={styles.msRow}>
      <View
        style={[
          styles.msIcon,
          state === 'progress' && styles.msIconProgress,
          state === 'locked' && styles.msIconLocked,
        ]}
      >
        <Icon
          name={state === 'locked' ? 'lock' : milestone.icon}
          size={20}
          color={
            state === 'achieved'
              ? colors.onAccent
              : state === 'progress'
                ? colors.accent
                : colors.muted
          }
          strokeWidth={2}
        />
      </View>
      <View style={styles.flex}>
        <View style={styles.msTitleRow}>
          <Text
            style={[styles.msTitle, state === 'locked' && styles.mutedText]}
          >
            {milestone.title}
          </Text>
          {milestone.isNew ? (
            <Chip tone="positive">{copy.tagNew}</Chip>
          ) : milestone.date ? (
            <Text style={styles.msDate}>{milestone.date}</Text>
          ) : isNear(milestone) ? (
            <Chip tone="positive">{copy.tagNear}</Chip>
          ) : null}
        </View>
        <Text style={styles.msDesc}>{milestone.description}</Text>
        {state === 'progress' && milestone.target ? (
          <View style={styles.msBar}>
            <MilestoneProgress
              current={milestone.current ?? 0}
              target={milestone.target}
              label={copy.progress}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

/* ---------------------------------------------------------------- */
/* Ranking                                                           */
/* ---------------------------------------------------------------- */

/** Up / down / same pill with chevron or dash. */
export function RankChange({ delta }: { delta: number }) {
  const tone = delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';
  return (
    <View
      style={[
        styles.chg,
        tone === 'up' && styles.chgUp,
        tone === 'down' && styles.chgDown,
      ]}
      accessible
      accessibilityLabel={
        tone === 'same'
          ? 'بلا تغيير'
          : `${tone === 'up' ? 'صعد' : 'نزل'} ${Math.abs(delta)}`
      }
    >
      {tone === 'same' ? (
        <View style={styles.chgDash} />
      ) : (
        <View style={tone === 'up' ? styles.flip : null}>
          <Icon
            name="chevronDown"
            size={10}
            color={tone === 'up' ? colors.accent : colors.negative}
            strokeWidth={3}
          />
        </View>
      )}
      {tone === 'same' ? null : (
        <Text style={[styles.chgText, tone === 'down' && styles.negativeText]}>
          {Math.abs(delta)}
        </Text>
      )}
    </View>
  );
}

/** Rank, avatar, name with change chip, byline, points; `isMe` highlight. */
export function RankRow({
  rank,
  initial,
  name,
  change,
  byline,
  points,
  isMe,
  compact,
  rankTone,
}: {
  rank: number;
  initial: string;
  name: string;
  change: number;
  byline: ReactNode;
  points: number;
  isMe?: boolean;
  compact?: boolean;
  rankTone?: 'gold' | undefined;
}) {
  return (
    <View
      style={[
        styles.rankRow,
        compact && styles.rankRowCompact,
        isMe && styles.rankRowMe,
      ]}
      accessible
      accessibilityLabel={`${rank}، ${name}${isMe ? ` ${copy.you}` : ''}، ${groupedNumber(points)} نقطة`}
    >
      <Text style={[styles.rank, rankTone === 'gold' && styles.rankGold]}>
        {rank}
      </Text>
      <Avatar
        initial={initial}
        size={compact ? 32 : 36}
        tone={isMe ? 'accent' : 'soft'}
      />
      <View style={styles.flex}>
        <View style={styles.rankName}>
          <Text style={styles.rankNameText}>{name}</Text>
          {isMe ? <Text style={styles.you}>{copy.you}</Text> : null}
          {/* No change data reads as noise on every row: hide the dash. */}
          {change !== 0 ? <RankChange delta={change} /> : null}
        </View>
        {typeof byline === 'string' ? (
          <Text style={[styles.byline, compact && styles.bylineAccent]}>
            {byline}
          </Text>
        ) : (
          byline
        )}
      </View>
      <Text style={styles.rankPoints}>
        {typeof points === 'number' ? groupedNumber(points) : points}
      </Text>
    </View>
  );
}

export type PodiumEntry = {
  rank: number;
  name: string;
  initial: string;
  points: number;
};

/** 2-1-3 podium with medal markers and pedestals (72 / 52 / 38). */
export function LeaderboardPodium({ top }: { top: readonly PodiumEntry[] }) {
  const order = [top[1], top[0], top[2]];
  return (
    <View style={styles.podium}>
      {order.map((entry, index) => {
        if (!entry) return <View key={index} style={styles.pod} />;
        const first = entry.rank === 1;
        const medal =
          entry.rank === 1
            ? styles.medalGold
            : entry.rank === 2
              ? styles.medalSilver
              : styles.medalBronze;
        const medalText =
          entry.rank === 1
            ? colors.goldInk
            : entry.rank === 2
              ? colors.silverInk
              : colors.bronzeInk;
        return (
          <View key={entry.rank} style={[styles.pod, first && styles.podFirst]}>
            <View>
              <Avatar
                initial={entry.initial}
                size={first ? 64 : 52}
                tone={first ? 'gradient' : 'brand'}
              />
              <View style={[styles.medalDot, medal]}>
                <Text style={[styles.medalNum, { color: medalText }]}>
                  {entry.rank}
                </Text>
              </View>
            </View>
            <Text style={styles.podName} numberOfLines={1}>
              {entry.name}
            </Text>
            <Text style={styles.podScore}>{groupedNumber(entry.points)}</Text>
            <View
              style={[
                styles.pedestal,
                { height: first ? 72 : entry.rank === 2 ? 52 : 38 },
                first && styles.pedestalFirst,
              ]}
            >
              <Text
                style={[styles.pedestalNum, first && styles.pedestalNumFirst]}
              >
                {entry.rank}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  flip: { transform: [{ rotate: '180deg' }] },
  between: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  mutedText: { color: colors.muted },
  negativeText: { color: colors.negative },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.card,
    borderWidth: 1,
    boxShadow: elevation.card,
    padding: space.lg,
  },
  cardTitle: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    textAlign: 'right',
  },
  flame: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    justifyContent: 'center',
  },
  flameMuted: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderWidth: 1.5,
  },
  streakPill: {
    alignItems: 'baseline',
    backgroundColor: colors.goldSoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  streakPillNum: {
    color: colors.goldInk,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.stat,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.stat * 1.2,
  },
  streakPillUnit: {
    color: colors.goldInk,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
  },
  week: { flexDirection: 'row', gap: 4 },
  weekDay: { alignItems: 'center', flex: 1, gap: 4 },
  weekDot: {
    alignItems: 'center',
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.accent },
  dotDoneHalo: { boxShadow: `0 0 0 3px ${colors.accentSoft}` },
  dotMissed: {
    backgroundColor: colors.surface,
    borderColor: colors.negativeLine,
    borderStyle: 'dashed',
    borderWidth: 1.5,
  },
  dotToday: {
    backgroundColor: colors.surface,
    borderColor: colors.accent,
    borderWidth: 2,
    boxShadow: elevation.focusRing,
  },
  dotTodayDone: { boxShadow: elevation.focusRing },
  weekLabel: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: 12,
    lineHeight: 13,
    textAlign: 'center',
  },
  weekLabelLg: { fontSize: typeScale.micro, lineHeight: 15 },
  weekLabelToday: { color: colors.accent, fontFamily: appFonts.uiBold },
  badge: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.tile,
    borderWidth: 1,
    flex: 1,
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: space.md,
  },
  badgeBroken: { backgroundColor: colors.borderSoft },
  badgeUp: {
    borderColor: colors.brandBorder,
    ...goldCardGradient,
  },
  badgeNum: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    lineHeight: 26,
  },
  badgeNumBroken: {
    color: colors.muted,
    textDecorationLine: 'line-through',
  },
  badgeTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    lineHeight: 16,
    textAlign: 'center',
  },
  flamePill: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  flamePillText: {
    color: colors.goldInk,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
  },
  seg: {
    backgroundColor: colors.borderSoft,
    borderRadius: 12,
    flexDirection: 'row',
    gap: 4,
    marginBottom: 4,
    marginTop: space.md,
    padding: 4,
  },
  segItem: {
    alignItems: 'center',
    borderRadius: 9,
    flex: 1,
    justifyContent: 'center',
    minHeight: 34,
    paddingHorizontal: 4,
  },
  segItemOn: { backgroundColor: colors.surface, boxShadow: elevation.card },
  segLabel: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    textAlign: 'center',
  },
  segLabelOn: { color: colors.accent },
  skMain: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: space.lg,
    marginTop: 14,
  },
  skNum: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: typeScale.hero,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.hero,
    textAlign: 'right',
  },
  skUnit: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    marginTop: 4,
    textAlign: 'right',
  },
  stats: { flexDirection: 'row', gap: 10, marginTop: space.lg },
  stat: {
    backgroundColor: colors.borderSoft,
    borderRadius: 12,
    flex: 1,
    paddingHorizontal: space.md,
    paddingVertical: 10,
  },
  statNum: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.section * 1.2,
    textAlign: 'right',
  },
  statLabel: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    textAlign: 'right',
  },
  how: {
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    marginTop: space.md,
    paddingTop: 4,
  },
  howBtn: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  howBtnText: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
  },
  howBody: { gap: space.sm, paddingBottom: 4 },
  howRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 10 },
  howNum: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    height: 22,
    lineHeight: 22,
    overflow: 'hidden',
    textAlign: 'center',
    width: 22,
  },
  howText: {
    color: colors.textSecondary,
    flex: 1,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    textAlign: 'right',
  },
  pb: {
    alignItems: 'center',
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 6,
    paddingEnd: 12,
    paddingStart: 6,
    paddingVertical: 5,
  },
  pbIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentBright,
    borderRadius: radius.pill,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  pbIconNeg: { backgroundColor: colors.negative },
  pbValue: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  pbLabel: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
  },
  aw: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    paddingVertical: 10,
  },
  awDivider: { borderColor: colors.borderSoft, borderTopWidth: 1 },
  awIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  awIconNeg: { backgroundColor: colors.negativeSoft },
  awTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  awSub: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    textAlign: 'right',
  },
  awTotal: {
    alignItems: 'center',
    borderColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: space.md,
  },
  awTotalNum: {
    color: colors.accent,
    fontFamily: appFonts.display,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
  msp: { gap: 4 },
  req: { gap: 6, marginBottom: 6 },
  reqRow: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  reqDot: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    height: 16,
    justifyContent: 'center',
    width: 16,
  },
  reqDotNo: {
    backgroundColor: colors.surface,
    borderColor: colors.negativeLine,
    borderStyle: 'dashed',
    borderWidth: 1.5,
  },
  reqText: {
    color: colors.textSecondary,
    flex: 1,
    fontFamily: appFonts.ui,
    fontSize: 13,
    textAlign: 'right',
  },
  reqTextNo: { color: colors.muted },
  barLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  barLabelText: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
  },
  sealIcon: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  shelf: { gap: space.md, paddingVertical: space.xs },
  shelfItem: { alignItems: 'center', gap: 6, width: 84 },
  shelfTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  newTag: {
    backgroundColor: colors.accent,
    borderColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    paddingHorizontal: 8,
    paddingVertical: 1,
    position: 'absolute',
    top: -4,
  },
  newTagText: {
    color: colors.onAccent,
    fontFamily: appFonts.uiBold,
    fontSize: 11,
    lineHeight: 15,
  },
  hlBadge: {
    alignItems: 'center',
    borderColor: colors.brandBorder,
    borderRadius: radius.tile,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 14,
  },
  medal: {
    alignItems: 'center',
    backgroundColor: colors.accentBright,
    borderRadius: 18,
    boxShadow: elevation.mic,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  hlTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    textAlign: 'center',
  },
  hlSub: {
    color: colors.goldInk,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    textAlign: 'center',
  },
  msRow: {
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: space.md,
    paddingVertical: space.md,
  },
  msIcon: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 14,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  msIconProgress: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.leafPale,
    borderStyle: 'dashed',
    borderWidth: 1.5,
  },
  msIconLocked: {
    backgroundColor: colors.borderSoft,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderWidth: 1.5,
  },
  msTitleRow: {
    flexDirection: 'row',
    gap: space.sm,
    justifyContent: 'space-between',
  },
  msTitle: {
    color: colors.text,
    flexShrink: 1,
    fontFamily: appFonts.uiBold,
    fontSize: 15,
    textAlign: 'right',
  },
  msDate: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
  },
  msDesc: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: 13,
    lineHeight: 13 * 1.5,
    textAlign: 'right',
  },
  msBar: { marginTop: 4 },
  chg: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 2,
    minHeight: 18,
    paddingHorizontal: 6,
  },
  chgUp: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.brandBorder,
  },
  chgDown: {
    backgroundColor: colors.negativeSoft,
    borderColor: colors.negativeLineSoft,
  },
  chgDash: { backgroundColor: colors.muted, height: 2, width: 8 },
  chgText: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  rankRow: {
    alignItems: 'center',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: space.sm,
    paddingVertical: 9,
  },
  rankRowCompact: { paddingHorizontal: 6, paddingVertical: space.sm },
  rankRowMe: {
    borderColor: colors.accent,
    borderWidth: 1.5,
    ...brandCardGradient,
  },
  rank: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    width: 24,
  },
  rankGold: { color: colors.goldInk },
  rankName: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  rankNameText: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
  },
  you: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: 12,
  },
  byline: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    textAlign: 'right',
  },
  bylineAccent: { color: colors.accent, fontFamily: appFonts.uiBold },
  rankPoints: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  podium: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: space.sm,
    marginBottom: 14,
    marginTop: 18,
  },
  pod: { alignItems: 'center', flex: 1, gap: 6 },
  podFirst: { flex: 1.15 },
  medalDot: {
    alignItems: 'center',
    borderColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    bottom: -6,
    height: 24,
    left: -6,
    justifyContent: 'center',
    position: 'absolute',
    width: 24,
  },
  medalGold: { backgroundColor: colors.gold },
  medalSilver: { backgroundColor: colors.silver },
  medalBronze: { backgroundColor: colors.bronze },
  medalNum: { fontFamily: appFonts.uiBold, fontSize: typeScale.micro },
  podName: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    textAlign: 'center',
  },
  podScore: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
  },
  pedestal: {
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: colors.accentSoft,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    justifyContent: 'center',
  },
  pedestalFirst: { backgroundColor: colors.goldSoft },
  pedestalNum: {
    color: colors.accent,
    fontFamily: appFonts.display,
    fontSize: 20,
  },
  pedestalNumFirst: { color: colors.goldInk },
});
