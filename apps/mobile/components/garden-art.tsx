import { colors, radius } from '@good-heart/design-system';
import type { GardenMood, GardenStageId } from '@good-heart/core';
import { useEffect, useId, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

/** Mood palette for the 9×3 stage×mood art (resting is owner-only overlay). */
const MOOD_COLORS: Record<
  GardenMood,
  { leaf: string; leafDeep: string; soil: string; sky: string; accent: string }
> = {
  thriving: {
    leaf: colors.leafBright,
    leafDeep: colors.leafDeep,
    soil: '#854D0E',
    sky: colors.brandTint,
    accent: colors.gold,
  },
  calm: {
    leaf: '#4ADE80',
    leafDeep: '#166534',
    soil: '#A16207',
    sky: '#F0FDF4',
    accent: colors.accentBright,
  },
  wilting: {
    leaf: '#CA8A04',
    leafDeep: '#854D0E',
    soil: '#78716C',
    sky: '#FFFBEB',
    accent: colors.warn,
  },
  resting: {
    leaf: '#86EFAC',
    leafDeep: '#4ADE80',
    soil: '#A8A29E',
    sky: '#F8FAFC',
    accent: colors.muted,
  },
};

/** Relative plant height 0→1 across the nine stages. */
const STAGE_GROWTH: Record<GardenStageId, number> = {
  seed: 0.08,
  sprout: 0.18,
  seedling: 0.28,
  young_plant: 0.4,
  shrub: 0.52,
  young_tree: 0.66,
  fruiting_tree: 0.78,
  orchard: 0.9,
  oasis: 1,
};

type GardenArtProps = {
  stageId: GardenStageId;
  mood: GardenMood;
  size?: number;
};

/** Hero plant: stage silhouette tinted by mood, with a soft breathe motion. */
export function GardenArt({ stageId, mood, size = 220 }: GardenArtProps) {
  const palette = MOOD_COLORS[mood];
  const growth = STAGE_GROWTH[stageId];
  const gid = `g-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const breathe = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 2600,
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 2600,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathe]);

  const sway = {
    transform: [
      {
        scale: breathe.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.03],
        }),
      },
      {
        rotate: breathe.interpolate({
          inputRange: [0, 1],
          outputRange: ['-1.2deg', '1.2deg'],
        }),
      },
    ],
  };

  const plantTop = 28 + (1 - growth) * 110;
  const canopyR = 10 + growth * 48;
  const trunkH = 20 + growth * 70;
  const trunkW = 3 + growth * 8;
  const fruit =
    stageId === 'fruiting_tree' || stageId === 'orchard' || stageId === 'oasis';
  const multi =
    stageId === 'orchard' || stageId === 'oasis'
      ? [0.55, 1, 0.7]
      : stageId === 'shrub' || stageId === 'young_tree'
        ? [0.85]
        : [1];

  return (
    <View
      style={[
        styles.hero,
        {
          width: size,
          height: size,
          borderRadius: radius.card,
          backgroundColor: palette.sky,
        },
      ]}
      accessible
      accessibilityRole="image"
    >
      <Animated.View style={[styles.fill, sway]}>
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <LinearGradient id={`${gid}-leaf`} x1="0" y1="1" x2="1" y2="0">
              <Stop offset="0" stopColor={palette.leafDeep} />
              <Stop offset="0.55" stopColor={palette.leaf} />
              <Stop offset="1" stopColor={palette.accent} />
            </LinearGradient>
            <LinearGradient id={`${gid}-soil`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={palette.soil} stopOpacity={0.55} />
              <Stop offset="1" stopColor={palette.soil} />
            </LinearGradient>
          </Defs>

          <Ellipse
            cx={110}
            cy={198}
            rx={78}
            ry={14}
            fill={`url(#${gid}-soil)`}
            opacity={0.85}
          />

          {stageId === 'seed' ? (
            <Ellipse cx={110} cy={176} rx={10} ry={7} fill={palette.leafDeep} />
          ) : null}

          {stageId === 'sprout' || stageId === 'seedling' ? (
            <>
              <Path
                d={`M110 180 C110 ${160 - growth * 40}, 110 ${plantTop + 20}, 110 ${plantTop}`}
                stroke={palette.leafDeep}
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
              />
              <Path
                d={`M110 ${plantTop + 18} C90 ${plantTop}, 88 ${plantTop + 28}, 102 ${plantTop + 34}`}
                fill={`url(#${gid}-leaf)`}
              />
              <Path
                d={`M110 ${plantTop + 18} C130 ${plantTop}, 132 ${plantTop + 28}, 118 ${plantTop + 34}`}
                fill={`url(#${gid}-leaf)`}
              />
            </>
          ) : null}

          {stageId !== 'seed' && stageId !== 'sprout' && stageId !== 'seedling'
            ? multi.map((scale, index) => {
                const cx = 110 + (index - (multi.length - 1) / 2) * 42 * scale;
                const top = plantTop + (1 - scale) * 24;
                const r = canopyR * scale;
                const th = trunkH * scale;
                const tw = trunkW * scale;
                return (
                  <G key={index}>
                    <Rect
                      x={cx - tw / 2}
                      y={180 - th}
                      width={tw}
                      height={th}
                      rx={tw / 2}
                      fill={palette.soil}
                    />
                    <Circle
                      cx={cx}
                      cy={top + r * 0.2}
                      r={r}
                      fill={`url(#${gid}-leaf)`}
                      opacity={mood === 'wilting' ? 0.75 : 1}
                    />
                    {fruit ? (
                      <>
                        <Circle
                          cx={cx - r * 0.35}
                          cy={top + r * 0.35}
                          r={3.5 * scale}
                          fill={palette.accent}
                        />
                        <Circle
                          cx={cx + r * 0.3}
                          cy={top + r * 0.55}
                          r={3 * scale}
                          fill={palette.accent}
                        />
                      </>
                    ) : null}
                    {stageId === 'oasis' ? (
                      <Ellipse
                        cx={cx}
                        cy={188}
                        rx={18 * scale}
                        ry={5}
                        fill={colors.accentSoft}
                      />
                    ) : null}
                  </G>
                );
              })
            : null}

          {mood === 'resting' ? (
            <Circle
              cx={168}
              cy={48}
              r={16}
              fill={colors.surface}
              opacity={0.9}
            />
          ) : null}
        </Svg>
      </Animated.View>
    </View>
  );
}

type StageChipProps = {
  stageId: GardenStageId;
  active: boolean;
  unlocked: boolean;
  mood: GardenMood;
};

/** Compact silhouette for the nine-stage ladder. */
export function GardenStageChip({
  stageId,
  active,
  unlocked,
  mood,
}: StageChipProps) {
  const palette = MOOD_COLORS[mood];
  const growth = STAGE_GROWTH[stageId];
  const fill = unlocked ? palette.leaf : colors.border;
  const stem = unlocked ? palette.leafDeep : colors.placeholder;

  return (
    <View
      style={[
        styles.chip,
        active && { borderColor: palette.leaf, backgroundColor: palette.sky },
        !unlocked && styles.chipLocked,
      ]}
      aria-hidden
    >
      <Svg width={28} height={36} viewBox="0 0 28 36">
        <Ellipse cx={14} cy={32} rx={10} ry={3} fill={colors.borderSoft} />
        {growth < 0.15 ? (
          <Ellipse cx={14} cy={26} rx={4} ry={3} fill={fill} />
        ) : (
          <>
            <Rect
              x={12.5}
              y={32 - growth * 22}
              width={3}
              height={growth * 22}
              rx={1.5}
              fill={stem}
            />
            <Circle
              cx={14}
              cy={32 - growth * 22}
              r={3 + growth * 5}
              fill={fill}
              opacity={unlocked ? 1 : 0.45}
            />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignSelf: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.brandBorder,
  },
  fill: { flex: 1 },
  chip: {
    width: 36,
    height: 44,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLocked: {
    opacity: 0.55,
  },
});
