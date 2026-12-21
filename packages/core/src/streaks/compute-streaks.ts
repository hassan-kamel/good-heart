import {
  FREEZE_EARN_EVERY,
  FREEZE_MAX,
  emptyStreak,
  type DayStreakInput,
  type Streak,
  type StreakKind,
} from './types.js';

function earnFreezeOnQualify(
  qualifyingCount: number,
  freezesLeft: number,
): number {
  if (qualifyingCount > 0 && qualifyingCount % FREEZE_EARN_EVERY === 0) {
    return Math.min(FREEZE_MAX, freezesLeft + 1);
  }
  return freezesLeft;
}

/**
 * Salah strict: 5-Prayers streak.
 * - Qualifies when the caller says all five were prayed (the app passes
 *   isAllPrayed: jamaah, alone or qada)
 * - Missed/locked empty → restart at 0
 * - No grace, freeze, or travel/illness excuse
 * - Haid/nifas owner: pass over (no +1, no break)
 * - Public projection path: caller sets qualifies=true on exempt days (no exemptionActive)
 */
export function computeFivePrayersStreak(days: DayStreakInput[]): Streak {
  let current = 0;
  let longest = 0;
  let lastBrokenOn: string | null = null;

  for (const day of days) {
    if (day.open && !day.qualifies) continue;
    if (day.exemptionActive) {
      continue;
    }
    if (day.lockedEmpty || !day.qualifies) {
      if (current > 0) lastBrokenOn = day.date;
      current = 0;
      continue;
    }
    current += 1;
    longest = Math.max(longest, current);
  }

  return { current, longest, lastBrokenOn };
}

type LenientState = {
  current: number;
  longest: number;
  lastBrokenOn: string | null;
  graceUsedOn: string | null;
  freezesLeft: number;
  qualifyingCount: number;
  /** Grace was used and we are waiting for the next day to confirm. */
  awaitingGraceConfirm: boolean;
};

function initialLenient(): LenientState {
  return {
    current: 0,
    longest: 0,
    lastBrokenOn: null,
    graceUsedOn: null,
    freezesLeft: 0,
    qualifyingCount: 0,
    awaitingGraceConfirm: false,
  };
}

function onQualify(state: LenientState): void {
  state.awaitingGraceConfirm = false;
  state.current += 1;
  state.qualifyingCount += 1;
  state.longest = Math.max(state.longest, state.current);
  state.freezesLeft = earnFreezeOnQualify(
    state.qualifyingCount,
    state.freezesLeft,
  );
}

/** Handle a non-qualifying day under lenient rules. */
function onMiss(state: LenientState, date: string): void {
  if (!state.awaitingGraceConfirm && state.graceUsedOn === null) {
    // First miss in this stretch: burn grace (adds 0 to count).
    state.awaitingGraceConfirm = true;
    state.graceUsedOn = date;
    return;
  }

  // Grace already pending or spent - try freeze.
  if (state.freezesLeft > 0) {
    state.freezesLeft -= 1;
    state.awaitingGraceConfirm = false;
    return;
  }

  if (state.current > 0) state.lastBrokenOn = date;
  state.current = 0;
  state.awaitingGraceConfirm = false;
  state.graceUsedOn = null;
}

/**
 * Perfect-Day streak.
 * - Missed/qada fard → immediate break (no grace/freeze)
 * - Non-salah-only fail → grace then freeze
 * - Excused travel/illness: pass over when fard ok
 * - Haid/nifas owner: pass over when only fard is skipped
 */
export function computePerfectDayStreak(days: DayStreakInput[]): Streak {
  const state = initialLenient();

  for (const day of days) {
    if (day.open && !day.qualifies) continue;
    if (day.perfectFardFailed) {
      if (state.current > 0) state.lastBrokenOn = day.date;
      state.current = 0;
      state.awaitingGraceConfirm = false;
      state.graceUsedOn = null;
      continue;
    }

    if (day.exemptionActive && !day.qualifies && !day.perfectNonSalahOnlyFail) {
      // Owner exempt, non-salah not evaluated as fail: pass over.
      continue;
    }

    if (day.excusedNonSalah) {
      if (day.qualifies) onQualify(state);
      continue;
    }

    if (day.qualifies) {
      onQualify(state);
      continue;
    }

    // Non-salah failure (or general miss with fard ok)
    onMiss(state, day.date);
  }

  return {
    current: state.current,
    longest: state.longest,
    lastBrokenOn: state.lastBrokenOn,
    graceUsedOn: state.graceUsedOn,
    freezesLeft: state.freezesLeft,
  };
}

/**
 * Non-salah lenient streak: grace → freeze → break.
 * Excused travel/illness: pass over.
 */
export function computeLenientStreak(days: DayStreakInput[]): Streak {
  const state = initialLenient();

  for (const day of days) {
    if (day.open && !day.qualifies) continue;
    if (day.excusedNonSalah) continue;

    if (day.qualifies) {
      onQualify(state);
      continue;
    }

    onMiss(state, day.date);
  }

  return {
    current: state.current,
    longest: state.longest,
    lastBrokenOn: state.lastBrokenOn,
    graceUsedOn: state.graceUsedOn,
    freezesLeft: state.freezesLeft,
  };
}

export function computeStreak(
  kind: StreakKind,
  days: DayStreakInput[],
): Streak {
  switch (kind) {
    case 'five_prayers':
      return computeFivePrayersStreak(days);
    case 'perfect_day':
      return computePerfectDayStreak(days);
    default:
      return computeLenientStreak(days);
  }
}

export { emptyStreak };
