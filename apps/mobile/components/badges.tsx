import { colors, radius, space, typeScale } from '@good-heart/design-system';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { copy } from '../lib/copy';
import { appFonts } from '../lib/fonts';
import { haptic } from '../lib/haptics';
import { hijriDayMonth } from '../lib/hijri';
import { useLocale } from '../lib/i18n/locale-context';
import type { BadgeListItem, EarnedBadge } from '../lib/types';
import { ceremonyFor } from './badge-ceremony';
import { BADGE_TIER_COLORS, StarSeal } from './badge-seal';
import { Icon } from './icons';
import {
  PressableScale,
  enter,
  popIn,
  type CelebrationContent,
} from './motion';
import { Chip, ProgressBar } from './ui';

type BadgeText = { title: string; desc: string };

/** Title and description; a secret badge stays hidden until earned. */
export function badgeText(b: Pick<BadgeListItem, 'key' | 'secret' | 'earned'>) {
  if (b.secret && !b.earned) {
    return { title: copy.badgeSecretTitle, desc: copy.badgeSecretDesc };
  }
  const all = copy.badges as Readonly<Record<string, BadgeText>>;
  return all[b.key] ?? { title: b.key, desc: '' };
}

function badgeRef(key: string): string | null {
  const refs = copy.badgeRefs as Readonly<Record<string, string>>;
  return refs[key] ?? null;
}

/**
 * Celebration for a badge the API just awarded: a ladder rung turns over
 * from its previous tier, a secret turns over from «؟».
 */
export function badgeCelebration(earned: EarnedBadge): CelebrationContent {
  const badge = ceremonyFor(earned);
  const { title: name, desc } = badgeText({
    key: earned.key,
    secret: false,
    earned: true,
  });
  const note = badgeRef(earned.key);
  const sound =
    earned.key === 'comeback'
      ? 'comeback'
      : earned.tier === 'noor'
        ? 'badgeNoor'
        : badge.fromTier || badge.secret
          ? 'badgeTurn'
          : 'badge';
  return {
    sound,
    icon: 'trophy',
    badge,
    title: badge.secret
      ? copy.celebrateSecretTitle(name)
      : badge.fromTier
        ? copy.celebrateTierTitle(name)
        : copy.celebrateBadgeTitle(name),
    subtitle: desc,
    tag: badge.secret
      ? copy.celebrateSecretTag
      : copy.celebrateTierTag(copy.badgeTiers[earned.tier]),
    xpLabel: copy.badgeXp(earned.xp),
    dua: copy.celebrateDua,
    cta: copy.celebrateCta,
    ...(note ? { note } : {}),
  };
}

const TIER_RANK = { leaf: 0, silver: 1, gold: 2, noor: 3 } as const;

/**
 * Badge celebrations for one save, quietest first so the highest tier
 * lands last. More than `max` folds the rest into one summary card.
 */
export function badgeCelebrations(
  earned: readonly EarnedBadge[],
  max = 3,
): CelebrationContent[] {
  const sorted = [...earned].sort(
    (a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier],
  );
  const shown = sorted.length > max ? sorted.slice(-max) : sorted;
  const rest = sorted.length - shown.length;
  const out = shown.map(badgeCelebration);
  if (rest > 0) {
    out.unshift({
      icon: 'trophy',
      title: copy.celebrateMoreTitle(rest),
      subtitle: copy.celebrateMoreBody,
      cta: copy.celebrateCta,
    });
  }
  return out;
}

/** 80% or more of the way, and not secret: worth a «قريب» nudge. */
export function isNearBadge(b: BadgeListItem): boolean {
  return !b.earned && !b.secret && b.target > 0 && b.progress / b.target >= 0.8;
}

/** Unearned, visible badges with progress, closest to done first. */
export function nearestBadges(
  list: readonly BadgeListItem[],
  n: number,
): BadgeListItem[] {
  return list
    .filter((b) => !b.earned && !b.secret && b.progress > 0)
    .sort((a, b) => b.progress / b.target - a.progress / a.target)
    .slice(0, n);
}

/** Earned badges, new first, then most recent. */
export function earnedBadges(list: readonly BadgeListItem[]): BadgeListItem[] {
  return list
    .filter((b) => b.earned)
    .sort(
      (a, b) =>
        Number(b.isNew) - Number(a.isNew) ||
        (b.earnedOn ?? '').localeCompare(a.earnedOn ?? ''),
    );
}

function NewTag() {
  return (
    <Animated.View {...enter(popIn)} style={styles.newTag}>
      <Text style={styles.newTagText}>{copy.tagNew}</Text>
    </Animated.View>
  );
}

/** Grid tile: seal, title, and one line of status. */
export function BadgeTile({
  badge,
  onPress,
  onLongPress,
  index = 0,
}: {
  badge: BadgeListItem;
  onPress: (b: BadgeListItem) => void;
  /** Dev only: preview the ceremony for this badge. */
  onLongPress?: ((b: BadgeListItem) => void) | undefined;
  index?: number;
}) {
  const { locale } = useLocale();
  const { title } = badgeText(badge);
  const status = badge.earned
    ? badge.earnedOn
      ? hijriDayMonth(badge.earnedOn, locale)
      : copy.tagEarned
    : badge.secret
      ? null
      : copy.badgeProgress(badge.progress, badge.target);
  return (
    <PressableScale
      style={styles.tile}
      onPress={() => {
        haptic.tap();
        onPress(badge);
      }}
      {...(onLongPress ? { onLongPress: () => onLongPress(badge) } : {})}
      accessibilityRole="button"
      accessibilityLabel={`${title}${badge.isNew ? `${copy.comma}${copy.tagNew}` : ''}${status ? `${copy.comma}${status}` : ''}`}
    >
      <View>
        <StarSeal badge={badge} size={68} delay={Math.min(index, 12) * 40} />
        {badge.isNew ? <NewTag /> : null}
      </View>
      <Text
        style={[styles.tileTitle, !badge.earned && styles.mutedText]}
        numberOfLines={2}
      >
        {title}
      </Text>
      {isNearBadge(badge) ? (
        <Chip tone="positive">{copy.tagNear}</Chip>
      ) : status ? (
        <Text style={styles.tileMeta}>{status}</Text>
      ) : null}
    </PressableScale>
  );
}

/** Horizontal shelf of earned badges. */
export function BadgeStarShelf({
  badges,
  onPress,
}: {
  badges: readonly BadgeListItem[];
  onPress: (b: BadgeListItem) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.shelf}
    >
      {badges.map((b, i) => (
        <BadgeTile key={b.key} badge={b} onPress={onPress} index={i} />
      ))}
    </ScrollView>
  );
}

/** Compact row for «الأقرب إليك»: seal, title, bar, count left. */
export function BadgeNearRow({
  badge,
  onPress,
}: {
  badge: BadgeListItem;
  onPress: (b: BadgeListItem) => void;
}) {
  const { title, desc } = badgeText(badge);
  const left = badge.target - badge.progress;
  return (
    <Pressable
      style={styles.nearRow}
      onPress={() => {
        haptic.tap();
        onPress(badge);
      }}
      accessibilityRole="button"
      accessibilityLabel={`${title}${copy.comma}${copy.badgeRemaining(left)}`}
    >
      <StarSeal badge={badge} size={52} />
      <View style={styles.flex}>
        <View style={styles.between}>
          <Text style={styles.nearTitle}>{title}</Text>
          <Text style={styles.tileMeta}>{copy.badgeRemaining(left)}</Text>
        </View>
        <Text style={styles.nearDesc} numberOfLines={1}>
          {desc}
        </Text>
        <ProgressBar
          percent={(badge.progress / badge.target) * 100}
          height={6}
          tone="gradient"
          label={title}
        />
      </View>
    </Pressable>
  );
}

/**
 * One ladder (e.g. Fajr 7 → 40 → 100 → 365) as connected rungs, so the
 * user sees the same badge climb tiers.
 */
export function BadgeLadder({
  rungs,
  onPress,
}: {
  rungs: readonly BadgeListItem[];
  onPress: (b: BadgeListItem) => void;
}) {
  const { direction } = useLocale();
  const current = rungs.find((r) => !r.earned);
  const n = rungs.length;
  // Track between the first and last seal centres; physical sides, so the
  // fill grows from the reading start in either direction.
  const inset = `${50 / n}%` as const;
  const lastEarned = rungs.reduce((m, r, i) => (r.earned ? i : m), -1);
  const fill =
    n > 1 && lastEarned > 0 ? (lastEarned / (n - 1)) * (100 - 100 / n) : 0;
  // Native resolves `start` from the layout direction; react-native-web
  // does not follow the document's dir, so pick the physical side there.
  const fromStart =
    Platform.OS !== 'web'
      ? { start: inset }
      : direction === 'rtl'
        ? { right: inset }
        : { left: inset };
  const fillTier =
    lastEarned >= 0 ? BADGE_TIER_COLORS[rungs[lastEarned]!.tier] : null;
  return (
    <View style={styles.ladder}>
      <View style={styles.ladderRow}>
        <View style={[styles.ladderTrack, { left: inset, right: inset }]} />
        {fill > 0 && fillTier ? (
          <View
            style={[
              styles.ladderTrack,
              fromStart,
              { width: `${fill}%`, backgroundColor: fillTier.b },
            ]}
          />
        ) : null}
        {rungs.map((r, i) => {
          const on = r.earned;
          return (
            <View key={r.key} style={styles.ladderCell}>
              <Pressable
                onPress={() => {
                  haptic.tap();
                  onPress(r);
                }}
                accessibilityRole="button"
                accessibilityLabel={badgeText(r).title}
                style={[
                  styles.ladderSeal,
                  r === current && styles.ladderSealCurrent,
                ]}
              >
                <StarSeal badge={r} size={56} delay={i * 120} />
              </Pressable>
              <Text style={[styles.ladderTarget, !on && styles.mutedText]}>
                {r.target}
              </Text>
              <Text style={styles.ladderTier}>{copy.badgeTiers[r.tier]}</Text>
            </View>
          );
        })}
      </View>
      {current ? (
        <ProgressBar
          percent={(current.progress / current.target) * 100}
          height={6}
          tone="gradient"
          label={badgeText(current).title}
        />
      ) : null}
    </View>
  );
}

/** Bottom sheet with the badge's full story. */
export function BadgeDetailSheet({
  badge,
  onClose,
}: {
  badge: BadgeListItem | null;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  if (!badge) return null;
  const { title, desc } = badgeText(badge);
  const ref = badge.secret && !badge.earned ? null : badgeRef(badge.key);
  const tier = BADGE_TIER_COLORS[badge.tier];
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.overlay}
          onPress={onClose}
          accessibilityLabel={copy.close}
        />
        <View style={styles.sheet} role="dialog" aria-label={title}>
          <Pressable
            onPress={onClose}
            style={styles.close}
            accessibilityRole="button"
            accessibilityLabel={copy.close}
            hitSlop={12}
          >
            <Icon name="x" size={20} color={colors.muted} />
          </Pressable>
          <StarSeal badge={badge} size={128} />
          <View style={styles.sheetChips}>
            <Text
              style={[
                styles.tierChip,
                {
                  color: tier.ink,
                  borderColor: tier.b,
                  backgroundColor: tier.core,
                },
              ]}
            >
              {copy.badgeTiers[badge.tier]}
            </Text>
            <Chip tone="mute">{copy.badgeXp(badge.xp)}</Chip>
          </View>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Text style={styles.sheetDesc}>{desc}</Text>
          {ref ? <Text style={styles.sheetRef}>{ref}</Text> : null}
          {badge.earned ? (
            badge.earnedOn ? (
              <Text style={styles.sheetEarned}>
                {copy.badgeEarnedOn(hijriDayMonth(badge.earnedOn, locale))}
              </Text>
            ) : null
          ) : badge.secret ? null : (
            <View style={styles.sheetBar}>
              <View style={styles.between}>
                <Text style={styles.tileMeta}>{copy.progress}</Text>
                <Text style={styles.tileMeta}>
                  {copy.badgeProgress(badge.progress, badge.target)}
                </Text>
              </View>
              <ProgressBar
                percent={(badge.progress / badge.target) * 100}
                height={8}
                tone="gradient"
                label={copy.progress}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space.xs },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  mutedText: { color: colors.muted },
  shelf: { gap: space.md, paddingVertical: space.xs },
  tile: {
    width: 96,
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.sm,
  },
  tileTitle: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 17,
  },
  tileMeta: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
  newTag: {
    position: 'absolute',
    top: -2,
    start: -6,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  newTagText: {
    fontFamily: appFonts.uiBold,
    fontSize: 10,
    color: colors.onAccent,
  },
  nearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
  nearTitle: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    color: colors.text,
  },
  nearDesc: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    color: colors.muted,
  },
  ladder: { gap: space.md },
  ladderRow: { flexDirection: 'row', justifyContent: 'space-between' },
  ladderCell: { flex: 1, alignItems: 'center', gap: 2 },
  ladderTrack: {
    position: 'absolute',
    top: 33,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  ladderSeal: { borderRadius: radius.pill, padding: 3 },
  ladderSealCurrent: {
    backgroundColor: colors.accentSoft,
  },
  ladderTarget: {
    fontFamily: appFonts.display,
    fontSize: typeScale.section,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  ladderTier: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    color: colors.muted,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
  },
  modalRoot: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
    paddingBottom: space.xxl + space.lg,
    alignItems: 'center',
    gap: space.sm,
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  close: { position: 'absolute', top: space.lg, end: space.lg },
  sheetChips: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  tierChip: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  sheetTitle: {
    fontFamily: appFonts.display,
    fontSize: typeScale.title,
    color: colors.text,
    textAlign: 'center',
  },
  sheetDesc: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 26,
  },
  sheetRef: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    color: colors.accent,
    textAlign: 'center',
    backgroundColor: colors.brandTint,
    borderRadius: radius.tile,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  sheetEarned: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    color: colors.accent,
  },
  sheetBar: { alignSelf: 'stretch', gap: space.xs, marginTop: space.sm },
});
