import { colors, radius } from '@good-heart/design-system';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from './backdrop';

const NATIVE_DRIVER = Platform.OS !== 'web';
// Per-bar phase offsets, from the handoff's nth-child delays.
const DELAYS = [0, 0.25, 0.55, 0.25, 0.8, 0.55, 0.4, 0.25, 0.55, 0.8, 0, 0.25];

/** Voice wave: bars that pulse while live; static and dim otherwise. */
export function VoiceWave({
  bars,
  live,
  maxHeight,
}: {
  bars: number;
  live: boolean;
  maxHeight: number;
}) {
  const reduce = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!live || reduce) {
      progress.stopAnimation();
      progress.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [live, reduce, progress]);

  const scales = useMemo(() => {
    const peak = maxHeight / 8;
    // Triangle wave: rest height at the cycle ends, full height mid-cycle.
    const tri = (x: number) => 1 - Math.abs(2 * x - 1);
    const steps = [0, 0.25, 0.5, 0.75, 1];
    return Array.from({ length: bars }, (_, i) => {
      const phase = DELAYS[i % DELAYS.length] ?? 0;
      return progress.interpolate({
        inputRange: steps,
        outputRange: steps.map((t) => 1 + (peak - 1) * tri((t + phase) % 1)),
      });
    });
  }, [bars, maxHeight, progress]);

  return (
    <View style={[styles.wave, { height: maxHeight + 6 }]} aria-hidden>
      {scales.map((scaleY, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            live ? styles.barLive : null,
            live && !reduce ? { transform: [{ scaleY }] } : null,
          ]}
        />
      ))}
    </View>
  );
}

/** Three concentric halos around the big mic; they pulse while live. */
export function MicHalos({ live, size }: { live: boolean; size: number }) {
  const reduce = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!live || reduce) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [live, reduce, pulse]);

  const insets = [30, 14, 0];
  const opacities = [1, 0.7, 0.45];
  return (
    <>
      {insets.map((inset, i) => (
        <Animated.View
          key={i}
          aria-hidden
          style={[
            styles.halo,
            {
              top: inset,
              left: inset,
              width: size - inset * 2,
              height: size - inset * 2,
              borderColor: live ? colors.negativeBorder : colors.accentBorder,
              opacity: live
                ? pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 0.2],
                  })
                : opacities[i],
              transform: live
                ? [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.92, 1.06],
                      }),
                    },
                  ]
                : [],
            },
          ]}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  wave: {
    alignItems: 'center',
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
  },
  bar: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    height: 8,
    opacity: 0.3,
    width: 4,
  },
  barLive: { opacity: 0.9 },
  halo: {
    borderRadius: radius.pill,
    borderWidth: 1.5,
    position: 'absolute',
  },
});
