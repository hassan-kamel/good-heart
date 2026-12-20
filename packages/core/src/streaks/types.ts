export type StreakKind =
  | 'five_prayers'
  | 'perfect_day'
  | 'quran_tier'
  | 'adhkar'
  | 'rawatib'
  | 'night'
  | 'fasting';

export type Streak = {
  current: number;
  longest: number;
  lastBrokenOn: string | null;
  /** Non-salah only. */
  graceUsedOn?: string | null;
  /** Non-salah only. */
  freezesLeft?: number;
};

export type DayStreakInput = {
  date: string;
  /** Qualifies for this streak under owner rules. */
  qualifies: boolean;
  /** Locked empty day (breaks salah). */
  lockedEmpty?: boolean;
  /** Haid/nifas: owner pass-over for salah streaks. */
  exemptionActive?: boolean;
  /** Travel/illness: pass-over for non-salah streaks. */
  excusedNonSalah?: boolean;
  /**
   * Perfect-Day: when true, only a non-salah part failed (fard all on time).
   * Enables grace/freeze for Perfect-Day.
   */
  perfectNonSalahOnlyFail?: boolean;
  /** Perfect-Day: fard missed/qada → immediate break. */
  perfectFardFailed?: boolean;
  /**
   * Today, still editable, with nothing logged yet that settles it (callers
   * leave this off once a fard is missed/qada). A non-qualifying open day
   * neither adds to nor breaks any streak; it counts once it qualifies.
   */
  open?: boolean;
};

export const FREEZE_EARN_EVERY = 7 as const;
export const FREEZE_MAX = 2 as const;

export function emptyStreak(withFreezeFields: boolean): Streak {
  if (withFreezeFields) {
    return {
      current: 0,
      longest: 0,
      lastBrokenOn: null,
      graceUsedOn: null,
      freezesLeft: 0,
    };
  }
  return { current: 0, longest: 0, lastBrokenOn: null };
}
