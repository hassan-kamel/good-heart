import { BONUS_XP } from '../journey/xp-config.js';
import { egyptianWeekStart } from '../journey/public-level.js';
import {
  QUEST_TEMPLATES,
  type QuestCadence,
  type QuestTemplate,
} from './templates.js';

/** Daily offers shown; user may pick up to MAX_DAILY_PICKS. */
export const DAILY_OFFER_COUNT = 3 as const;
export const MAX_DAILY_PICKS = 2 as const;
/** Weekly offers shown; user may pick up to MAX_WEEKLY_PICKS. */
export const WEEKLY_OFFER_COUNT = 2 as const;
export const MAX_WEEKLY_PICKS = 1 as const;

export function templateByKey(key: string): QuestTemplate | undefined {
  return QUEST_TEMPLATES.find((t) => t.key === key);
}

/** Period key: civil date for daily, Egyptian Saturday for weekly. */
export function periodStartFor(cadence: QuestCadence, asOf: string): string {
  return cadence === 'weekly' ? egyptianWeekStart(asOf) : asOf;
}

/** Stable FNV-1a so the same user+period always sees the same offers. */
function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Deterministic offer set from the template pool for one cadence.
 * `seed` should be `${userId}:${periodStart}` so reshuffles do not flicker.
 */
export function selectQuestOffers(
  templates: readonly QuestTemplate[],
  opts: { cadence: QuestCadence; seed: string; count: number },
): QuestTemplate[] {
  const pool = templates.filter((t) => t.cadence === opts.cadence);
  const ranked = [...pool].sort((a, b) => {
    const ha = fnv1a(`${opts.seed}:${a.key}`);
    const hb = fnv1a(`${opts.seed}:${b.key}`);
    return ha - hb || a.key.localeCompare(b.key);
  });
  return ranked.slice(0, Math.min(opts.count, ranked.length));
}

export type QuestAwardInput = {
  key: string;
  xp: number;
};

/**
 * Apply daily/weekly quest XP caps. Amounts are always ≥ 0.
 * Callers pass already-awarded totals for the civil day and Egyptian week.
 */
export function capQuestAwards(
  pending: readonly QuestAwardInput[],
  already: { daily: number; weekly: number },
  caps: { daily: number; weekly: number } = {
    daily: BONUS_XP.dailyQuestMax,
    weekly: BONUS_XP.weeklyQuestMax,
  },
): QuestAwardInput[] {
  let daily = Math.max(0, already.daily);
  let weekly = Math.max(0, already.weekly);
  const out: QuestAwardInput[] = [];
  for (const item of pending) {
    const want = Math.max(0, Math.floor(item.xp));
    const room = Math.max(
      0,
      Math.min(caps.daily - daily, caps.weekly - weekly, want),
    );
    out.push({ key: item.key, xp: room });
    daily += room;
    weekly += room;
  }
  return out;
}
