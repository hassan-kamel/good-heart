import { BADGES, badgeByKey } from '@good-heart/core';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { haptic } from '../lib/haptics';
import type { BadgeTier } from '../lib/types';
import { StarSeal } from './badge-seal';

/** What a badge ceremony shows. */
export type CeremonyBadge = {
  key: string;
  tier: BadgeTier;
  xp: number;
  /** A ladder rung: the seal turns over from the previous tier. */
  fromTier?: BadgeTier;
  /** A secret badge: the seal turns over from «؟». */
  secret?: boolean;
};

/** Ceremony data for a badge the API just awarded. */
export function ceremonyFor(earned: {
  key: string;
  tier: BadgeTier;
  xp: number;
}): CeremonyBadge {
  const def = badgeByKey(earned.key);
  const out: CeremonyBadge = {
    key: earned.key,
    tier: earned.tier,
    xp: earned.xp,
  };
  if (def?.secret) out.secret = true;
  if (def?.ladder) {
    const rungs = BADGES.filter((b) => b.ladder === def.ladder).sort(
      (a, b) => a.target - b.target,
    );
    const prev = rungs[rungs.findIndex((r) => r.key === def.key) - 1];
    if (prev) out.fromTier = prev.tier;
  }
  return out;
}

/** True when the ceremony turns the seal over (tier climb or secret). */
export function ceremonyTurns(b: CeremonyBadge): boolean {
  return b.fromTier !== undefined || b.secret === true;
}

/** Wait before the seal turns, and how long the turn takes (ms). */
export const TURN_DELAY = 650;
export const TURN_MS = 700;

const SIZE = 120;

/**
 * The seal in the middle of a badge ceremony. A plain badge just sits there
 * (the sheet stamps it in). A ladder rung shows the old tier, then turns
 * over to the new one; a secret badge turns over from «؟». A heavy haptic
 * marks the turn and a success haptic lands with the new face.
 */
export function BadgeStage({ badge }: { badge: CeremonyBadge }) {
  const reduce = useReducedMotion();
  const turns = ceremonyTurns(badge);
  const p = useSharedValue(turns && !reduce ? 0 : 1);

  useEffect(() => {
    if (!turns) return;
    if (reduce) {
      p.value = 1;
      haptic.success();
      return;
    }
    p.value = 0;
    p.value = withDelay(
      TURN_DELAY,
      withTiming(1, { duration: TURN_MS, easing: Easing.inOut(Easing.cubic) }),
    );
    const mid = setTimeout(haptic.impact, TURN_DELAY + TURN_MS / 2);
    const end = setTimeout(haptic.success, TURN_DELAY + TURN_MS);
    return () => {
      clearTimeout(mid);
      clearTimeout(end);
    };
  }, [badge.key, turns, reduce, p]);

  const front = useAnimatedStyle(() => ({
    opacity: p.value < 0.5 ? 1 : 0,
    transform: [
      { perspective: 600 },
      { rotateY: `${interpolate(p.value, [0, 0.5], [0, 90], 'clamp')}deg` },
    ],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: p.value >= 0.5 ? 1 : 0,
    transform: [
      { perspective: 600 },
      { rotateY: `${interpolate(p.value, [0.5, 1], [-90, 0], 'clamp')}deg` },
      { scale: interpolate(p.value, [0.5, 0.85, 1], [0.9, 1.08, 1], 'clamp') },
    ],
  }));

  const earned = {
    key: badge.key,
    tier: badge.tier,
    earned: true,
    secret: badge.secret === true,
  };
  if (!turns) return <StarSeal badge={earned} size={SIZE} showRing={false} />;

  const before = badge.secret
    ? { ...earned, earned: false, progress: 1, target: 1 }
    : { ...earned, tier: badge.fromTier ?? badge.tier };
  return (
    <View style={styles.box}>
      <Animated.View style={[StyleSheet.absoluteFill, front]}>
        <StarSeal badge={before} size={SIZE} showRing={false} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, back]}>
        <StarSeal badge={earned} size={SIZE} showRing={false} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE },
});
