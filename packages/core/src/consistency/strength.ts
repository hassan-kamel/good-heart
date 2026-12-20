import {
  FARD_KEYS,
  type DayItems,
  type FardStatus,
  type ScoreCtx,
} from '../scoring/config.js';
import { isNonSalahWaived } from '../excuse/scope.js';
import { shouldSkipFardScoring } from '../exemption/rules.js';

/** m = 0.5^(1/13) ≈ 0.948 - Loop-style half-life of 13 days. */
export const CONSISTENCY_MOMENTUM = 0.5 ** (1 / 13);

export type ConsistencyState = {
  prayer: number;
  quran: number;
  remembrance: number;
};

export type ConsistencyUpdate = ConsistencyState & {
  overall: number;
  daily: {
    prayer: number | null;
    quran: number | null;
    remembrance: number | null;
  };
};

function fardCompletion(
  status: FardStatus | null | undefined,
  jamaahExpected: boolean,
): number {
  switch (status) {
    case 'jamaah':
      return 1;
    case 'alone':
      return jamaahExpected ? 0.8 : 1;
    case 'qada':
      return 0.5;
    case 'missed':
      return 0;
    default:
      return 0;
  }
}

export function prayerCompletion(items: DayItems, ctx: ScoreCtx): number {
  const values = FARD_KEYS.map((k) =>
    fardCompletion(items.fard?.[k], ctx.jamaahExpected),
  );
  return values.reduce((a, b) => a + b, 0) / FARD_KEYS.length;
}

export function quranCompletion(items: DayItems, ctx: ScoreCtx): number {
  const pages = items.quran?.pages ?? 0;
  return Math.min(1, pages / ctx.quranTierPages);
}

/** done ÷ 7 (5 post-prayer + morning + evening). */
export function remembranceCompletion(items: DayItems): number {
  let done = 0;
  for (const key of FARD_KEYS) {
    if (items.postPrayerAdhkar?.[key]) done += 1;
  }
  if (items.adhkar?.morning) done += 1;
  if (items.adhkar?.evening) done += 1;
  return done / 7;
}

function smooth(prev: number, c: number): number {
  const m = CONSISTENCY_MOMENTUM;
  return m * prev + (1 - m) * c;
}

/**
 * Update consistency. Haid/nifas: skip Prayer. Travel/illness: skip Quran & Remembrance.
 */
export function updateConsistency(
  prev: ConsistencyState,
  items: DayItems,
  ctx: ScoreCtx,
): ConsistencyUpdate {
  const skipPrayer = shouldSkipFardScoring(ctx);
  const skipNonSalah = isNonSalahWaived(ctx);

  const cPrayer = skipPrayer ? null : prayerCompletion(items, ctx);
  const cQuran = skipNonSalah ? null : quranCompletion(items, ctx);
  const cRem = skipNonSalah ? null : remembranceCompletion(items);

  const prayer = cPrayer === null ? prev.prayer : smooth(prev.prayer, cPrayer);
  const quran = cQuran === null ? prev.quran : smooth(prev.quran, cQuran);
  const remembrance =
    cRem === null ? prev.remembrance : smooth(prev.remembrance, cRem);

  const overall = 0.5 * prayer + 0.3 * quran + 0.2 * remembrance;

  return {
    prayer,
    quran,
    remembrance,
    overall,
    daily: { prayer: cPrayer, quran: cQuran, remembrance: cRem },
  };
}

/** Public view: current value only, rounded to 5%. */
export function publicConsistencyPercent(overall: number): number {
  return Math.round((overall * 100) / 5) * 5;
}
