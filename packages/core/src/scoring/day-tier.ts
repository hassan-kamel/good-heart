import {
  FARD_KEYS,
  type DayItems,
  type FardStatus,
  type ScoreCtx,
} from './config.js';
import { isNonSalahWaived } from '../excuse/scope.js';
import { isFardApplicable } from '../exemption/rules.js';

export type DayTier = 'none' | 'present' | 'five' | 'perfect';

function fardStatus(
  items: DayItems,
  key: (typeof FARD_KEYS)[number],
): FardStatus | null | undefined {
  return items.fard?.[key];
}

/** ≥1 act logged, or haid/nifas exempt day. */
export function isPresent(items: DayItems, ctx: ScoreCtx): boolean {
  if (ctx.exemptionActive) return true;
  if (items.logged) return true;

  if (items.fard) {
    for (const key of FARD_KEYS) {
      if (items.fard[key]) return true;
    }
  }
  if (items.sunnah) {
    for (const v of Object.values(items.sunnah)) {
      if (v) return true;
    }
  }
  if (items.postPrayerAdhkar) {
    for (const v of Object.values(items.postPrayerAdhkar)) {
      if (v) return true;
    }
  }
  if (items.adhkar?.waking || items.adhkar?.morning || items.adhkar?.evening) {
    return true;
  }
  if (items.night?.qiyam || items.night?.witr || items.night?.wird) return true;
  if ((items.quran?.pages ?? 0) > 0 || (items.quran?.hifzHalfPages ?? 0) > 0) {
    return true;
  }
  if (items.quran?.kahf) return true;
  if (items.misc) {
    for (const v of Object.values(items.misc)) {
      if (v) return true;
    }
  }
  if (items.fasting) return true;
  if ((items.qadaBacklog ?? 0) > 0) return true;
  return false;
}

/** All 5 fard = jamaah or alone (qada does not count). */
export function isFive(items: DayItems, ctx: ScoreCtx): boolean {
  if (!isFardApplicable(ctx)) {
    // Owner exempt: Five is not claimed on the owner path.
    return false;
  }
  return FARD_KEYS.every((key) => {
    const status = fardStatus(items, key);
    return status === 'jamaah' || status === 'alone';
  });
}

/**
 * All five prayed, on time or late: jamaah, alone or qada. Feeds the
 * five-prayers streak and the garden; the XP tier keeps the stricter isFive.
 */
export function isAllPrayed(items: DayItems, ctx: ScoreCtx): boolean {
  if (!isFardApplicable(ctx)) return false;
  return FARD_KEYS.every((key) => {
    const status = fardStatus(items, key);
    return status === 'jamaah' || status === 'alone' || status === 'qada';
  });
}

/**
 * Perfect: Five + jamaah where expected + 5 post-prayer adhkar + morning &
 * evening + Quran ≥ tier + all planned night acts done.
 * Travel/illness: drop non-salah parts. Haid/nifas: drop fard (owner).
 */
export function isPerfect(items: DayItems, ctx: ScoreCtx): boolean {
  const fardOk = !isFardApplicable(ctx)
    ? true
    : FARD_KEYS.every((key) => {
        const status = fardStatus(items, key);
        if (status !== 'jamaah' && status !== 'alone') return false;
        if (ctx.jamaahExpected && status !== 'jamaah') return false;
        return true;
      });

  if (!fardOk) return false;

  const waiveNonSalah = isNonSalahWaived(ctx);
  if (waiveNonSalah) return true;

  const postOk = FARD_KEYS.every(
    (key) => items.postPrayerAdhkar?.[key] === true,
  );
  if (!postOk) return false;

  if (!items.adhkar?.morning || !items.adhkar?.evening) return false;

  const pages = items.quran?.pages ?? 0;
  if (pages < ctx.quranTierPages) return false;

  for (const act of ['qiyam', 'witr', 'wird'] as const) {
    const status = items.night?.[act];
    if (status === 'planned_not_done') return false;
    // Unplanned or planned both count as "done"; unset means not planned.
  }

  return true;
}

export function dayTier(items: DayItems, ctx: ScoreCtx): DayTier {
  if (isPerfect(items, ctx)) return 'perfect';
  if (isFive(items, ctx)) return 'five';
  if (isPresent(items, ctx)) return 'present';
  return 'none';
}

/**
 * A fard already logged as missed or qada: the day can no longer reach Five,
 * so an open day with one is settled for the salah streaks.
 */
/** A prayer marked missed; a late (qada) prayer is not a miss. */
export function hasMissedFard(items: DayItems): boolean {
  return FARD_KEYS.some((key) => fardStatus(items, key) === 'missed');
}

export function hasFardFailure(items: DayItems): boolean {
  return FARD_KEYS.some((key) => {
    const status = fardStatus(items, key);
    return status === 'missed' || status === 'qada';
  });
}
