import type { StreakDay } from '../components/gamification';
import { copy } from './copy';
import { shortWeekdayAr } from './format';
import type { StreakSlice } from './types';

/** Last seven days for a streak strip; the newest is labelled «اليوم». */
export function weekFrom(slice: StreakSlice | undefined): StreakDay[] {
  const recent = slice?.recent ?? [];
  return recent.map((day, index) => ({
    label: index === recent.length - 1 ? copy.today : shortWeekdayAr(day.date),
    state: day.state,
  }));
}
