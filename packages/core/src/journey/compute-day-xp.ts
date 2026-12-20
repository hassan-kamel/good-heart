import {
  FARD_KEYS,
  MISC_ADHKAR_KEYS,
  SUNNAH_KEYS,
  type DayItems,
  type ScoreCtx,
} from '../scoring/config.js';
import { shouldSkipFardScoring } from '../exemption/rules.js';
import {
  type PrayerXpHistoryDay,
  baselinePrayerLedgerEntry,
} from './baseline-prayer-xp.js';
import {
  PRAYER_XP,
  QURAN_XP,
  REMEMBRANCE_XP,
  applySoftCap,
  quranPagesXp,
  type LedgerEntry,
} from './xp-config.js';

export type ComputeDayXpOptions = {
  /** Required when exemptionActive to emit prayer:baseline. */
  prayerHistory?: PrayerXpHistoryDay[];
  date?: string;
  /** Outside-cap bonuses (juz/khatm/quests/circle) - already ≥ 0. */
  outsideCapBonuses?: LedgerEntry[];
};

function fardXp(
  status: string | null | undefined,
  jamaahExpected: boolean,
): number {
  switch (status) {
    case 'jamaah':
      return PRAYER_XP.fardJamaah;
    case 'alone':
      return jamaahExpected
        ? PRAYER_XP.fardAlone
        : PRAYER_XP.fardAloneNoJamaahExpected;
    case 'qada':
      return PRAYER_XP.fardQada;
    default:
      return 0; // missed / unset → 0 XP, never negative
  }
}

/**
 * Compute Journey XP ledger entries for a day.
 * Amounts are always ≥ 0. Soft cap applies to track raw sum; bonuses outside.
 */
export function computeDayXp(
  items: DayItems,
  ctx: ScoreCtx,
  options: ComputeDayXpOptions = {},
): {
  entries: LedgerEntry[];
  rawTrackTotal: number;
  softCapped: number;
  total: number;
} {
  const entries: LedgerEntry[] = [];

  if (shouldSkipFardScoring(ctx)) {
    const history = options.prayerHistory ?? [];
    const date = options.date ?? '1970-01-01';
    const baseline = baselinePrayerLedgerEntry(history, date);
    if (baseline.amount > 0) entries.push(baseline);
  } else {
    for (const key of FARD_KEYS) {
      const amount = fardXp(items.fard?.[key], ctx.jamaahExpected);
      if (amount > 0) {
        entries.push({
          track: 'prayer',
          sourceKey: `act:${key}.primary`,
          amount,
        });
      }
    }
    for (const key of SUNNAH_KEYS) {
      if (items.sunnah?.[key]) {
        entries.push({
          track: 'prayer',
          sourceKey: `act:sunnah.${key}`,
          amount: PRAYER_XP.sunnah,
        });
      }
    }
    if (
      items.night?.qiyam === 'planned' ||
      items.night?.qiyam === 'unplanned'
    ) {
      entries.push({
        track: 'prayer',
        sourceKey: 'act:night.qiyam',
        amount: PRAYER_XP.qiyam,
      });
    }
    if (items.night?.witr === 'planned' || items.night?.witr === 'unplanned') {
      entries.push({
        track: 'prayer',
        sourceKey: 'act:night.witr',
        amount: PRAYER_XP.witr,
      });
    }
  }

  // Quran track (still earns on exempt days)
  const pages = items.quran?.pages ?? 0;
  const pageXp = quranPagesXp(pages);
  if (pageXp > 0) {
    entries.push({
      track: 'quran',
      sourceKey: 'act:quran.pages',
      amount: pageXp,
    });
  }
  if (items.night?.wird === 'planned') {
    entries.push({
      track: 'quran',
      sourceKey: 'act:night.wird',
      amount: QURAN_XP.wirdPlanned,
    });
  }
  const hifz = Math.min(
    QURAN_XP.hifzMaxHalfPages,
    Math.max(0, items.quran?.hifzHalfPages ?? 0),
  );
  if (hifz > 0) {
    entries.push({
      track: 'quran',
      sourceKey: 'act:quran.hifz',
      amount: hifz * QURAN_XP.hifzHalfPage,
    });
  }

  // Remembrance
  for (const key of FARD_KEYS) {
    if (items.postPrayerAdhkar?.[key]) {
      entries.push({
        track: 'remembrance',
        sourceKey: `act:${key}.adhkar`,
        amount: REMEMBRANCE_XP.postPrayer,
      });
    }
  }
  for (const part of ['waking', 'morning', 'evening'] as const) {
    if (items.adhkar?.[part]) {
      entries.push({
        track: 'remembrance',
        sourceKey: `act:adhkar.${part}`,
        amount: REMEMBRANCE_XP.wakingMorningEvening,
      });
    }
  }
  for (const key of MISC_ADHKAR_KEYS) {
    if (items.misc?.[key]) {
      entries.push({
        track: 'remembrance',
        sourceKey: `act:misc.${key}`,
        amount: REMEMBRANCE_XP.misc,
      });
    }
  }
  if (items.fasting === 'planned' || items.fasting === 'unplanned') {
    entries.push({
      track: 'remembrance',
      sourceKey: 'act:fasting.nafl',
      amount: REMEMBRANCE_XP.naflFastPlanned,
    });
  }

  // Ensure non-negative
  for (const e of entries) {
    if (e.amount < 0) e.amount = 0;
  }

  const rawTrackTotal = entries.reduce((s, e) => s + e.amount, 0);
  const softCapped = applySoftCap(rawTrackTotal);
  const outside = options.outsideCapBonuses ?? [];
  for (const b of outside) {
    if (b.amount > 0) entries.push({ ...b, amount: b.amount });
  }
  const outsideSum = outside.reduce((s, e) => s + Math.max(0, e.amount), 0);

  return {
    entries,
    rawTrackTotal,
    softCapped,
    total: softCapped + outsideSum,
  };
}
