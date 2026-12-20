import { BONUS_XP } from '../journey/xp-config.js';
import { egyptianWeekStart } from '../journey/public-level.js';
import { FARD_KEYS, type DayItems } from '../scoring/config.js';

/** Madani mushaf page count used for khatm indexing. */
export const MUSHAF_PAGES = 604 as const;

export const CIRCLE_GOAL_KINDS = ['jamaah_count', 'days'] as const;
export type CircleGoalKind = (typeof CIRCLE_GOAL_KINDS)[number];

export const CIRCLE_GOAL_STATUSES = [
  'active',
  'completed',
  'cancelled',
] as const;
export type CircleGoalStatus = (typeof CIRCLE_GOAL_STATUSES)[number];

/** Default weekly jamaah collective target (design mock: 60). */
export const DEFAULT_JAMAAH_GOAL_TARGET = 60 as const;
/** Seven-day challenge strip length. */
export const DEFAULT_DAYS_GOAL_TARGET = 7 as const;

/** Count fard logged as jamaah today (0–5). */
export function countJamaah(items: DayItems): number {
  let n = 0;
  for (const key of FARD_KEYS) {
    if (items.fard?.[key] === 'jamaah') n += 1;
  }
  return n;
}

/** True when all five fard are jamaah (days-challenge day qualifies). */
export function isFullJamaahDay(items: DayItems): boolean {
  return countJamaah(items) === FARD_KEYS.length;
}

/**
 * Units a day write contributes toward a circle goal.
 * `jamaah_count` → prayer count; `days` → 1 only on a full-jamaah day.
 */
export function contributionForGoal(
  kind: CircleGoalKind,
  items: DayItems,
): number {
  if (kind === 'jamaah_count') return countJamaah(items);
  return isFullJamaahDay(items) ? 1 : 0;
}

/** Egyptian-week period for a new weekly circle goal. */
export function circleGoalPeriod(asOf: string): {
  periodStart: string;
  periodEnd: string;
} {
  const periodStart = egyptianWeekStart(asOf);
  // Fri = Sat + 6 days (Egyptian week).
  const start = new Date(`${periodStart}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() + 6);
  const periodEnd = start.toISOString().slice(0, 10);
  return { periodStart, periodEnd };
}

export type CircleGoalAwardInput = {
  goalId: string;
  xp: number;
};

/**
 * Cap circle-goal XP for the Egyptian week (max BONUS_XP.circleGoalMaxPerWeek).
 * Amounts are always ≥ 0.
 */
export function capCircleGoalAwards(
  pending: readonly CircleGoalAwardInput[],
  alreadyWeekly: number,
  weeklyCap: number = BONUS_XP.circleGoalMaxPerWeek,
): CircleGoalAwardInput[] {
  let weekly = Math.max(0, alreadyWeekly);
  const out: CircleGoalAwardInput[] = [];
  for (const item of pending) {
    const want = Math.max(0, Math.floor(item.xp));
    const room = Math.max(0, Math.min(weeklyCap - weekly, want));
    out.push({ goalId: item.goalId, xp: room });
    weekly += room;
  }
  return out;
}

export function circleGoalLedgerKey(goalId: string, weekStart: string): string {
  return `circle:goal:${goalId}:${weekStart}`;
}

/** Aggregate progress never names contributors (privacy). */
export function goalProgress(
  current: number,
  target: number,
): {
  current: number;
  target: number;
  ratio: number;
  completed: boolean;
} {
  const safeTarget = Math.max(1, Math.floor(target));
  const safeCurrent = Math.max(0, Math.floor(current));
  return {
    current: safeCurrent,
    target: safeTarget,
    ratio: Math.min(1, safeCurrent / safeTarget),
    completed: safeCurrent >= safeTarget,
  };
}

/** Highest khatm index fully earned from lifetime pages (0 if none). */
export function earnedKhatmCount(lifetimePages: number): number {
  return Math.max(0, Math.floor(Math.max(0, lifetimePages) / MUSHAF_PAGES));
}

/**
 * Khatm indexes the owner may still claim (1-based), given pages and prior claims.
 * Never invents shame  -  only positive claimable finishes.
 */
export function claimableKhatmIndexes(
  lifetimePages: number,
  alreadyClaimed: readonly number[],
): number[] {
  const earned = earnedKhatmCount(lifetimePages);
  const claimed = new Set(alreadyClaimed.filter((n) => n >= 1));
  const out: number[] = [];
  for (let i = 1; i <= earned; i += 1) {
    if (!claimed.has(i)) out.push(i);
  }
  return out;
}

export function khatmLedgerKey(khatmIndex: number): string {
  return `khatm:${khatmIndex}`;
}
