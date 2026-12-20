import { colors, elevation, radius, space } from '@good-heart/design-system';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  Keyframe,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { appFonts } from '../lib/fonts';
import { haptic } from '../lib/haptics';
import { playReward } from '../lib/sound';
import type { SoundEvent } from '../lib/sound-mode';
import {
  BadgeStage,
  TURN_DELAY,
  TURN_MS,
  ceremonyTurns,
  type CeremonyBadge,
} from './badge-ceremony';
import { BADGE_TIER_COLORS } from './badge-seal';
import { LEAF_PATH } from './brand';
import { Icon, type IconName } from './icons';

/**
 * Layout (entering/exiting) animations on react-native-web position the
 * node absolutely until the CSS animation ends, and a background or
 * throttled page may never end it. The product ships native; on web the
 * content simply appears.
 */
export const layoutMotion = Platform.OS !== 'web';

/** Spread onto an Animated component: `{...enter(FadeIn)}`. */
export function enter<T>(animation: T): { entering?: T } {
  return layoutMotion ? { entering: animation } : {};
}

export function exit<T>(animation: T): { exiting?: T } {
  return layoutMotion ? { exiting: animation } : {};
}

/** Shared timing scale (ms). Exits run at roughly 65% of their entry. */
export const motionMs = {
  press: 110,
  feedback: 180,
  emphasis: 320,
  celebrate: 1100,
} as const;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Pressed scale; 0.97 for cards and buttons, 0.92 for small icons. */
  to?: number;
  /** Fire a light haptic on press (primary actions only). */
  haptics?: boolean;
  children?: ReactNode;
};

/**
 * Pressable with a spring scale instead of an instant opacity flip. Layout
 * bounds never change, so neighbours do not jitter.
 */
export function PressableScale({
  style,
  to = 0.97,
  haptics = false,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  children,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const reduce = useReducedMotion();
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        if (!reduce) {
          scale.value = withTiming(to, {
            duration: motionMs.press,
            easing: Easing.out(Easing.quad),
          });
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, { duration: 300, dampingRatio: 0.6 });
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptics) haptic.tap();
        onPress?.(e);
      }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}

/**
 * First-mount entrance: rise 8pt and fade, staggered 40ms per index.
 * Layout animations follow the system Reduce Motion setting by default.
 */
export function Enter({
  index = 0,
  style,
  children,
}: {
  index?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Animated.View
      {...enter(
        FadeInDown.delay(Math.min(index, 8) * 40)
          .duration(motionMs.emphasis)
          .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] }),
      )}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Pops a child in with a short overshoot; used for check marks and tags. */
export const popIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.5 }] },
  60: { opacity: 1, transform: [{ scale: 1.12 }] },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.out(Easing.quad),
  },
}).duration(motionMs.emphasis);

/**
 * "+39" that rises and fades whenever `trigger` changes to a new non-null
 * value. Absolutely positioned: place it inside a relative parent.
 */
export function FloatUp({
  text,
  trigger,
  style,
}: {
  text: string;
  trigger: number | string | null;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useSharedValue(1);
  const reduce = useReducedMotion();
  const last = useRef(trigger);
  useEffect(() => {
    if (trigger == null || trigger === last.current) return;
    last.current = trigger;
    t.value = 0;
    t.value = withTiming(1, {
      duration: reduce ? 1 : 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [trigger, reduce, t]);
  const animated = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.15, 0.7, 1], [0, 1, 1, 0]),
    transform: [{ translateY: interpolate(t.value, [0, 1], [4, -26]) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.float, style, animated]}>
      <Text style={styles.floatText}>{text}</Text>
    </Animated.View>
  );
}

/** Counts from the previous value to `target`; instant under Reduce Motion. */
export function useCountUp(target: number, duration = 700): number {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    from.current = target;
    if (reduce || start === target) {
      setShown(target);
      return;
    }
    let frame = 0;
    const began = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - began) / duration);
      const eased = 1 - (1 - p) ** 3;
      setShown(Math.round(start + (target - start) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduce]);
  return shown;
}

/** Soft breathing loop for "still open" states (the streak flame). */
export function Breathe({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const on = active && !reduce;
  return (
    <Animated.View
      style={
        on
          ? {
              animationName: {
                '0%': { transform: [{ scale: 1 }] },
                '50%': { transform: [{ scale: 1.06 }] },
                '100%': { transform: [{ scale: 1 }] },
              },
              animationDuration: '2.4s',
              animationTimingFunction: 'ease-in-out',
              animationIterationCount: 'infinite',
            }
          : undefined
      }
    >
      {children}
    </Animated.View>
  );
}

const BURST = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
  const dist = 110 + (i % 4) * 26;
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist * 0.8,
    fall: 70 + (i % 3) * 40,
    spin: (i % 2 ? 1 : -1) * (160 + i * 14),
    size: 14 + (i % 4) * 5,
    tint: ['#15803D', '#22C55E', '#4ADE80', '#86EFAC'][i % 4] ?? '#22C55E',
  };
});

function BurstLeaf({
  leaf,
  progress,
  tint,
}: {
  leaf: (typeof BURST)[number];
  progress: SharedValue<number>;
  tint?: string | undefined;
}) {
  const animated = useAnimatedStyle(() => {
    const p = progress.value;
    const out = Math.min(1, p / 0.45);
    const ease = 1 - (1 - out) ** 3;
    return {
      opacity: interpolate(p, [0, 0.08, 0.75, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: leaf.dx * ease },
        { translateY: leaf.dy * ease + leaf.fall * Math.max(0, p - 0.35) },
        { rotate: `${leaf.spin * p}deg` },
        { scale: interpolate(p, [0, 0.2, 1], [0.3, 1, 0.8]) },
      ],
    };
  });
  return (
    <Animated.View style={[styles.leaf, animated]} pointerEvents="none">
      <Svg width={leaf.size} height={leaf.size} viewBox="0 0 24 24">
        <Path d={LEAF_PATH} fill={tint ?? leaf.tint} />
      </Svg>
    </Animated.View>
  );
}

const stamp = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.6 }, { rotate: '-8deg' }] },
  55: { opacity: 1, transform: [{ scale: 1.08 }, { rotate: '2deg' }] },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }, { rotate: '0deg' }],
    easing: Easing.out(Easing.quad),
  },
}).duration(520);

export type CelebrationContent = {
  icon: IconName;
  title: string;
  subtitle: string;
  tag?: string;
  cta: string;
  /** A badge ceremony: the tier's star seal replaces the icon. */
  badge?: CeremonyBadge;
  /** A short source line under the subtitle (a hadith reference). */
  note?: string;
  /** Points pill, e.g. «+120 نقطة». */
  xpLabel?: string;
  /** Closing line, e.g. «تقبّل الله منك». */
  dua?: string;
  /** Reward sound, in the user's chosen sound mode. */
  sound?: SoundEvent;
};

/**
 * Full-screen reward moment: leaves burst out of the badge, the badge
 * stamps in, and a success haptic fires once. Reduce Motion keeps the
 * sheet and drops the burst.
 */
export function Celebration({
  content,
  onClose,
}: {
  content: CelebrationContent | null;
  onClose: () => void;
}) {
  const progress = useSharedValue(0);
  const reduce = useReducedMotion();
  const badge = content?.badge;
  // A turning seal fires its own success haptic when the new face lands.
  const turns = badge ? ceremonyTurns(badge) : false;
  const tier = badge ? BADGE_TIER_COLORS[badge.tier] : null;
  const noor = badge?.tier === 'noor';
  useEffect(() => {
    if (!content) return;
    if (turns) haptic.tap();
    else haptic.success();
    if (content.sound) playReward(content.sound);
    progress.value = 0;
    if (!reduce) {
      progress.value = withDelay(
        turns ? TURN_DELAY + TURN_MS * 0.6 : 120,
        withTiming(1, { duration: motionMs.celebrate * (noor ? 1.9 : 1.4) }),
      );
    }
  }, [content, reduce, progress, turns, noor]);
  const glow = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.2, 1], [0, 0.9, 0.35]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.6, 1.25]) }],
  }));
  // Noor only: a second, wider halo of light that keeps breathing out.
  const halo = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.3, 1], [0, 0.55, 0]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.8, 1.9]) }],
  }));
  return (
    <Modal
      visible={content !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.scrim}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={content?.cta}
        />
        {content ? (
          <Animated.View
            {...enter(FadeIn.duration(motionMs.feedback))}
            {...exit(FadeOut.duration(120))}
            style={styles.sheet}
          >
            <View style={styles.stage}>
              {noor ? (
                <Animated.View
                  style={[
                    styles.glow,
                    styles.halo,
                    { borderColor: '#FCD34D' },
                    halo,
                  ]}
                />
              ) : null}
              <Animated.View
                style={[
                  styles.glow,
                  tier ? { backgroundColor: tier.glow } : null,
                  glow,
                ]}
              />
              {reduce
                ? null
                : BURST.map((leaf, i) => (
                    <BurstLeaf
                      key={i}
                      leaf={leaf}
                      progress={progress}
                      tint={tier?.fx[i % tier.fx.length]}
                    />
                  ))}
              {badge ? (
                <Animated.View {...(turns ? {} : enter(stamp))}>
                  <BadgeStage badge={badge} />
                </Animated.View>
              ) : (
                <Animated.View {...enter(stamp)} style={styles.badge}>
                  <Svg
                    width={104}
                    height={104}
                    viewBox="0 0 104 104"
                    style={StyleSheet.absoluteFill}
                  >
                    <Defs>
                      <LinearGradient id="cel" x1="0" y1="0" x2="1" y2="1">
                        <Stop offset="0" stopColor="#15803D" />
                        <Stop offset="0.55" stopColor="#22C55E" />
                        <Stop offset="1" stopColor="#4ADE80" />
                      </LinearGradient>
                    </Defs>
                    <Path
                      d="M52 4l12 9 15-1 5 14 13 8-4 14 4 14-13 8-5 14-15-1-12 9-12-9-15 1-5-14-13-8 4-14-4-14 13-8 5-14 15 1z"
                      fill="url(#cel)"
                    />
                  </Svg>
                  <View style={styles.badgeIcon}>
                    <Icon
                      name={content.icon}
                      size={40}
                      color="#FFFFFF"
                      strokeWidth={2.2}
                    />
                  </View>
                </Animated.View>
              )}
            </View>
            {content.tag ? (
              <Animated.View {...enter(popIn.delay(380))} style={styles.tag}>
                <Text style={styles.tagText}>{content.tag}</Text>
              </Animated.View>
            ) : null}
            <Animated.Text
              {...enter(FadeInDown.delay(260).duration(motionMs.emphasis))}
              style={styles.title}
              accessibilityRole="header"
            >
              {content.title}
            </Animated.Text>
            <Animated.Text
              {...enter(FadeInDown.delay(340).duration(motionMs.emphasis))}
              style={styles.subtitle}
            >
              {content.subtitle}
            </Animated.Text>
            {content.note ? (
              <Animated.Text
                {...enter(FadeInDown.delay(420).duration(motionMs.emphasis))}
                style={styles.note}
              >
                {content.note}
              </Animated.Text>
            ) : null}
            {content.xpLabel ? (
              <Animated.View
                {...enter(popIn.delay(turns ? TURN_DELAY + TURN_MS : 520))}
                style={styles.xp}
              >
                <Text style={styles.xpText}>{content.xpLabel}</Text>
              </Animated.View>
            ) : null}
            {content.dua ? (
              <Animated.Text
                {...enter(FadeIn.delay(700).duration(motionMs.emphasis))}
                style={styles.dua}
              >
                {content.dua}
              </Animated.Text>
            ) : null}
            <PressableScale
              haptics
              onPress={onClose}
              style={styles.cta}
              accessibilityRole="button"
            >
              <Text style={styles.ctaText}>{content.cta}</Text>
            </PressableScale>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

/** Pulses a value-change ring around a child (e.g. a week dot filling). */
export function usePulse(trigger: unknown) {
  const s = useSharedValue(1);
  const reduce = useReducedMotion();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) return;
    s.value = withSequence(
      withTiming(1.18, { duration: 140 }),
      withSpring(1, { duration: 360, dampingRatio: 0.5 }),
    );
  }, [trigger, reduce, s]);
  return useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
}

const styles = StyleSheet.create({
  float: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  floatText: {
    color: colors.onAccent,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
  },
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5, 46, 22, 0.55)',
    padding: space.xl,
  },
  sheet: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 28,
    borderCurve: 'continuous',
    gap: space.sm,
    maxWidth: 360,
    paddingBottom: space.xl,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    width: '100%',
    boxShadow: elevation.raised,
  },
  stage: {
    alignItems: 'center',
    height: 180,
    justifyContent: 'center',
    width: '100%',
  },
  glow: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: colors.brandTint,
  },
  halo: {
    backgroundColor: 'transparent',
    borderWidth: 3,
  },
  leaf: { position: 'absolute' },
  note: {
    color: colors.accent,
    fontFamily: appFonts.ui,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    backgroundColor: colors.brandTint,
    borderRadius: radius.tile,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  xp: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginTop: space.xs,
  },
  xpText: {
    color: colors.onAccent,
    fontFamily: appFonts.uiBold,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  dua: {
    color: colors.muted,
    fontFamily: appFonts.displayRegular,
    fontSize: 16,
    textAlign: 'center',
  },
  badge: {
    alignItems: 'center',
    height: 104,
    justifyContent: 'center',
    width: 104,
  },
  badgeIcon: { zIndex: 1 },
  tag: {
    backgroundColor: colors.brandTint,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  tagText: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
  },
  title: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: 28,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  cta: {
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: colors.accent,
    borderRadius: radius.control,
    marginTop: space.md,
    minHeight: 52,
    justifyContent: 'center',
  },
  ctaText: {
    color: colors.onAccent,
    fontFamily: appFonts.uiBold,
    fontSize: 16,
  },
});
