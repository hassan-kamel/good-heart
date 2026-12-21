import {
  displayedLevel,
  levelFor,
  stageFor,
  trackLevelFor,
  xpToNextLevel,
} from '@good-heart/core';
import type { JourneyData } from '../types';
import type { LocalContext } from './context';
import type { SqlDb } from './db/types';

export type JourneyRow = {
  total_xp: number;
  max_level: number;
  prayer_xp: number;
  quran_xp: number;
  remembrance_xp: number;
  lifetime_active_days: number;
  lifetime_quran_pages: number;
  khatm_count: number;
  last_active_date: string | null;
  badges_synced_at: string | null;
};

export async function readJourneyRow(db: SqlDb): Promise<JourneyRow | null> {
  return db.get<JourneyRow>('SELECT * FROM journey_progress WHERE id = 1');
}

/** Recomputes the journey totals from the XP ledger and days (server parity). */
export async function refreshJourneyProgress(
  db: SqlDb,
  now: Date,
): Promise<void> {
  const sums = await db.get<{
    total: number;
    prayer: number;
    quran: number;
    remembrance: number;
  }>(
    `SELECT
       COALESCE(SUM(amount), 0) AS total,
       COALESCE(SUM(CASE WHEN track = 'prayer' THEN amount END), 0) AS prayer,
       COALESCE(SUM(CASE WHEN track = 'quran' THEN amount END), 0) AS quran,
       COALESCE(SUM(CASE WHEN track = 'remembrance' THEN amount END), 0) AS remembrance
     FROM xp_ledger`,
  );
  const totalXp = Number(sums?.total ?? 0);
  const existing = await readJourneyRow(db);
  const maxLevel = Math.max(existing?.max_level ?? 1, levelFor(totalXp));

  const active = await db.get<{ n: number; last: string | null }>(
    "SELECT count(*) AS n, max(date) AS last FROM days WHERE tier <> 'none'",
  );
  const pages = await db.get<{ pages: number }>(
    `SELECT COALESCE(SUM(CAST(json_extract(outcome, '$.pages') AS INTEGER)), 0) AS pages
       FROM day_items WHERE act_key = 'quran'`,
  );

  await db.run(
    `INSERT INTO journey_progress
       (id, total_xp, max_level, prayer_xp, quran_xp, remembrance_xp,
        lifetime_active_days, lifetime_quran_pages, last_active_date, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       total_xp = excluded.total_xp,
       max_level = excluded.max_level,
       prayer_xp = excluded.prayer_xp,
       quran_xp = excluded.quran_xp,
       remembrance_xp = excluded.remembrance_xp,
       lifetime_active_days = excluded.lifetime_active_days,
       lifetime_quran_pages = excluded.lifetime_quran_pages,
       last_active_date = excluded.last_active_date,
       updated_at = excluded.updated_at`,
    [
      totalXp,
      maxLevel,
      Number(sums?.prayer ?? 0),
      Number(sums?.quran ?? 0),
      Number(sums?.remembrance ?? 0),
      Number(active?.n ?? 0),
      Number(pages?.pages ?? 0),
      active?.last ?? null,
      now.toISOString(),
    ],
  );
}

export async function getJourney(ctx: LocalContext): Promise<JourneyData> {
  const progress = await readJourneyRow(ctx.db);
  const points = await ctx.db.get<{ total: number }>(
    'SELECT COALESCE(SUM(total), 0) AS total FROM days',
  );
  const totalXp = progress?.total_xp ?? 0;
  const maxLevel = progress?.max_level ?? 1;
  const level = displayedLevel(totalXp, maxLevel);
  const stage = stageFor(level);
  const track = (xp: number) => ({ xp, level: trackLevelFor(xp) });
  return {
    level,
    stageId: stage.id,
    stageNameAr: stage.nameAr,
    totalXp,
    xpToNext: xpToNextLevel(totalXp),
    maxLevel,
    tracks: {
      prayer: track(progress?.prayer_xp ?? 0),
      quran: track(progress?.quran_xp ?? 0),
      remembrance: track(progress?.remembrance_xp ?? 0),
    },
    lifetimeActiveDays: progress?.lifetime_active_days ?? 0,
    lifetimeQuranPages: progress?.lifetime_quran_pages ?? 0,
    lifetimePoints: Number(points?.total ?? 0),
    lastActiveDate: progress?.last_active_date ?? null,
    liveLevel: levelFor(totalXp),
  };
}
