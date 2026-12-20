import {
  BADGES,
  badgeByKey,
  badgeXp,
  evaluateBadges,
  unflattenDayItems,
  type BadgeDay,
  type BadgeProgress,
} from '@good-heart/core';
import type { BadgesData, EarnedBadge } from '../types';
import type { LocalContext } from './context';
import type { BadgeHook } from './days';
import { todayKey } from './days';
import { exemptDateSet } from './exemptions';
import { newId } from './ids';
import { readJourneyRow, refreshJourneyProgress } from './journey';
import { readProfile } from './profile';
import { getStreaks } from './streaks';

/** Ledger key for a badge award; the ledger's unique index stops repeats. */
export function badgeLedgerKey(key: string): string {
  return `badge:${key}`;
}

async function history(ctx: LocalContext): Promise<BadgeDay[]> {
  const exempt = await exemptDateSet(ctx.db);
  const rows = await ctx.db.all<{
    date: string;
    excuse_kind: string | null;
    act_key: string | null;
    outcome: string | null;
    points: number | null;
  }>(
    `SELECT d.date, d.excuse_kind, i.act_key, i.outcome, i.points
       FROM days d LEFT JOIN day_items i ON i.day_id = d.id
      ORDER BY d.date ASC`,
  );
  const byDate = new Map<
    string,
    {
      excused: boolean;
      items: { actKey: string; outcome: unknown; points: number }[];
    }
  >();
  for (const r of rows) {
    const entry = byDate.get(r.date) ?? {
      excused: Boolean(r.excuse_kind),
      items: [],
    };
    if (r.act_key !== null) {
      entry.items.push({
        actKey: r.act_key,
        outcome: r.outcome ? (JSON.parse(r.outcome) as unknown) : {},
        points: r.points ?? 0,
      });
    }
    byDate.set(r.date, entry);
  }
  const logged: BadgeDay[] = [...byDate.entries()].map(([date, e]) => ({
    date,
    items: unflattenDayItems(e.items),
    exemptionActive: exempt.has(date),
    excused: e.excused,
  }));
  // Exempt days are often not logged; add them so salah streaks pass over them.
  const missing: BadgeDay[] = [...exempt]
    .filter((date) => !byDate.has(date))
    .map((date) => ({ date, items: {}, exemptionActive: true }));
  return [...logged, ...missing];
}

/** Progress on every badge, from the full local history. */
export async function badgeProgress(
  ctx: LocalContext,
): Promise<BadgeProgress[]> {
  const today = todayKey(ctx, await readProfile(ctx));
  const [days, streaks, journey, freezes] = await Promise.all([
    history(ctx),
    getStreaks(ctx),
    readJourneyRow(ctx.db),
    ctx.db.get<{ n: number }>(
      'SELECT count(*) AS n FROM streak_freezes WHERE last_used_on IS NOT NULL',
    ),
  ]);
  return evaluateBadges({
    days,
    today,
    stats: {
      perfectDay: {
        longest: streaks.perfectDay.longest,
        current: streaks.perfectDay.current,
      },
      fivePrayers: {
        longest: streaks.fivePrayers.longest,
        current: streaks.fivePrayers.current,
      },
      level: journey?.max_level ?? 1,
      activeDays: journey?.lifetime_active_days ?? 0,
      freezesUsed: freezes?.n ?? 0,
    },
  });
}

/**
 * Stores newly earned badges and awards their XP. The first sync stores past
 * badges quietly, so a long history never opens with a stack of celebrations.
 */
export async function syncBadges(
  ctx: LocalContext,
): Promise<{ celebrate: EarnedBadge[]; xpAwarded: number }> {
  const today = todayKey(ctx, await readProfile(ctx));
  const progress = await badgeProgress(ctx);
  const now = ctx.now().toISOString();

  return ctx.db.transaction(async (tx) => {
    const firstSync = !(await readJourneyRow(tx))?.badges_synced_at;
    const stored = await tx.all<{ badge_key: string }>(
      'SELECT badge_key FROM user_badges',
    );
    const have = new Set(stored.map((r) => r.badge_key));

    const fresh: EarnedBadge[] = progress.flatMap((p) => {
      const def = badgeByKey(p.key);
      if (!p.earned || have.has(p.key) || !def) return [];
      return [
        {
          key: p.key,
          tier: def.tier,
          earnedOn: p.earnedOn ?? today,
          xp: badgeXp(def),
        },
      ];
    });
    const datedToday = new Set(
      progress.filter((p) => p.earnedOn === today).map((p) => p.key),
    );

    for (const b of fresh) {
      await tx.run(
        `INSERT INTO user_badges (id, badge_key, earned_on, xp_awarded, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [newId(), b.key, b.earnedOn, b.xp, now],
      );
      // Finalized so a later save of today never deletes the award.
      await tx.run(
        `INSERT OR IGNORE INTO xp_ledger (id, date, track, source_key, amount, finalized, created_at)
         VALUES (?, ?, 'bonus', ?, ?, 1, ?)`,
        [newId(), today, badgeLedgerKey(b.key), b.xp, now],
      );
    }

    await tx.run(
      `INSERT INTO journey_progress (id, badges_synced_at, updated_at) VALUES (1, ?, ?)
       ON CONFLICT (id) DO UPDATE SET badges_synced_at = excluded.badges_synced_at
       WHERE journey_progress.badges_synced_at IS NULL`,
      [now, now],
    );

    return {
      celebrate: firstSync
        ? fresh.filter((b) => b.earnedOn === today && datedToday.has(b.key))
        : fresh,
      xpAwarded: fresh.reduce((sum, b) => sum + b.xp, 0),
    };
  });
}

/** After a day write: sync, refresh totals, and sync once more for level badges. */
export const badgeHook: BadgeHook = async (ctx) => {
  const result = await syncBadges(ctx);
  if (result.xpAwarded === 0) return result;
  await refreshJourneyProgress(ctx.db, ctx.now());
  const again = await syncBadges(ctx);
  if (again.xpAwarded > 0) await refreshJourneyProgress(ctx.db, ctx.now());
  return {
    celebrate: [...result.celebrate, ...again.celebrate],
    xpAwarded: result.xpAwarded + again.xpAwarded,
  };
};

/** The badge list: catalog order, stored rows win. */
export async function getBadges(ctx: LocalContext): Promise<BadgesData> {
  const [progress, stored] = await Promise.all([
    badgeProgress(ctx),
    ctx.db.all<{
      badge_key: string;
      earned_on: string;
      seen_at: string | null;
    }>('SELECT badge_key, earned_on, seen_at FROM user_badges'),
  ]);
  const byKey = new Map(progress.map((p) => [p.key, p]));
  const rows = new Map(stored.map((r) => [r.badge_key, r]));
  const badges = BADGES.map((def) => {
    const row = rows.get(def.key);
    const earned = Boolean(row);
    return {
      key: def.key,
      group: def.group,
      tier: def.tier,
      ladder: def.ladder ?? null,
      secret: def.secret === true,
      target: def.target,
      progress: earned ? def.target : (byKey.get(def.key)?.progress ?? 0),
      earned,
      earnedOn: row?.earned_on ?? null,
      xp: badgeXp(def),
      isNew: earned && !row?.seen_at,
    };
  });
  return {
    badges,
    earnedCount: badges.filter((b) => b.earned).length,
    total: badges.length,
  };
}

/** Clears the «جديد» tag on these badges. */
export async function markBadgesSeen(
  ctx: LocalContext,
  keys: readonly string[],
): Promise<void> {
  const valid = keys.filter((k) => badgeByKey(k));
  if (valid.length === 0) return;
  await ctx.db.run(
    `UPDATE user_badges SET seen_at = ? WHERE seen_at IS NULL AND badge_key IN (${valid
      .map(() => '?')
      .join(', ')})`,
    [ctx.now().toISOString(), ...valid],
  );
}
