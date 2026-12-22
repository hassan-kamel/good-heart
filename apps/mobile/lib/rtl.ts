import { directionOf } from '@good-heart/core';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { getLocale } from './i18n/locale-store';

const web = Platform.OS === 'web';

export function isRtl(): boolean {
  return directionOf(getLocale()) === 'rtl';
}

/**
 * Yoga's `direction` style is native-only. On web, `app/+html.tsx` sets the
 * initial `<html dir>`, and runtime locale updates `documentElement.dir`.
 * react-native-web rejects `direction` as a style.
 */
export function directionStyle(): ViewStyle {
  if (web) return {};
  return { direction: directionOf(getLocale()) };
}

/**
 * Text at the start of the line: right in Arabic, left in English. On a phone
 * React Native swaps `left` and `right` in a right-to-left layout, so `left`
 * is the start in both. In a browser each text guesses its own direction, and
 * a bare number guesses wrong in Arabic, so it follows its parent instead.
 */
export const textStart: TextStyle = {
  textAlign: web ? ('-webkit-match-parent' as 'left') : 'left',
};

/** Text at the end of the line, for values opposite a label. */
export function textEnd(): TextStyle {
  if (!web) return { textAlign: 'right' };
  return { textAlign: isRtl() ? 'left' : 'right' };
}

/**
 * Distance from the start side. On a phone `start` follows the layout, while
 * `left` and `right` are swapped; react-native-web always reads `start` as left.
 */
export function insetStart(distance: number): ViewStyle {
  if (!web) return { start: distance };
  return isRtl() ? { right: distance } : { left: distance };
}

/** Padding on the start side, with the same rule as `insetStart`. */
export function padStart(size: number): ViewStyle {
  if (!web) return { paddingStart: size };
  return isRtl() ? { paddingRight: size } : { paddingLeft: size };
}

/** Paragraph direction, so punctuation lands on the right side. */
export function textDirection(): TextStyle {
  return { writingDirection: directionOf(getLocale()) };
}

/** Text fields are not swapped by React Native, so they need the real side. */
export function inputDirection(): TextStyle {
  return { textAlign: isRtl() ? 'right' : 'left', ...textDirection() };
}
