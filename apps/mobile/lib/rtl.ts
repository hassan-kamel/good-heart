import { directionOf } from '@good-heart/core';
import { Platform, type ViewStyle } from 'react-native';
import { getLocale } from './i18n/locale-store';

/**
 * Yoga's `direction` style is native-only. On web, `app/+html.tsx` sets the
 * initial `<html dir>`, and runtime locale updates `documentElement.dir`.
 * react-native-web rejects `direction` as a style.
 */
export function directionStyle(): ViewStyle {
  if (Platform.OS === 'web') return {};
  return { direction: directionOf(getLocale()) };
}

/** Arabic-first default used by shared StyleSheet objects. */
export const rtl: ViewStyle = Platform.OS === 'web' ? {} : { direction: 'rtl' };
