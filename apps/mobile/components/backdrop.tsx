import { colors, grid } from '@good-heart/design-system';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import { LEAF_PATH } from './brand';

/**
 * Leaves from `handoff/qalb-saleem-design/source/sidq-v2.css` `.leaves`:
 * x (%), size (px), fall seconds, delay (s, negative = already falling),
 * opacity, sway seconds, tint, blur (web only).
 */
const LEAVES: ReadonlyArray<{
  x: number;
  s: number;
  d: number;
  dl: number;
  o: number;
  sw: number;
  tint: string;
  blur?: number;
}> = [
  { x: 8, s: 22, d: 17, dl: -2, o: 0.5, sw: 4.2, tint: colors.leafBright },
  { x: 27, s: 14, d: 21, dl: -9, o: 0.38, sw: 5.6, tint: colors.gold },
  { x: 46, s: 26, d: 15, dl: -5, o: 0.42, sw: 3.8, tint: colors.accentBright },
  {
    x: 63,
    s: 12,
    d: 24,
    dl: -14,
    o: 0.32,
    sw: 6.2,
    tint: colors.leafPale,
    blur: 0.6,
  },
  { x: 79, s: 20, d: 18, dl: -11, o: 0.46, sw: 4.8, tint: colors.gold },
  { x: 92, s: 16, d: 20, dl: -1, o: 0.36, sw: 5.2, tint: colors.leafBright },
  {
    x: 36,
    s: 10,
    d: 26,
    dl: -18,
    o: 0.28,
    sw: 6.8,
    tint: colors.leafPale,
    blur: 0.8,
  },
  { x: 71, s: 30, d: 19, dl: -7, o: 0.34, sw: 4.4, tint: colors.leafDeep },
];

const VEIN = 'M5 19 15.5 8.5M9.6 14.4h3.2M12.4 11.6V8.8';

// The native animated module does not exist on react-native-web.
const NATIVE_DRIVER = Platform.OS !== 'web';

/**
 * Background: the 36px grid plus eight falling leaves in the logo's shape.
 * Purely decorative and hidden from assistive tech; under reduced motion the
 * leaves are not rendered at all, as in the handoff.
 */
export function Backdrop() {
  const reduceMotion = useReducedMotion();

  return (
    <View
      pointerEvents="none"
      style={styles.fill}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id="sidq-grid"
            width={grid.size}
            height={grid.size}
            patternUnits="userSpaceOnUse"
          >
            <Path
              d={`M${grid.size} 0H0V${grid.size}`}
              fill="none"
              stroke={colors.gridLine}
              strokeWidth={1}
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sidq-grid)" />
      </Svg>
      {reduceMotion
        ? null
        : LEAVES.map((leaf, index) => <Leaf key={index} {...leaf} />)}
    </View>
  );
}

/** Loop `value` 0→1 every `seconds`, starting `offset` seconds into the cycle. */
function useCycle(seconds: number, offset: number, alternate = false) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const period = alternate ? seconds * 2 : seconds;
    const start = ((offset % period) + period) % period;
    const ease = alternate ? Easing.inOut(Easing.ease) : Easing.linear;
    const leg = (to: number, ms: number) =>
      Animated.timing(value, {
        toValue: to,
        duration: ms,
        easing: ease,
        useNativeDriver: NATIVE_DRIVER,
      });
    let first: Animated.CompositeAnimation;
    let cycle: Animated.CompositeAnimation;
    if (alternate) {
      // Yoyo: 0→1 then 1→0, as CSS `alternate`.
      const forward = start < seconds;
      const progress = forward ? start / seconds : 2 - start / seconds;
      value.setValue(progress);
      first = forward
        ? Animated.sequence([
            leg(1, (1 - progress) * seconds * 1000),
            leg(0, seconds * 1000),
          ])
        : leg(0, progress * seconds * 1000);
      cycle = Animated.sequence([
        leg(1, seconds * 1000),
        leg(0, seconds * 1000),
      ]);
    } else {
      const progress = start / seconds;
      value.setValue(progress);
      first = leg(1, (1 - progress) * seconds * 1000);
      cycle = Animated.sequence([
        Animated.timing(value, {
          toValue: 0,
          duration: 0,
          useNativeDriver: NATIVE_DRIVER,
        }),
        leg(1, seconds * 1000),
      ]);
    }
    const run = Animated.sequence([first, Animated.loop(cycle)]);
    run.start();
    return () => run.stop();
  }, [seconds, offset, alternate, value]);
  return value;
}

function Leaf({ x, s, d, dl, o, sw, tint, blur }: (typeof LEAVES)[number]) {
  const { height } = useWindowDimensions();
  const fall = useCycle(d, -dl);
  const sway = useCycle(sw, -dl, true);

  const fallStyle = useMemo(
    () => ({
      opacity: fall.interpolate({
        inputRange: [0, 0.08, 0.88, 1],
        outputRange: [0, o, o, 0],
      }),
      transform: [
        {
          translateY: fall.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [-60, height / 2, height + 40],
          }),
        },
        {
          translateX: fall.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0, -28, 14],
          }),
        },
      ],
    }),
    [fall, height, o],
  );

  const swayStyle = useMemo(
    () => ({
      transform: [
        { perspective: 400 },
        {
          translateX: sway.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [-14, 4, 16],
          }),
        },
        {
          rotate: sway.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: ['-38deg', '8deg', '42deg'],
          }),
        },
        {
          rotateY: sway.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: ['0deg', '55deg', '0deg'],
          }),
        },
      ],
    }),
    [sway],
  );

  const blurStyle =
    blur && Platform.OS === 'web'
      ? ({ filter: `blur(${blur}px)` } as ViewStyle)
      : null;

  return (
    <Animated.View
      style={[styles.leaf, { left: `${x}%`, width: s, height: s }, fallStyle]}
    >
      <Animated.View style={[styles.fillBox, swayStyle, blurStyle]}>
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d={LEAF_PATH} fill={tint} />
          <Path
            d={VEIN}
            stroke={colors.onAccent}
            strokeWidth={1.1}
            strokeLinecap="round"
            fill="none"
            opacity={0.55}
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(value);
    });
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced,
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

const styles = StyleSheet.create({
  fill: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
  },
  leaf: { position: 'absolute', top: 0 },
  // CSS transform-origin of the sway.
  fillBox: { height: '100%', transformOrigin: '30% 20%', width: '100%' },
});
