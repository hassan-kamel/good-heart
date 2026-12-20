/** Soft-cap: dayXP = min(raw, 100) + 0.5 × max(0, raw − 100) → max 124. */
export const SOFT_CAP_THRESHOLD = 100 as const;
export const SOFT_CAP_RATE = 0.5 as const;
export const SOFT_CAP_MAX = 124 as const; // 100 + 0.5*49 from raw 149

export const PRAYER_XP = {
  fardJamaah: 10,
  fardAlone: 8,
  fardAloneNoJamaahExpected: 10,
  fardQada: 4,
  sunnah: 2,
  qiyam: 6,
  witr: 4,
  dailyMax: 72,
} as const;

export const QURAN_XP = {
  pageFull: 1, // pages 1-20
  pageHalf: 0.5, // pages 21-40
  pageCap: 40,
  wirdPlanned: 4,
  hifzHalfPage: 5,
  hifzMaxHalfPages: 2,
  dailyMax: 44,
} as const;

export const REMEMBRANCE_XP = {
  postPrayer: 1,
  wakingMorningEvening: 3,
  misc: 1,
  naflFastPlanned: 10,
  dailyMax: 33,
} as const;

export const BONUS_XP = {
  juz: 15,
  khatm: 150,
  hifzJuz: 50,
  dailyQuestMax: 25,
  weeklyQuestMax: 100,
  circleGoalMaxPerWeek: 30,
  circleGoal: 30,
} as const;

export type XpTrack =
  'prayer' | 'quran' | 'remembrance' | 'bonus' | 'quest' | 'circle';

export type LedgerEntry = {
  track: XpTrack;
  sourceKey: string;
  amount: number; // always ≥ 0
};

export function applySoftCap(raw: number): number {
  if (raw <= SOFT_CAP_THRESHOLD) return raw;
  return (
    SOFT_CAP_THRESHOLD + SOFT_CAP_RATE * Math.max(0, raw - SOFT_CAP_THRESHOLD)
  );
}

export function quranPagesXp(pages: number): number {
  const p = Math.max(0, pages);
  const full = Math.min(20, p);
  const half = Math.min(20, Math.max(0, p - 20));
  return full * QURAN_XP.pageFull + half * QURAN_XP.pageHalf;
}
