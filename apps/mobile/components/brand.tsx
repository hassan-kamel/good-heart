import { colors, elevation, typeScale } from '@good-heart/design-system';
import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { copy } from '../lib/copy';
import { appFonts } from '../lib/fonts';
import { gradient } from './gradient';
import { textStart } from '../lib/rtl';

/** The leaf from the handoff (24×24 viewBox). */
export const LEAF_PATH =
  'M3.5 20.5C3.5 10.5 10 3.5 20.5 3.5C20.5 14 13.5 20.5 3.5 20.5Z';
const VEIN_PATH = 'M5 19 15.5 8.5M9.5 14.5h3.5M12.5 11.5V8.5';

/** The green-gradient leaf with its white vein. */
export function LeafGlyph({ size }: { size: number }) {
  const id = `leaf-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Defs>
        <LinearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor={colors.leafDeep} />
          <Stop offset="0.55" stopColor={colors.leafBright} />
          <Stop offset="1" stopColor={colors.gold} />
        </LinearGradient>
      </Defs>
      <Path d={LEAF_PATH} fill={`url(#${id})`} />
      <Path
        d={VEIN_PATH}
        fill="none"
        stroke={colors.onAccent}
        strokeWidth={1.4}
        strokeLinecap="round"
        opacity={0.85}
      />
    </Svg>
  );
}

/** The leaf on its pale-green rounded square, rotated −8°. */
export function LeafMark({ size = 56 }: { size?: number }) {
  return (
    <View
      aria-hidden
      style={[
        styles.mark,
        { width: size, height: size, borderRadius: Math.round(size * 0.32) },
      ]}
    >
      <View style={styles.tilt}>
        <LeafGlyph size={Math.round(size * 0.66)} />
      </View>
    </View>
  );
}

export function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <Text
      style={[styles.wordmark, { fontSize: size, lineHeight: size * 1.25 }]}
    >
      {copy.brand}
    </Text>
  );
}

/** Mark and wordmark; `reverse` puts the wordmark first (register header). */
export function Brand({
  size = 56,
  wordSize = 24,
  reverse,
}: {
  size?: number;
  wordSize?: number;
  reverse?: boolean;
}) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="header"
      accessibilityLabel={copy.brand}
    >
      {reverse ? <Wordmark size={wordSize} /> : null}
      <LeafMark size={size} />
      {reverse ? null : <Wordmark size={wordSize} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  mark: {
    alignItems: 'center',
    borderColor: colors.brandBorder,
    borderWidth: 1,
    boxShadow: elevation.brand,
    justifyContent: 'center',
    ...gradient(
      `linear-gradient(160deg, ${colors.brandTint}, ${colors.surface} 70%)`,
    ),
  },
  tilt: { transform: [{ rotate: '-8deg' }] },
  wordmark: {
    color: colors.accent,
    fontFamily: appFonts.display,
    fontSize: typeScale.title,
    ...textStart,
  },
});
