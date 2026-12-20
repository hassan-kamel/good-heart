import { directionOf, type Locale } from '@good-heart/core';
import { I18nManager, Platform } from 'react-native';

/**
 * Align native Yoga RTL with the active locale. A mismatch needs an app
 * reopen on native; web updates `documentElement.dir` from the locale store.
 */
export function syncNativeDirection(locale: Locale): boolean {
  const wantRtl = directionOf(locale) === 'rtl';
  I18nManager.allowRTL(true);
  if (I18nManager.isRTL === wantRtl) return false;
  I18nManager.forceRTL(wantRtl);
  return Platform.OS !== 'web';
}
