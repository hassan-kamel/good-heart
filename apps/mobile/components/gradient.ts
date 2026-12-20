import { colors } from '@good-heart/design-system';
import { Platform, type ViewStyle } from 'react-native';

/** CSS gradient on web; RN's experimental background image on native. */
export function gradient(css: string): ViewStyle {
  return (
    Platform.OS === 'web'
      ? { backgroundImage: css }
      : { experimental_backgroundImage: css }
  ) as ViewStyle;
}

/** The handoff's mic gradient (#22C55E → #16A34A → #15803D). */
export const micGradient = gradient(
  `linear-gradient(135deg, ${colors.leafBright} 0%, ${colors.accentBright} 55%, ${colors.leafDeep} 100%)`,
);

/** Recording state: red. */
export const recordGradient = gradient(
  `linear-gradient(135deg, ${colors.recordBright}, ${colors.negative})`,
);

/** Pale brand card: #f0fdf4 → white. */
export const brandCardGradient = gradient(
  `linear-gradient(135deg, ${colors.brandTint}, ${colors.surface} 70%)`,
);

/** Achievement tint: gold-soft → white. */
export const goldCardGradient = gradient(
  `linear-gradient(160deg, ${colors.goldSoft}, ${colors.surface} 80%)`,
);
