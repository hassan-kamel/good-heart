import {
  addDays,
  computeFivePrayersStreak,
  computeLenientStreak,
  computePerfectDayStreak,
  hasFardFailure,
  isFive,
  isAllPrayed,
  hasMissedFard,
  isPerfect,
  isPresent,
  publicConsistencyPercent,
  type DayStreakInput,
  type ExcuseKind,
  type QuranTierPages,
  type ScoreCtx,
} from '@good-heart/core';
import type { StreakDayState, StreaksData, TodayStreakStatus } from '../types';
import type { LocalContext } from './context';
import { readItems, todayKey } from './days';
import { exemptDateSet } from './exemptions';
import { readProfile } from './profile';

/** Where today stands for this streak, so Today can say the right line. */
function todayStatus(
  inputs: readonly DayStreakInput[],
  today: string,
): TodayStreakStatus {
  const day = inputs.find((d) => d.date === today);
  if (day?.qualifies) return 'done';
  if (day?.exemptionActive || day?.excusedNonSalah) return 'rest';
  if (day && day.open === false) return 'broken';
  return 'open';
}

function recentDays(
  inputs: readonly DayStreakInput[],
  today: string,
  firstDate: string | undefined,
): { date: string; state: StreakDayState }[] {
  const byDate = new Map(inputs.map((d) => [d.date, d]));
  const out: { date: string; state: StreakDayState }[] = [];
  for (let back = 6; back >= 0; back -= 1) {
    const date = addDays(today, -back);
    const day = byDate.get(date);
    let state: StreakDayState;
    if (day?.qualifies) state = 'done';
    else if (date === today) state = 'today';
    else if (day?.exemptionActive || day?.excusedNonSalah) state = 'rest';
    else if (!firstDate || date < firstDate) state = 'none';
    else state = 'missed';
    out.push({ date, state });
  }
  return out;
}

/** Length of the run that ended on `brokenOn` (exempt days pass over). */
function endedRun(inputs: readonly DayStreakInput[], brokenOn: string | null) {
  if (!brokenOn) return 0;
  let run = 0;
  for (let i = inputs.length - 1; i >= 0; i -= 1) {
    const day = inputs[i]!;
    if (day.date >= brokenOn) continue;
    if (day.qualifies) run += 1;
    else if (!day.exemptionActive && !day.excusedNonSalah) break;
  }
  return run;
}

function withHistory<T extends { lastBrokenOn: string | null }>(
  streak: T,
  inputs: readonly DayStreakInput[],
  today: string,
  firstDate: string | undefined,
) {
  return {
    ...streak,
    total: inputs.filter((d) => d.qualifies).length,
    recent: recentDays(inputs, today, firstDate),
    todayStatus: todayStatus(inputs, today),
    endedRun: endedRun(inputs, streak.lastBrokenOn),
  };
}

type StreakDayRow = {
  id: string;
  date: string;
  excuse_kind: string | null;
  locked_at: string | null;
};

export async function getStreaks(ctx: LocalContext): Promise<StreaksData> {
  const profile = await readProfile(ctx);
  const dayRows = await ctx.db.all<StreakDayRow>(
    'SELECT id, date, excuse_kind, locked_at FROM days ORDER BY date ASC',
  );
  const exempt = await exemptDateSet(ctx.db);
  const fiveInputs: DayStreakInput[] = [];
  const perfectInputs: DayStreakInput[] = [];
  const quranInputs: DayStreakInput[] = [];

  for (const day of dayRows) {
    const items = await readItems(ctx.db, day.id);
    const exemptionActive = exempt.has(day.date);
    const sctx: ScoreCtx = {
      jamaahExpected: profile.jamaahExpected,
      quranTierPages: profile.quranTier as QuranTierPages,
      excuseKind: day.excuse_kind as ExcuseKind | null,
      exemptionActive,
    };
    const five = isFive(items, sctx);
    const perfect = isPerfect(items, sctx);
    const present = isPresent(items, sctx);
    const lockedEmpty = Boolean(day.locked_at) && !present && !exemptionActive;
    const pages = items.quran?.pages ?? 0;
    // Today, still editable: an unfinished day must not read as a break.
    const open = !day.locked_at;
    const salahOpen = open && !hasFardFailure(items);

    // Late (qada) prayers count here; only a missed prayer breaks the day.
    fiveInputs.push({
      date: day.date,
      qualifies: isAllPrayed(items, sctx),
      lockedEmpty,
      exemptionActive,
      open: open && !hasMissedFard(items),
    });
    perfectInputs.push({
      date: day.date,
      qualifies: perfect,
      lockedEmpty,
      exemptionActive,
      excusedNonSalah: Boolean(day.excuse_kind),
      perfectNonSalahOnlyFail: five && !perfect,
      perfectFardFailed: !five && !exemptionActive,
      open: salahOpen,
    });
    quranInputs.push({
      date: day.date,
      qualifies: pages >= profile.quranTier,
      lockedEmpty: Boolean(day.locked_at) && pages === 0,
      excusedNonSalah: Boolean(day.excuse_kind),
      exemptionActive,
      open,
    });
  }

  const progress = await ctx.db.get<{
    consistency_prayer: number;
    consistency_quran: number;
    consistency_remembrance: number;
    consistency_as_of: string | null;
    lifetime_active_days: number;
  }>(
    'SELECT consistency_prayer, consistency_quran, consistency_remembrance, consistency_as_of, lifetime_active_days FROM journey_progress WHERE id = 1',
  );
  const prayer = progress?.consistency_prayer ?? 0;
  const quran = progress?.consistency_quran ?? 0;
  const remembrance = progress?.consistency_remembrance ?? 0;
  const overall = 0.5 * prayer + 0.3 * quran + 0.2 * remembrance;

  const today = todayKey(ctx, profile);
  const firstDate = dayRows[0]?.date;

  return {
    today,
    fivePrayers: withHistory(
      computeFivePrayersStreak(fiveInputs),
      fiveInputs,
      today,
      firstDate,
    ),
    perfectDay: withHistory(
      computePerfectDayStreak(perfectInputs),
      perfectInputs,
      today,
      firstDate,
    ),
    quranTier: withHistory(
      computeLenientStreak(quranInputs),
      quranInputs,
      today,
      firstDate,
    ),
    consistency: {
      overall: publicConsistencyPercent(overall),
      prayer,
      quran,
      remembrance,
      asOf: progress?.consistency_as_of ?? null,
    },
    lifetimeActiveDays: progress?.lifetime_active_days ?? 0,
  };
}
