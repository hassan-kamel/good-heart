/**
 * Badge catalog. Keys are stable identifiers stored by the API; titles and
 * descriptions live in the app's copy catalogs, keyed by `key`.
 *
 * A ladder is one badge that climbs tiers (leaf → silver → gold → noor)
 * instead of repeating: «حارس الفجر» at 7 days, then 40, 100, 365.
 */

export const BADGE_TIERS = ['leaf', 'silver', 'gold', 'noor'] as const;
export type BadgeTier = (typeof BADGE_TIERS)[number];

export const BADGE_GROUPS = [
  'salah',
  'quran',
  'adhkar',
  'fasting',
  'steady',
  'season',
] as const;
export type BadgeGroup = (typeof BADGE_GROUPS)[number];

/** XP for earning a badge, by tier. Awarded once per key. */
export const BADGE_XP: Readonly<Record<BadgeTier, number>> = {
  leaf: 50,
  silver: 120,
  gold: 300,
  noor: 1000,
};

/** A test applied to one logged day. */
export type BadgeDayTest =
  | 'fajr_on_time'
  | 'five_on_time'
  | 'fajr_asr_on_time'
  | 'all_rawatib'
  | 'witr'
  | 'qiyam'
  | 'duha'
  | 'quran_any'
  | 'kahf_friday'
  | 'morning_evening'
  | 'istighfar'
  | 'tasbih'
  | 'fast_mon_thu'
  | 'saved_before_sunrise';

/** Totals the API already computes; badges read them instead of re-deriving. */
export type BadgeStatKey =
  'perfectDay' | 'fivePrayers' | 'level' | 'activeDays' | 'freezesUsed';

export type BadgeRule =
  /** Consecutive qualifying days. Salah streaks pass over haid/nifas days, non-salah streaks pass over travel/illness. */
  | { kind: 'streak'; test: BadgeDayTest; passOver: 'salah' | 'non_salah' }
  /** Qualifying days in total, not necessarily in a row. */
  | { kind: 'count'; test: BadgeDayTest }
  /** Lifetime Quran pages logged. */
  | { kind: 'quran_pages' }
  /** Reads a stat the API supplies. */
  | { kind: 'stat'; stat: BadgeStatKey }
  /** Came back after 3+ days away and logged 3 days in a row. */
  | { kind: 'comeback' }
  /** Fasted all three white days (13, 14, 15) of one Hijri month. */
  | { kind: 'white_days' }
  /** Six fasts in Shawwal after Eid, in one year. */
  | { kind: 'shawwal_six' }
  /** Fasted the day of Arafah (9 Dhu al-Hijjah). */
  | { kind: 'arafah' }
  /** Morning and evening adhkar on each of 1 to 9 Dhu al-Hijjah, in one year. */
  | { kind: 'dhul_hijjah_adhkar' }
  /** Qiyam on the nights of the last ten of one Ramadan. */
  | { kind: 'last_ten_qiyam' }
  /** Qiyam on the odd nights (21, 23, 25, 27, 29) of one Ramadan. */
  | { kind: 'odd_nights_qiyam' };

export type BadgeDef = {
  key: string;
  group: BadgeGroup;
  tier: BadgeTier;
  target: number;
  rule: BadgeRule;
  /** Hidden as «؟» until earned. */
  secret?: boolean;
  /** Ladder id, shared by every rung of the same badge. */
  ladder?: string;
};

const salahStreak = (test: BadgeDayTest): BadgeRule => ({
  kind: 'streak',
  test,
  passOver: 'salah',
});
const habitStreak = (test: BadgeDayTest): BadgeRule => ({
  kind: 'streak',
  test,
  passOver: 'non_salah',
});
const count = (test: BadgeDayTest): BadgeRule => ({ kind: 'count', test });
const stat = (s: BadgeStatKey): BadgeRule => ({ kind: 'stat', stat: s });

export const BADGES: readonly BadgeDef[] = [
  // The six badges the app already shows (profile.tsx derivedBadges).
  {
    key: 'perfect7',
    group: 'steady',
    tier: 'leaf',
    target: 7,
    rule: stat('perfectDay'),
  },
  {
    key: 'perfect30',
    group: 'steady',
    tier: 'gold',
    target: 30,
    rule: stat('perfectDay'),
  },
  {
    key: 'five40',
    group: 'salah',
    tier: 'gold',
    target: 40,
    rule: stat('fivePrayers'),
  },
  {
    key: 'level10',
    group: 'steady',
    tier: 'silver',
    target: 10,
    rule: stat('level'),
  },
  {
    key: 'active30',
    group: 'steady',
    tier: 'silver',
    target: 30,
    rule: stat('activeDays'),
  },
  {
    key: 'active100',
    group: 'steady',
    tier: 'gold',
    target: 100,
    rule: stat('activeDays'),
  },

  // Salah
  {
    key: 'fajr7',
    group: 'salah',
    tier: 'leaf',
    target: 7,
    rule: salahStreak('fajr_on_time'),
    ladder: 'fajr',
  },
  {
    key: 'fajr40',
    group: 'salah',
    tier: 'silver',
    target: 40,
    rule: salahStreak('fajr_on_time'),
    ladder: 'fajr',
  },
  {
    key: 'fajr100',
    group: 'salah',
    tier: 'gold',
    target: 100,
    rule: salahStreak('fajr_on_time'),
    ladder: 'fajr',
  },
  {
    key: 'fajr365',
    group: 'salah',
    tier: 'noor',
    target: 365,
    rule: salahStreak('fajr_on_time'),
    ladder: 'fajr',
  },
  {
    key: 'bardain',
    group: 'salah',
    tier: 'silver',
    target: 14,
    rule: salahStreak('fajr_asr_on_time'),
  },
  {
    key: 'ontime30',
    group: 'salah',
    tier: 'gold',
    target: 30,
    rule: salahStreak('five_on_time'),
  },
  {
    key: 'rawatib7',
    group: 'salah',
    tier: 'silver',
    target: 7,
    rule: habitStreak('all_rawatib'),
  },
  {
    key: 'witr30',
    group: 'salah',
    tier: 'silver',
    target: 30,
    rule: count('witr'),
  },
  {
    key: 'qiyam10',
    group: 'salah',
    tier: 'gold',
    target: 10,
    rule: count('qiyam'),
  },
  {
    key: 'duha7',
    group: 'salah',
    tier: 'leaf',
    target: 7,
    rule: count('duha'),
  },

  // Quran
  {
    key: 'page1',
    group: 'quran',
    tier: 'leaf',
    target: 1,
    rule: { kind: 'quran_pages' },
    ladder: 'mushaf',
  },
  {
    key: 'juz1',
    group: 'quran',
    tier: 'silver',
    target: 20,
    rule: { kind: 'quran_pages' },
    ladder: 'mushaf',
  },
  {
    key: 'khatm',
    group: 'quran',
    tier: 'noor',
    target: 604,
    rule: { kind: 'quran_pages' },
    ladder: 'mushaf',
  },
  {
    key: 'kahf4',
    group: 'quran',
    tier: 'silver',
    target: 4,
    rule: count('kahf_friday'),
  },
  {
    key: 'wird30',
    group: 'quran',
    tier: 'gold',
    target: 30,
    rule: habitStreak('quran_any'),
  },

  // Adhkar
  {
    key: 'adhkar7',
    group: 'adhkar',
    tier: 'leaf',
    target: 7,
    rule: habitStreak('morning_evening'),
    ladder: 'adhkar',
  },
  {
    key: 'adhkar40',
    group: 'adhkar',
    tier: 'gold',
    target: 40,
    rule: habitStreak('morning_evening'),
    ladder: 'adhkar',
  },
  // The log records istighfar and tasbih as done or not, so these count days, not repetitions.
  {
    key: 'istighfar30',
    group: 'adhkar',
    tier: 'silver',
    target: 30,
    rule: count('istighfar'),
  },
  {
    key: 'tasbih40',
    group: 'adhkar',
    tier: 'silver',
    target: 40,
    rule: count('tasbih'),
  },

  // Fasting (the log's `fasting` field is voluntary fasts)
  {
    key: 'monthu8',
    group: 'fasting',
    tier: 'silver',
    target: 8,
    rule: count('fast_mon_thu'),
  },
  {
    key: 'whiteDays',
    group: 'fasting',
    tier: 'silver',
    target: 3,
    rule: { kind: 'white_days' },
  },
  {
    key: 'shawwal6',
    group: 'fasting',
    tier: 'gold',
    target: 6,
    rule: { kind: 'shawwal_six' },
  },
  {
    key: 'arafah',
    group: 'fasting',
    tier: 'gold',
    target: 1,
    rule: { kind: 'arafah' },
  },

  // Steadiness
  {
    key: 'comeback',
    group: 'steady',
    tier: 'leaf',
    target: 1,
    rule: { kind: 'comeback' },
  },
  {
    key: 'freeze1',
    group: 'steady',
    tier: 'leaf',
    target: 1,
    rule: stat('freezesUsed'),
  },
  {
    key: 'active365',
    group: 'steady',
    tier: 'noor',
    target: 365,
    rule: stat('activeDays'),
  },
  {
    key: 'level25',
    group: 'steady',
    tier: 'gold',
    target: 25,
    rule: stat('level'),
  },

  // Seasons
  {
    key: 'lastTen',
    group: 'season',
    tier: 'gold',
    target: 9,
    rule: { kind: 'last_ten_qiyam' },
  },
  {
    key: 'dhulHijjah',
    group: 'season',
    tier: 'gold',
    target: 9,
    rule: { kind: 'dhul_hijjah_adhkar' },
  },

  // Secret
  {
    key: 'early10',
    group: 'steady',
    tier: 'silver',
    target: 10,
    rule: count('saved_before_sunrise'),
    secret: true,
  },
  {
    key: 'oddNights',
    group: 'season',
    tier: 'noor',
    target: 5,
    rule: { kind: 'odd_nights_qiyam' },
    secret: true,
  },
];

/*
 * Waiting on product decisions (data the log does not record yet):
 * - «رمضان كاملًا»: Ramadan fasting is obligatory and not in `fasting`.
 * - «ساعة الإجابة»: dua in the last hour of Friday is not logged.
 */

export function badgeByKey(key: string): BadgeDef | undefined {
  return BADGES.find((b) => b.key === key);
}

export function badgeXp(def: BadgeDef): number {
  return BADGE_XP[def.tier];
}
