import {
  addDays,
  BASELINE_PRAYER_SOURCE_KEY,
  SCORING_VERSION,
  computeDayXp,
  computeScore,
  dayItemsSchema,
  dayTier,
  flattenDayItems,
  isFutureDate,
  isPerfect,
  isValidCivilDate,
  levelFor,
  localDateString,
  mergeDayItems,
  unflattenDayItems,
  type DayItemRow,
  type DayItems,
  type ExcuseKind,
  type LedgerEntry,
  type QuranTierPages,
  type ScoreCtx,
} from '@good-heart/core';
import type { DayPatchResult, EarnedBadge, PastDay, TodayDay } from '../types';
import { LocalError, type LocalContext } from './context';
import type { SqlDb } from './db/types';
import { newId } from './ids';
import { readJourneyRow, refreshJourneyProgress } from './journey';
import { readProfile, type ProfileState } from './profile';

/** Runs inside the day write; its XP entries count outside the soft cap. */
export type QuestHook = (
  tx: SqlDb,
  ctx: LocalContext,
  date: string,
  merged: DayItems,
) => Promise<{ entries: LedgerEntry[]; completedKeys: string[] }>;

/** Runs after the day write commits; a failure never fails the save. */
export type BadgeHook = (
  ctx: LocalContext,
) => Promise<{ celebrate: EarnedBadge[]; xpAwarded: number }>;

export type DayWriteHooks = { quests?: QuestHook; badges?: BadgeHook };

type DayRow = {
  id: string;
  date: string;
  total: number;
  percent: number;
  is_perfect: number;
  tier: string;
  xp_earned: number;
  locked_at: string | null;
};

const dayLocked = () =>
  new LocalError(
    423,
    'day_locked',
    'This day is sealed and can no longer be edited.',
  );

export function todayKey(ctx: LocalContext, profile: ProfileState): string {
  return localDateString(ctx.now(), profile.timeZone);
}

export async function readItems(db: SqlDb, dayId: string): Promise<DayItems> {
  const rows = await db.all<{
    act_key: string;
    outcome: string;
    points: number;
  }>('SELECT act_key, outcome, points FROM day_items WHERE day_id = ?', [
    dayId,
  ]);
  return unflattenDayItems(
    rows.map<DayItemRow>((r) => ({
      actKey: r.act_key,
      outcome: JSON.parse(r.outcome) as unknown,
      points: r.points,
    })),
  );
}

async function excuseKindForDate(
  db: SqlDb,
  date: string,
): Promise<ExcuseKind | null> {
  const row = await db.get<{ kind: string }>(
    'SELECT kind FROM excused_days WHERE start_date <= ? AND end_date >= ? LIMIT 1',
    [date, date],
  );
  return (row?.kind as ExcuseKind | undefined) ?? null;
}

export async function isExemptOnDate(
  db: SqlDb,
  date: string,
): Promise<boolean> {
  const row = await db.get<{ n: number }>(
    'SELECT count(*) AS n FROM prayer_exemptions WHERE start_date <= ? AND end_date >= ?',
    [date, date],
  );
  return (row?.n ?? 0) > 0;
}

export async function scoreContext(
  db: SqlDb,
  profile: ProfileState,
  date: string,
): Promise<ScoreCtx> {
  return {
    jamaahExpected: profile.jamaahExpected,
    quranTierPages: profile.quranTier as QuranTierPages,
    excuseKind: await excuseKindForDate(db, date),
    exemptionActive: await isExemptOnDate(db, date),
  };
}

async function prayerXpHistory(db: SqlDb, asOf: string) {
  const rows = await db.all<{
    date: string;
    amount: number;
    source_key: string;
  }>(
    "SELECT date, amount, source_key FROM xp_ledger WHERE track = 'prayer' AND date <= ?",
    [asOf],
  );
  const byDate = new Map<string, { prayerXp: number; exempt: boolean }>();
  for (const row of rows) {
    const cur = byDate.get(row.date) ?? { prayerXp: 0, exempt: false };
    if (row.source_key === BASELINE_PRAYER_SOURCE_KEY) cur.exempt = true;
    cur.prayerXp += row.amount;
    byDate.set(row.date, cur);
  }
  return [...byDate.entries()].map(([date, v]) => ({
    date,
    prayerXp: v.prayerXp,
    exempt: v.exempt,
  }));
}

async function findDay(db: SqlDb, date: string): Promise<DayRow | null> {
  return db.get<DayRow>('SELECT * FROM days WHERE date = ?', [date]);
}

async function ensureDayRow(
  db: SqlDb,
  ctx: LocalContext,
  profile: ProfileState,
  date: string,
): Promise<DayRow> {
  const existing = await findDay(db, date);
  if (existing) return existing;
  const now = ctx.now().toISOString();
  await db.run(
    `INSERT OR IGNORE INTO days (id, date, time_zone, scoring_version, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [newId(), date, profile.timeZone, SCORING_VERSION, now, now],
  );
  const created = await findDay(db, date);
  if (!created) throw new LocalError(404, 'day_missing');
  return created;
}

function toPastDay(day: DayRow, items: DayItems, ctx: ScoreCtx): PastDay {
  return {
    date: day.date,
    total: day.total,
    percent: day.percent,
    isPerfect: day.is_perfect === 1,
    tier: day.tier,
    xpEarned: day.xp_earned,
    lockedAt: day.locked_at,
    items,
    breakdown: computeScore(items, ctx).parts,
  };
}

/** Seal-on-read: finalizes every prior open day. Returns how many it sealed. */
export async function sealPriorDays(ctx: LocalContext): Promise<number> {
  const profile = await readProfile(ctx);
  const today = todayKey(ctx, profile);
  const open = await ctx.db.all<{ id: string; date: string }>(
    'SELECT id, date FROM days WHERE date < ? AND locked_at IS NULL',
    [today],
  );
  const now = ctx.now().toISOString();
  for (const day of open) {
    await ctx.db.transaction(async (tx) => {
      await tx.run(
        'UPDATE xp_ledger SET finalized = 1 WHERE date = ? AND finalized = 0',
        [day.date],
      );
      await tx.run(
        'UPDATE days SET locked_at = ?, updated_at = ? WHERE id = ?',
        [now, now, day.id],
      );
    });
  }
  await fillMissedDays(ctx, profile, today, now);
  if (open.length > 0) await refreshJourneyProgress(ctx.db, ctx.now());
  return open.length;
}

/**
 * Days the app was never opened get an empty, sealed row, from the first
 * record to yesterday, so streaks, the garden and badges see them as missed
 * instead of skipping over them.
 */
async function fillMissedDays(
  ctx: LocalContext,
  profile: ProfileState,
  today: string,
  now: string,
): Promise<void> {
  const first = await ctx.db.get<{ date: string | null }>(
    'SELECT min(date) AS date FROM days WHERE date < ?',
    [today],
  );
  if (!first?.date) return;
  const have = new Set(
    (
      await ctx.db.all<{ date: string }>(
        'SELECT date FROM days WHERE date >= ? AND date < ?',
        [first.date, today],
      )
    ).map((r) => r.date),
  );
  const missing: string[] = [];
  for (let d = first.date; d < today; d = addDays(d, 1)) {
    if (!have.has(d)) missing.push(d);
  }
  if (missing.length === 0) return;
  await ctx.db.transaction(async (tx) => {
    for (const date of missing) {
      await tx.run(
        `INSERT OR IGNORE INTO days (id, date, time_zone, scoring_version, locked_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [newId(), date, profile.timeZone, SCORING_VERSION, now, now, now],
      );
    }
  });
}

export async function getToday(ctx: LocalContext): Promise<TodayDay> {
  await sealPriorDays(ctx);
  const profile = await readProfile(ctx);
  const today = todayKey(ctx, profile);
  return ctx.db.transaction(async (tx) => {
    const day = await ensureDayRow(tx, ctx, profile, today);
    const items = await readItems(tx, day.id);
    const sctx = await scoreContext(tx, profile, today);
    return {
      ...toPastDay(day, items, sctx),
      serverTime: ctx.now().toISOString(),
    };
  });
}

/** A day by civil date. Never creates a row for a past day. */
export async function getDay(
  ctx: LocalContext,
  date: string,
): Promise<PastDay> {
  if (!isValidCivilDate(date)) throw new LocalError(400, 'invalid_date');
  const profile = await readProfile(ctx);
  const today = todayKey(ctx, profile);
  if (date > today) throw new LocalError(404, 'day_not_found');
  if (date === today) {
    const day: TodayDay = await getToday(ctx);
    delete day.serverTime;
    return day;
  }
  await sealPriorDays(ctx);
  const day = await findDay(ctx.db, date);
  const sctx = await scoreContext(ctx.db, profile, date);
  const sealedAt = ctx.now().toISOString();
  if (!day) {
    return {
      date,
      total: 0,
      percent: 0,
      isPerfect: false,
      tier: 'none',
      xpEarned: 0,
      lockedAt: sealedAt,
      items: {},
      breakdown: computeScore({}, sctx).parts,
    };
  }
  const items = await readItems(ctx.db, day.id);
  const past = toPastDay(day, items, sctx);
  return { ...past, lockedAt: past.lockedAt ?? sealedAt };
}

export async function patchDayItems(
  ctx: LocalContext,
  date: string,
  patch: DayItems,
  hooks: DayWriteHooks = {},
): Promise<DayPatchResult> {
  if (!isValidCivilDate(date)) throw new LocalError(400, 'invalid_date');
  const profile = await readProfile(ctx);
  if (isFutureDate(date, profile.timeZone, ctx.now())) {
    throw new LocalError(400, 'future_day');
  }
  await sealPriorDays(ctx);
  if (date < todayKey(ctx, profile)) throw dayLocked();

  const parsed = dayItemsSchema.safeParse(patch);
  if (!parsed.success) throw new LocalError(400, 'invalid_items');

  const saved = await ctx.db.transaction(async (tx) => {
    const day = await ensureDayRow(tx, ctx, profile, date);
    if (day.locked_at) throw dayLocked();

    const merged = mergeDayItems(await readItems(tx, day.id), parsed.data);
    const sctx = await scoreContext(tx, profile, date);
    const score = computeScore(merged, sctx);
    const prayerHistory = await prayerXpHistory(tx, date);
    const questResult = hooks.quests
      ? await hooks.quests(tx, ctx, date, merged)
      : { entries: [], completedKeys: [] };
    const xp = computeDayXp(merged, sctx, {
      date,
      prayerHistory,
      outsideCapBonuses: questResult.entries,
    });
    const now = ctx.now().toISOString();

    await tx.run('DELETE FROM day_items WHERE day_id = ?', [day.id]);
    for (const row of flattenDayItems(merged)) {
      await tx.run(
        `INSERT INTO day_items (id, day_id, act_key, outcome, points, source, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'MANUAL', ?, ?)`,
        [
          newId(),
          day.id,
          row.actKey,
          JSON.stringify(row.outcome),
          row.points,
          now,
          now,
        ],
      );
    }

    await tx.run('DELETE FROM xp_ledger WHERE date = ? AND finalized = 0', [
      date,
    ]);
    for (const entry of xp.entries) {
      await tx.run(
        `INSERT INTO xp_ledger (id, date, day_id, track, source_key, amount, finalized, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
        // Ledger amounts are integers; half-point XP rounds down (server parity).
        [
          newId(),
          date,
          day.id,
          entry.track,
          entry.sourceKey,
          Math.floor(entry.amount),
          now,
        ],
      );
    }

    const tier = dayTier(merged, sctx);
    const xpEarned = Math.floor(xp.total);
    const perfect = isPerfect(merged, sctx);
    await tx.run(
      `UPDATE days SET total = ?, percent = ?, is_perfect = ?, tier = ?, xp_earned = ?,
         excuse_kind = ?, scoring_version = ?, time_zone = ?, updated_at = ?
       WHERE id = ?`,
      [
        score.total,
        score.percent,
        perfect ? 1 : 0,
        tier,
        xpEarned,
        sctx.excuseKind ?? null,
        SCORING_VERSION,
        profile.timeZone,
        now,
        day.id,
      ],
    );

    await refreshJourneyProgress(tx, ctx.now());
    const progress = await readJourneyRow(tx);
    const totalXp = progress?.total_xp ?? xpEarned;
    const previousLevel = levelFor(Math.max(0, totalXp - xpEarned));
    const newLevel = levelFor(totalXp);

    const result: DayPatchResult = {
      date,
      total: score.total,
      percent: score.percent,
      isPerfect: perfect,
      tier,
      xpEarned,
      lockedAt: null,
      items: merged,
      breakdown: score.parts,
      xpDelta: xpEarned,
      questsCompleted: questResult.completedKeys,
    };
    if (newLevel > previousLevel)
      result.levelUp = { from: previousLevel, to: newLevel };
    if (sctx.exemptionActive === true) result.ownerExemption = 'إعفاء شرعي';
    return result;
  });

  let badges: { celebrate: EarnedBadge[]; xpAwarded: number } = {
    celebrate: [],
    xpAwarded: 0,
  };
  if (hooks.badges) {
    try {
      badges = await hooks.badges(ctx);
    } catch {
      // Badges are a reward layer: a failure never fails the save.
    }
  }
  if (badges.xpAwarded > 0) {
    const total = (await readJourneyRow(ctx.db))?.total_xp ?? 0;
    const before = levelFor(
      Math.max(0, total - saved.xpDelta - badges.xpAwarded),
    );
    const after = levelFor(total);
    if (after > before) saved.levelUp = { from: before, to: after };
    else delete saved.levelUp;
  }
  return {
    ...saved,
    badgesEarned: badges.celebrate,
    badgeXp: badges.xpAwarded,
  };
}
