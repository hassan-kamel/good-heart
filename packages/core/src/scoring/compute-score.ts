import {
  DAILY_CEILING,
  FARD_KEYS,
  MISC_ADHKAR_KEYS,
  SUNNAH_KEYS,
  displayPercent,
  fardScorePoints,
  plannedActScore,
  type DayItems,
  type ScoreCtx,
} from './config.js';
import { dayTier, type DayTier } from './day-tier.js';
import {
  excuseWaivesFastingPenalty,
  excuseWaivesNightPenalty,
} from '../excuse/scope.js';
import { shouldSkipFardScoring } from '../exemption/rules.js';

export type ScoreResult = {
  total: number;
  percent: number;
  tier: DayTier;
  ceiling: typeof DAILY_CEILING;
  scoringVersion: 2;
  /** Breakdown for debugging / fixtures; not a public surface. */
  parts: {
    fard: number;
    /** Negative share of `fard` from missed and qada prayers (≤ 0). */
    fardPenalty: number;
    sunnah: number;
    postPrayerAdhkar: number;
    dailyAdhkar: number;
    night: number;
    quran: number;
    hifz: number;
    misc: number;
    fasting: number;
    qadaBacklog: number;
  };
};

export function computeScore(items: DayItems, ctx: ScoreCtx): ScoreResult {
  let fard = 0;
  let fardPenalty = 0;
  if (!shouldSkipFardScoring(ctx)) {
    for (const key of FARD_KEYS) {
      const points = fardScorePoints(items.fard?.[key], ctx.jamaahExpected);
      fard += points;
      if (points < 0) fardPenalty += points;
    }
  }

  let sunnah = 0;
  for (const key of SUNNAH_KEYS) {
    if (items.sunnah?.[key]) sunnah += 3;
  }

  let postPrayerAdhkar = 0;
  for (const key of FARD_KEYS) {
    if (items.postPrayerAdhkar?.[key]) postPrayerAdhkar += 2;
  }

  let dailyAdhkar = 0;
  if (items.adhkar?.waking) dailyAdhkar += 2;
  if (items.adhkar?.morning) dailyAdhkar += 2;
  if (items.adhkar?.evening) dailyAdhkar += 2;

  const waiveNight = excuseWaivesNightPenalty(ctx);
  let night = 0;
  night += plannedActScore(items.night?.qiyam, waiveNight);
  night += plannedActScore(items.night?.witr, waiveNight);
  night += plannedActScore(items.night?.wird, waiveNight);

  const pages = Math.max(0, items.quran?.pages ?? 0);
  const quran = Math.min(20, pages); // +1/page, counted to 20 in the score
  const hifz = (items.quran?.hifzHalfPages ?? 0) > 0 ? 5 : 0;

  let misc = 0;
  for (const key of MISC_ADHKAR_KEYS) {
    if (items.misc?.[key]) misc += 1;
  }

  const waiveFast = excuseWaivesFastingPenalty(ctx);
  const fasting = plannedActScore(items.fasting, waiveFast);

  const qadaBacklog = Math.min(5, Math.max(0, items.qadaBacklog ?? 0)) * 3;

  // Ceiling acts sum; fasting + qada backlog sit outside the ceiling but still
  // add to the raw total (spec: outside the ceiling).
  const ceilingTotal =
    fard +
    sunnah +
    postPrayerAdhkar +
    dailyAdhkar +
    night +
    quran +
    hifz +
    misc;
  const total = ceilingTotal + fasting + qadaBacklog;

  return {
    total,
    percent: displayPercent(total),
    tier: dayTier(items, ctx),
    ceiling: DAILY_CEILING,
    scoringVersion: 2,
    parts: {
      fard,
      fardPenalty,
      sunnah,
      postPrayerAdhkar,
      dailyAdhkar,
      night,
      quran,
      hifz,
      misc,
      fasting,
      qadaBacklog,
    },
  };
}

/** Build a max-ceiling day (all ceiling acts, no outside-ceiling extras). */
export function maxDayItems(): DayItems {
  return {
    fard: {
      fajr: 'jamaah',
      dhuhr: 'jamaah',
      asr: 'jamaah',
      maghrib: 'jamaah',
      isha: 'jamaah',
    },
    sunnah: {
      fajr: true,
      dhuhr_before: true,
      dhuhr_after: true,
      maghrib: true,
      isha: true,
      duha: true,
    },
    postPrayerAdhkar: {
      fajr: true,
      dhuhr: true,
      asr: true,
      maghrib: true,
      isha: true,
    },
    adhkar: { waking: true, morning: true, evening: true },
    night: { qiyam: 'planned', witr: 'planned', wird: 'planned' },
    quran: { pages: 20, hifzHalfPages: 1 },
    misc: {
      istighfar: true,
      salawat: true,
      tasbih: true,
      tahlil: true,
      takbir: true,
      hawqala: true,
      basmala: true,
      ayat_kursi: true,
      other: true,
    },
  };
}

/** Floor fixture: 5× missed fard + 3× planned night not done → −93. */
export function floorDayItems(): DayItems {
  return {
    fard: {
      fajr: 'missed',
      dhuhr: 'missed',
      asr: 'missed',
      maghrib: 'missed',
      isha: 'missed',
    },
    night: {
      qiyam: 'planned_not_done',
      witr: 'planned_not_done',
      wird: 'planned_not_done',
    },
  };
}

/**
 * Launcher golden: construct items summing to 129 → 52%.
 * 4×jamaah (120) + 1×alone (20) + 3 sunnah (9) − 2 night planned_not_done (−12)
 * + 0 quran? Wait need exact 129.
 *
 * Simpler: 3×jamaah (90) + 2×alone (40) = 130, then −1 somehow...
 * Or: 4×jamaah (120) + alone (20) = 140 − 11...
 *
 * Use: 3 jamaah (90) + 2 alone (40) = 130, minus nothing → adjust with misc.
 * Actually 129 = 4×jamaah (120) + 3 sunnah (9).
 */
export function golden129DayItems(): DayItems {
  return {
    fard: {
      fajr: 'jamaah',
      dhuhr: 'jamaah',
      asr: 'jamaah',
      maghrib: 'jamaah',
      // isha unset
    },
    sunnah: {
      fajr: true,
      dhuhr_before: true,
      dhuhr_after: true,
    },
  };
}
