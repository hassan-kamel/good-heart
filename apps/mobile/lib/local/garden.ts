import {
  GARDEN_STAGES,
  computeFivePrayersStreak,
  computeGarden,
  isAllPrayed,
  hasMissedFard,
  isPresent,
  type DayStreakInput,
  type ExcuseKind,
  type QuranTierPages,
  type ScoreCtx,
} from '@good-heart/core';
import type { GardenData } from '../types';
import type { LocalContext } from './context';
import { readItems, todayKey } from './days';
import { exemptDateSet } from './exemptions';
import { readProfile } from './profile';

type GardenDayRow = {
  id: string;
  date: string;
  percent: number;
  excuse_kind: string | null;
  locked_at: string | null;
};

export async function getGarden(ctx: LocalContext): Promise<GardenData> {
  const profile = await readProfile(ctx);
  const asOf = todayKey(ctx, profile);
  const progress = await ctx.db.get<{ lifetime_active_days: number }>(
    'SELECT lifetime_active_days FROM journey_progress WHERE id = 1',
  );
  const dayRows = await ctx.db.all<GardenDayRow>(
    'SELECT id, date, percent, excuse_kind, locked_at FROM days ORDER BY date ASC',
  );
  const exempt = await exemptDateSet(ctx.db);
  const percents: number[] = [];
  const fiveInputs: DayStreakInput[] = [];

  for (const day of dayRows) {
    const items = await readItems(ctx.db, day.id);
    const exemptionActive = exempt.has(day.date);
    const sctx: ScoreCtx = {
      jamaahExpected: profile.jamaahExpected,
      quranTierPages: profile.quranTier as QuranTierPages,
      excuseKind: day.excuse_kind as ExcuseKind | null,
      exemptionActive,
    };
    percents.push(day.percent);
    const present = isPresent(items, sctx);
    const open = !day.locked_at;
    fiveInputs.push({
      date: day.date,
      qualifies: isAllPrayed(items, sctx),
      lockedEmpty: Boolean(day.locked_at) && !present && !exemptionActive,
      exemptionActive,
      open: open && !hasMissedFard(items),
    });
  }

  const recent = percents.slice(-7);
  const avgDisplayPercent7d =
    recent.length === 0
      ? 0
      : Math.round(recent.reduce((s, p) => s + p, 0) / recent.length);
  const fivePrayersAlive = computeFivePrayersStreak(fiveInputs).current > 0;

  const excuse = await ctx.db.get<{ id: string }>(
    'SELECT id FROM excused_days WHERE start_date <= ? AND end_date >= ? LIMIT 1',
    [asOf, asOf],
  );
  const ownerResting = exempt.has(asOf) || Boolean(excuse);
  const lifetimeActiveDays = progress?.lifetime_active_days ?? 0;
  const garden = computeGarden({
    lifetimeActiveDays,
    avgDisplayPercent7d,
    fivePrayersAlive,
    ownerResting,
  });

  return {
    enabled: true,
    asOf,
    stageId: garden.stageId,
    stageNameAr: garden.stageNameAr,
    vitality: Math.round(garden.vitality),
    mood: garden.mood,
    prayerPart: garden.prayerPart,
    lifetimeActiveDays,
    avgDisplayPercent7d,
    fivePrayersAlive,
    stages: GARDEN_STAGES.map((stage) => ({
      id: stage.id,
      nameAr: stage.nameAr,
      minLifetimeDays: stage.minLifetimeDays,
      unlocked: lifetimeActiveDays >= stage.minLifetimeDays,
    })),
  };
}
