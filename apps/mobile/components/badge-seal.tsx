import { colors } from '@good-heart/design-system';
import { useEffect, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Stop,
} from 'react-native-svg';
import { copy } from '../lib/copy';
import { appFonts } from '../lib/fonts';
import type { BadgeTier } from '../lib/types';

/**
 * Badge seal: an eight-point star (Rub el Hizb) whose metal shows the tier.
 * Earned seals are in colour; unearned ones are grey with a progress ring
 * in the tier's colour, a lock when nothing is done yet, and «؟» for a
 * secret badge.
 */
type TierPalette = {
  /** Gradient start, middle and (noor only) end. */
  a: string;
  b: string;
  c?: string;
  /** Outline, glyph ink and centre disc. */
  edge: string;
  ink: string;
  core: string;
  /** Burst colours and the soft glow behind the seal in a ceremony. */
  fx: readonly string[];
  glow: string;
};

export const BADGE_TIER_COLORS: Readonly<Record<BadgeTier, TierPalette>> = {
  leaf: {
    a: '#BBF7D0',
    b: '#16A34A',
    edge: '#15803D',
    ink: '#14532D',
    core: '#F0FDF4',
    fx: ['#22C55E', '#86EFAC', '#16A34A', '#15803D'],
    glow: '#DCFCE7',
  },
  silver: {
    a: '#FFFFFF',
    b: '#9CA3AF',
    edge: '#6B7280',
    ink: '#1F2937',
    core: '#FFFFFF',
    fx: ['#D1D5DB', '#F9FAFB', '#22C55E', '#9CA3AF'],
    glow: '#E5E7EB',
  },
  gold: {
    a: '#FEF3C7',
    b: '#D97706',
    edge: '#B45309',
    ink: '#78350F',
    core: '#FFFBEB',
    fx: ['#FCD34D', '#F59E0B', '#22C55E', '#FDE68A'],
    glow: '#FEF3C7',
  },
  noor: {
    a: '#D1FAE5',
    b: '#10B981',
    c: '#FCD34D',
    edge: '#047857',
    ink: '#064E3B',
    core: '#FFFFFF',
    fx: ['#34D399', '#FDE68A', '#86EFAC', '#FFFFFF'],
    glow: '#D1FAE5',
  },
};

const GREY: TierPalette = {
  a: '#F3F4F6',
  b: '#E5E7EB',
  edge: '#9CA3AF',
  ink: '#9CA3AF',
  core: '#F9FAFB',
  fx: [],
  glow: '#F3F4F6',
};

export type BadgeGlyph =
  | 'sunrise'
  | 'sun'
  | 'moon'
  | 'book'
  | 'beads'
  | 'crescent'
  | 'leaf'
  | 'flame'
  | 'dome'
  | 'star'
  | 'kaaba';

/** 24×24 stroke paths, drawn in the seal's centre disc. */
const GLYPHS: Readonly<Record<BadgeGlyph, readonly string[]>> = {
  sunrise: [
    'M3 17h18M6.5 17a5.5 5.5 0 0 1 11 0M12 5v3M5.6 9.6l1.8 1.8M18.4 9.6l-1.8 1.8M7 20.5h10',
  ],
  sun: [
    'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
    'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4',
  ],
  moon: ['M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z'],
  book: [
    'M3.5 5.5c2.8-1 5.8-.8 8.5 1 2.7-1.8 5.7-2 8.5-1V19c-2.8-1-5.8-.8-8.5 1-2.7-1.8-5.7-2-8.5-1zM12 6.5V20',
  ],
  beads: ['M12 18v3.5'],
  crescent: [
    'M14.5 3.5a8.5 8.5 0 1 0 6 14 7 7 0 0 1-6-14z',
    'M18 6.5l.7 1.5 1.6.2-1.2 1 .3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1 1.6-.2z',
  ],
  leaf: ['M5 19.5C5 10.5 11 5 20 4c-.8 9-6.5 15.5-15 15.5zM5 19.5l8.5-8.5'],
  flame: [
    'M12 3c.8 3.8 5 5.4 5 10.2a5 5 0 0 1-10 0c0-2.6 1.4-3.7 2-5.2.9 1.4 1.6 2 2.6 2.1C12.2 8 11.4 5.6 12 3z',
  ],
  dome: [
    'M4 20.5h16M6 20.5V14a6 6 0 0 1 12 0v6.5M12 4v4M10 20.5V17a2 2 0 0 1 4 0v3.5',
  ],
  star: [
    'M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.8-5.1-2.9-5.1 2.9 1.1-5.8-4.3-4 5.8-.7z',
  ],
  kaaba: ['M5 7.5l7-3 7 3v10l-7 3-7-3zM5 7.5l7 3 7-3M12 10.5v10M5 11l7 3 7-3'],
};

/** A ring of nine beads for the tasbih glyph. */
const BEADS = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
  return { cx: 12 + 7 * Math.cos(a), cy: 11 + 7 * Math.sin(a) };
});

const BADGE_GLYPH: Readonly<Record<string, BadgeGlyph>> = {
  perfect7: 'star',
  perfect30: 'star',
  five40: 'dome',
  level10: 'star',
  active30: 'flame',
  active100: 'flame',
  fajr7: 'sunrise',
  fajr40: 'sunrise',
  fajr100: 'sunrise',
  fajr365: 'sunrise',
  bardain: 'sun',
  ontime30: 'dome',
  rawatib7: 'dome',
  witr30: 'moon',
  qiyam10: 'moon',
  duha7: 'sun',
  page1: 'book',
  juz1: 'book',
  khatm: 'book',
  kahf4: 'book',
  wird30: 'book',
  adhkar7: 'beads',
  adhkar40: 'beads',
  istighfar30: 'beads',
  tasbih40: 'beads',
  monthu8: 'crescent',
  whiteDays: 'crescent',
  shawwal6: 'crescent',
  arafah: 'kaaba',
  comeback: 'leaf',
  freeze1: 'flame',
  active365: 'flame',
  level25: 'star',
  lastTen: 'moon',
  dhulHijjah: 'kaaba',
  early10: 'sunrise',
  oddNights: 'moon',
};

export function badgeGlyph(key: string): BadgeGlyph {
  return BADGE_GLYPH[key] ?? 'star';
}

function starPoints(offsetDeg: number): string {
  return Array.from({ length: 4 }, (_, k) => {
    const t = ((k * 90 + offsetDeg) * Math.PI) / 180;
    return `${(60 + 50 * Math.cos(t)).toFixed(1)},${(60 + 50 * Math.sin(t)).toFixed(1)}`;
  }).join(' ');
}

const STAR_A = starPoints(45);
const STAR_B = starPoints(0);
const RING_R = 56;
const RING_C = 2 * Math.PI * RING_R;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type SealBadge = {
  key: string;
  tier: BadgeTier;
  earned: boolean;
  secret?: boolean;
  progress?: number;
  target?: number;
};

export function StarSeal({
  badge,
  size = 72,
  showRing = true,
  delay = 0,
}: {
  badge: SealBadge;
  size?: number;
  showRing?: boolean;
  /** Stagger for the ring fill, in ms. */
  delay?: number;
}) {
  const rawId = useId();
  const id = `seal${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const reduce = useReducedMotion();
  const tier = BADGE_TIER_COLORS[badge.tier];
  const hidden = badge.secret === true && !badge.earned;
  const pal = badge.earned ? tier : GREY;
  const progress = badge.progress ?? 0;
  const target = badge.target ?? 0;
  const pct = badge.earned
    ? 1
    : target > 0
      ? Math.min(1, Math.max(0, progress / target))
      : 0;
  const locked = !badge.earned && !hidden && progress <= 0;
  const glyph = badgeGlyph(badge.key);

  const fill = useSharedValue(reduce ? pct : 0);
  useEffect(() => {
    fill.value = reduce
      ? pct
      : withDelay(
          delay,
          withTiming(pct, { duration: 900, easing: Easing.out(Easing.cubic) }),
        );
  }, [delay, fill, pct, reduce]);
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_C * (1 - fill.value),
  }));

  return (
    <View style={{ width: size, height: size }} aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {(pal.c
              ? ([
                  [0, pal.a],
                  [0.55, pal.b],
                  [1, pal.c],
                ] as const)
              : ([
                  [0, pal.a],
                  [1, pal.b],
                ] as const)
            ).map(([offset, color]: readonly [number, string]) => (
              <Stop key={offset} offset={offset} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        {showRing ? (
          <>
            <Circle
              cx="60"
              cy="60"
              r={RING_R}
              fill="none"
              stroke={colors.border}
              strokeWidth={4}
            />
            {pct > 0 ? (
              <AnimatedCircle
                cx="60"
                cy="60"
                r={RING_R}
                fill="none"
                stroke={tier.b}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={`${RING_C} ${RING_C}`}
                animatedProps={ringProps}
                transform="rotate(-90 60 60)"
              />
            ) : null}
          </>
        ) : null}
        <G opacity={badge.earned ? 1 : 0.6}>
          <Polygon
            points={STAR_A}
            fill={`url(#${id})`}
            stroke={pal.edge}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Polygon
            points={STAR_B}
            fill={`url(#${id})`}
            stroke={pal.edge}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Circle
            cx="60"
            cy="60"
            r="31"
            fill={pal.core}
            stroke={pal.edge}
            strokeWidth={2}
          />
          <Circle
            cx="60"
            cy="60"
            r="26"
            fill="none"
            stroke={pal.edge}
            strokeOpacity={0.4}
            strokeDasharray="1.5 3"
          />
          {hidden ? null : (
            <G
              transform="translate(45 45) scale(1.25)"
              fill="none"
              stroke={pal.ink}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {GLYPHS[glyph].map((d) => (
                <Path key={d} d={d} />
              ))}
              {glyph === 'beads'
                ? BEADS.map((b, i) => (
                    <Circle
                      key={i}
                      cx={b.cx}
                      cy={b.cy}
                      r={1.5}
                      fill={pal.ink}
                      stroke="none"
                    />
                  ))
                : null}
            </G>
          )}
        </G>
        {locked ? (
          <G transform="translate(92 92)">
            <Circle
              r="12"
              fill={colors.surface}
              stroke={GREY.edge}
              strokeWidth={2}
            />
            <Path
              d="M-4-1v-3a4 4 0 0 1 8 0v3M-5.5-1h11v7.5h-11z"
              fill="none"
              stroke={GREY.edge}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
          </G>
        ) : null}
      </Svg>
      {hidden ? (
        <View style={styles.secret} pointerEvents="none">
          <Text
            style={[
              styles.secretText,
              { fontSize: size * 0.3, color: pal.ink },
            ]}
          >
            {copy.questionMark}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  secret: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secretText: {
    fontFamily: appFonts.display,
    includeFontPadding: false,
  },
});
