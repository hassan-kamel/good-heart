import { publicConsistencyPercent } from '../consistency/strength.js';
import { computeGarden, type GardenMood } from '../garden/compute-garden.js';
import {
  egyptianWeekStart,
  publicLevelSnapshot,
} from '../journey/public-level.js';
import {
  computeFivePrayersStreak,
  computePerfectDayStreak,
} from '../streaks/compute-streaks.js';
import type { DayStreakInput, Streak } from '../streaks/types.js';
import {
  publicProjectionSchema,
  type PublicProjectionDto,
} from './public-dto.js';

export type PublicDayInput = {
  date: string;
  /** Owner truth. */
  exemptionActive: boolean;
  /** Whether the owner logged presence / any act. */
  present: boolean;
  /** Owner Five-tier (false on exempt). */
  fiveQualifiesOwner: boolean;
  /** Owner Perfect-tier after owner rules. */
  perfectQualifiesOwner: boolean;
  /** Non-salah parts of Perfect failed (fard ok or exempt). */
  perfectNonSalahOnlyFail?: boolean;
  /** Fard missed/qada on owner path. */
  perfectFardFailed?: boolean;
  lockedEmpty?: boolean;
  excusedNonSalah?: boolean;
  /** Today, still editable, no fard missed/qada yet (see DayStreakInput). */
  open?: boolean;
};

export type ToPublicProjectionInput = {
  days: PublicDayInput[];
  /** XP frozen at current week start for public level/stage. */
  weeklySnapshotXp: number;
  asOf: string;
  /** Owner consistency overall 0-1. */
  consistencyOverall: number;
  lifetimeActiveDays: number;
  avgDisplayPercent7d: number;
  /** Exact last-active (owner); public only gets activeThisWeek. */
  lastActiveDate: string | null;
};

function streakDay(
  base: { date: string; qualifies: boolean },
  extras: Partial<
    Pick<
      DayStreakInput,
      | 'lockedEmpty'
      | 'exemptionActive'
      | 'excusedNonSalah'
      | 'perfectNonSalahOnlyFail'
      | 'perfectFardFailed'
      | 'open'
    >
  > = {},
): DayStreakInput {
  const out: DayStreakInput = {
    date: base.date,
    qualifies: base.qualifies,
  };
  if (extras.lockedEmpty !== undefined) out.lockedEmpty = extras.lockedEmpty;
  if (extras.exemptionActive !== undefined) {
    out.exemptionActive = extras.exemptionActive;
  }
  if (extras.excusedNonSalah !== undefined) {
    out.excusedNonSalah = extras.excusedNonSalah;
  }
  if (extras.perfectNonSalahOnlyFail !== undefined) {
    out.perfectNonSalahOnlyFail = extras.perfectNonSalahOnlyFail;
  }
  if (extras.perfectFardFailed !== undefined) {
    out.perfectFardFailed = extras.perfectFardFailed;
  }
  if (extras.open !== undefined) out.open = extras.open;
  return out;
}

function publicFiveInputs(days: PublicDayInput[]): DayStreakInput[] {
  return days.map((d) =>
    streakDay(
      {
        date: d.date,
        // Public: exempt days look like five prayed on time → qualifies.
        qualifies: d.exemptionActive || d.fiveQualifiesOwner,
      },
      {
        lockedEmpty: d.exemptionActive ? false : (d.lockedEmpty ?? false),
        open: d.open ?? false,
      },
    ),
  );
}

function publicPerfectInputs(days: PublicDayInput[]): DayStreakInput[] {
  return days.map((d) => {
    if (d.exemptionActive) {
      // Fard treated as met; non-salah evaluated normally via perfectQualifiesOwner.
      const nonSalahFail = d.perfectNonSalahOnlyFail === true;
      return streakDay(
        {
          date: d.date,
          qualifies: d.perfectQualifiesOwner,
        },
        {
          perfectNonSalahOnlyFail: nonSalahFail,
          perfectFardFailed: false,
          excusedNonSalah: d.excusedNonSalah ?? false,
          open: d.open ?? false,
        },
      );
    }
    return streakDay(
      { date: d.date, qualifies: d.perfectQualifiesOwner },
      {
        perfectFardFailed: d.perfectFardFailed ?? false,
        perfectNonSalahOnlyFail: d.perfectNonSalahOnlyFail ?? false,
        excusedNonSalah: d.excusedNonSalah ?? false,
        lockedEmpty: d.lockedEmpty ?? false,
        open: d.open ?? false,
      },
    );
  });
}

function publicTier(
  day: PublicDayInput | undefined,
): PublicProjectionDto['tier'] {
  if (!day) return 'none';
  if (day.exemptionActive) {
    // Fard looks fully prayed; Perfect only when non-salah parts also qualify.
    if (day.perfectQualifiesOwner) return 'perfect';
    if (day.perfectNonSalahOnlyFail) return 'five';
    return 'five';
  }
  if (day.perfectQualifiesOwner) return 'perfect';
  if (day.fiveQualifiesOwner) return 'five';
  if (day.present) return 'present';
  return 'none';
}

/** AC-P4: exempt day ⇒ present; feed events empty. */
export function isPubliclyPresent(day: PublicDayInput): boolean {
  return day.present || day.exemptionActive;
}

export function publicFeedEventsForDay(day: PublicDayInput): [] {
  void day;
  return [];
}

function inEgyptianWeek(date: string, asOf: string): boolean {
  return egyptianWeekStart(date) === egyptianWeekStart(asOf);
}

/**
 * Mask exemptions for every non-owner read.
 * Never include gender, jamaahExpected, excuse, or exemption fields.
 */
export function toPublicProjection(
  input: ToPublicProjectionInput,
): PublicProjectionDto {
  const five = computeFivePrayersStreak(publicFiveInputs(input.days));
  const perfect = computePerfectDayStreak(publicPerfectInputs(input.days));

  const levelSnap = publicLevelSnapshot(input.weeklySnapshotXp, input.asOf);

  const activeThisWeek = input.days.some(
    (d) =>
      inEgyptianWeek(d.date, input.asOf) && (d.present || d.exemptionActive),
  );

  const today = input.days.find((d) => d.date === input.asOf);
  const present = today ? isPubliclyPresent(today) : false;
  const tier = publicTier(today);

  const garden = computeGarden({
    lifetimeActiveDays: input.lifetimeActiveDays,
    avgDisplayPercent7d: input.avgDisplayPercent7d,
    fivePrayersAlive: five.current > 0,
    publicView: true,
  });

  const dto: PublicProjectionDto = {
    level: levelSnap.level,
    stageId: levelSnap.stageId,
    stageNameAr: levelSnap.stageNameAr,
    consistencyPercent: publicConsistencyPercent(input.consistencyOverall),
    activeThisWeek,
    fivePrayersStreak: { current: five.current, longest: five.longest },
    perfectDayStreak: { current: perfect.current, longest: perfect.longest },
    present,
    tier,
    gardenMood: garden.mood as GardenMood,
    gardenPrayerPart: 100,
    feedEvents: today ? publicFeedEventsForDay(today) : [],
  };

  return publicProjectionSchema.parse(dto);
}

/** Owner streak view helper for AC-P5 divergence fixtures. */
export function ownerFivePrayersStreak(days: PublicDayInput[]): Streak {
  return computeFivePrayersStreak(
    days.map((d) =>
      streakDay(
        { date: d.date, qualifies: d.fiveQualifiesOwner },
        {
          lockedEmpty: d.lockedEmpty ?? false,
          exemptionActive: d.exemptionActive,
        },
      ),
    ),
  );
}

export type { PublicProjectionDto };
