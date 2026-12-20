import { badgeHook } from './badges';
import type { DayWriteHooks } from './days';
import { questHook } from './quests';

/** What every app save runs: quests inside the write, badges after it. */
export const defaultDayWriteHooks: DayWriteHooks = {
  quests: questHook,
  badges: badgeHook,
};
