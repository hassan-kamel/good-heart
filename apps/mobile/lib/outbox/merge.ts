import { mergeItems } from '../day-model';
import type { DayItems } from '../types';

/** Same deep-merge as API `mergeDayItems` / mobile `mergeItems`. */
export const mergeDayItems = mergeItems;

/** Apply ordered patches left-to-right (deterministic replay). */
export function applyOutboxPatches(
  base: DayItems,
  patches: readonly DayItems[],
): DayItems {
  return patches.reduce((acc, patch) => mergeItems(acc, patch), base);
}
