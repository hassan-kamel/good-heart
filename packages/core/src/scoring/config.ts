import { z } from 'zod';

/** ACTS scoring contract version. */
export const SCORING_VERSION = 2 as const;

/** Verified daily ceiling: 150+18+10+6+30+20+5+9. */
export const DAILY_CEILING = 248 as const;

/** All five fard missed (−15×5) + three planned night acts not done (−6×3). */
export const DAILY_FLOOR = -93 as const;

export const FARD_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type FardKey = (typeof FARD_KEYS)[number];

export const FARD_STATUSES = ['jamaah', 'alone', 'qada', 'missed'] as const;
export type FardStatus = (typeof FARD_STATUSES)[number];

/** Statuses that count as prayed for the five-prayers streak: on time or late. */
export const PRAYED_STATUSES = ['jamaah', 'alone', 'qada'] as const;

export function isPrayed(status: FardStatus | null | undefined): boolean {
  return (PRAYED_STATUSES as readonly string[]).includes(status ?? '');
}

export const PLANNED_STATUSES = [
  'planned',
  'unplanned',
  'planned_not_done',
] as const;
export type PlannedStatus = (typeof PLANNED_STATUSES)[number];

export const SUNNAH_KEYS = [
  'fajr',
  'dhuhr_before',
  'dhuhr_after',
  'maghrib',
  'isha',
  'duha',
] as const;
export type SunnahKey = (typeof SUNNAH_KEYS)[number];

export const MISC_ADHKAR_KEYS = [
  'istighfar',
  'salawat',
  'tasbih',
  'tahlil',
  'takbir',
  'hawqala',
  'basmala',
  'ayat_kursi',
  'other',
] as const;
export type MiscAdhkarKey = (typeof MISC_ADHKAR_KEYS)[number];

export const QURAN_TIER_PAGES = [1, 2, 5, 10, 20] as const;

/** Standard Madani mushaf page count. */
export const MUSHAF_PAGES = 604 as const;
export type QuranTierPages = (typeof QURAN_TIER_PAGES)[number];

export const EXCUSE_KINDS = ['travel', 'illness'] as const;
export type ExcuseKind = (typeof EXCUSE_KINDS)[number];

export type ScoreCtx = {
  jamaahExpected: boolean;
  quranTierPages: QuranTierPages;
  excuseKind?: ExcuseKind | null;
  /** Owner path only; never set on the public projection path. */
  exemptionActive?: boolean;
};

export const fardStatusSchema = z.enum(FARD_STATUSES);
export const plannedStatusSchema = z.enum(PLANNED_STATUSES);

export const dayItemsSchema = z.object({
  fard: z
    .partialRecord(z.enum(FARD_KEYS), fardStatusSchema.nullable())
    .optional(),
  sunnah: z.partialRecord(z.enum(SUNNAH_KEYS), z.boolean()).optional(),
  postPrayerAdhkar: z.partialRecord(z.enum(FARD_KEYS), z.boolean()).optional(),
  adhkar: z
    .object({
      waking: z.boolean().optional(),
      morning: z.boolean().optional(),
      evening: z.boolean().optional(),
    })
    .optional(),
  night: z
    .object({
      qiyam: plannedStatusSchema.nullable().optional(),
      witr: plannedStatusSchema.nullable().optional(),
      wird: plannedStatusSchema.nullable().optional(),
    })
    .optional(),
  quran: z
    .object({
      pages: z.number().nonnegative().optional(),
      hifzHalfPages: z.number().int().nonnegative().max(2).optional(),
      kahf: z.boolean().optional(),
    })
    .optional(),
  misc: z.partialRecord(z.enum(MISC_ADHKAR_KEYS), z.boolean()).optional(),
  fasting: plannedStatusSchema.nullable().optional(),
  qadaBacklog: z.number().int().nonnegative().optional(),
  /** Any logged act marker used for Present tier when sparse. */
  logged: z.boolean().optional(),
});

export type DayItems = z.infer<typeof dayItemsSchema>;

/** Score points for a single fard outcome. */
export function fardScorePoints(
  status: FardStatus | null | undefined,
  jamaahExpected: boolean,
): number {
  if (!status) return 0;
  switch (status) {
    case 'jamaah':
      return 30;
    case 'alone':
      return jamaahExpected ? 20 : 30;
    case 'qada':
      return -10;
    case 'missed':
      return -15;
  }
}

export function plannedActScore(
  status: PlannedStatus | null | undefined,
  waivePenalty: boolean,
): number {
  if (!status) return 0;
  switch (status) {
    case 'planned':
      return 10;
    case 'unplanned':
      return 4;
    case 'planned_not_done':
      return waivePenalty ? 0 : -6;
  }
}

export function displayPercent(total: number): number {
  return Math.max(0, Math.min(100, Math.round((total / DAILY_CEILING) * 100)));
}
