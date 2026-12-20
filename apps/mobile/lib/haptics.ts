import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Thin wrapper so screens never import expo-haptics directly. Web has no
 * haptics engine, and a failed call must never break a save.
 */
function run(fn: () => Promise<void>): void {
  if (Platform.OS === 'web') return;
  fn().catch(() => undefined);
}

export const haptic = {
  /** Primary button and prayer status taps. */
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Selection changes: segmented controls, chips. */
  select: () => run(() => Haptics.selectionAsync()),
  /** The turn in a badge ceremony: a tier climbs or a secret flips. */
  impact: () =>
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  /** A reward moment: perfect day, badge, level up. */
  success: () =>
    run(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
};
