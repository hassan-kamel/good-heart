import {
  BONUS_XP,
  DAILY_OFFER_COUNT,
  MAX_DAILY_PICKS,
  MAX_WEEKLY_PICKS,
  QUEST_TEMPLATES,
  WEEKLY_OFFER_COUNT,
  capQuestAwards,
  egyptianWeekStart,
  evaluate,
  periodStartFor,
  selectQuestOffers,
  templateByKey,
  type LedgerEntry,
  type QuestTemplate,
} from '@good-heart/core';
import type { QuestCard, QuestsData } from '../types';
import { LocalError, type LocalContext } from './context';
import type { SqlDb } from './db/types';
import { todayKey, type QuestHook } from './days';
import { newId } from './ids';
import { readProfile } from './profile';

/** Offer seed owner. One person per phone, so one fixed id. */
const SEED_OWNER = 'local';

type QuestRow = {
  id: string;
  template_key: string;
  period_start: string;
  status: string;
  xp_awarded: number;
  award_date: string | null;
};

function toCard(
  template: QuestTemplate,
  periodStart: string,
  status: QuestCard['status'],
  row?: QuestRow,
): QuestCard {
  return {
    id: row?.id ?? null,
    templateKey: template.key,
    cadence: template.cadence,
    track: template.track,
    titleKey: template.titleKey,
    xp: template.xp,
    status,
    periodStart,
    xpAwarded: row?.xp_awarded ?? 0,
  };
}

function offersFor(cadence: 'daily' | 'weekly', period: string) {
  return selectQuestOffers(QUEST_TEMPLATES, {
    cadence,
    seed: `${SEED_OWNER}:${period}`,
    count: cadence === 'daily' ? DAILY_OFFER_COUNT : WEEKLY_OFFER_COUNT,
  });
}

async function periodRows(db: SqlDb, periods: string[]): Promise<QuestRow[]> {
  return db.all<QuestRow>(
    `SELECT * FROM user_quests WHERE period_start IN (${periods.map(() => '?').join(', ')})`,
    periods,
  );
}

export async function getQuests(ctx: LocalContext): Promise<QuestsData> {
  const today = todayKey(ctx, await readProfile(ctx));
  const weekStart = egyptianWeekStart(today);
  const dailyPeriod = periodStartFor('daily', today);
  const weeklyPeriod = periodStartFor('weekly', today);
  const rows = await periodRows(ctx.db, [dailyPeriod, weeklyPeriod]);
  const byKey = new Map(
    rows.map((r) => [`${r.template_key}:${r.period_start}`, r]),
  );

  const offers: QuestCard[] = [];
  for (const template of [
    ...offersFor('daily', dailyPeriod),
    ...offersFor('weekly', weeklyPeriod),
  ]) {
    const period = template.cadence === 'daily' ? dailyPeriod : weeklyPeriod;
    if (byKey.has(`${template.key}:${period}`)) continue;
    offers.push(toCard(template, period, 'offered'));
  }

  const active: QuestCard[] = [];
  const completed: QuestCard[] = [];
  for (const row of rows) {
    const template = templateByKey(row.template_key);
    if (!template) continue;
    const status = row.status === 'completed' ? 'completed' : 'active';
    const card = toCard(template, row.period_start, status, row);
    (status === 'completed' ? completed : active).push(card);
  }

  const picked = (period: string, cadence: 'daily' | 'weekly') =>
    rows.filter(
      (r) =>
        r.period_start === period &&
        templateByKey(r.template_key)?.cadence === cadence,
    ).length;

  const awarded = await ctx.db.all<{ xp_awarded: number; award_date: string }>(
    'SELECT xp_awarded, award_date FROM user_quests WHERE award_date IS NOT NULL',
  );
  let dailyAwarded = 0;
  let weeklyAwarded = 0;
  for (const row of awarded) {
    if (row.award_date === dailyPeriod) dailyAwarded += row.xp_awarded;
    if (row.award_date >= weekStart && row.award_date <= today) {
      weeklyAwarded += row.xp_awarded;
    }
  }

  return {
    enabled: true,
    asOf: today,
    weekStart,
    offers,
    active,
    completed,
    picksRemaining: {
      daily: Math.max(0, MAX_DAILY_PICKS - picked(dailyPeriod, 'daily')),
      weekly: Math.max(0, MAX_WEEKLY_PICKS - picked(weeklyPeriod, 'weekly')),
    },
    caps: {
      dailyMax: BONUS_XP.dailyQuestMax,
      weeklyMax: BONUS_XP.weeklyQuestMax,
      dailyAwarded,
      weeklyAwarded,
    },
  };
}

export async function pickQuest(
  ctx: LocalContext,
  templateKey: string,
): Promise<QuestCard> {
  if (typeof templateKey !== 'string' || templateKey.length === 0) {
    throw new LocalError(400, 'invalid_template_key');
  }
  const template = templateByKey(templateKey);
  if (!template) throw new LocalError(404, 'quest_template_not_found');

  const today = todayKey(ctx, await readProfile(ctx));
  const period = periodStartFor(template.cadence, today);
  const maxPicks =
    template.cadence === 'daily' ? MAX_DAILY_PICKS : MAX_WEEKLY_PICKS;
  if (
    !offersFor(template.cadence, period).some((o) => o.key === template.key)
  ) {
    throw new LocalError(400, 'quest_not_offered');
  }

  return ctx.db.transaction(async (tx) => {
    const existing = await periodRows(tx, [period]);
    const sameCadence = existing.filter(
      (r) => templateByKey(r.template_key)?.cadence === template.cadence,
    );
    const already = sameCadence.find((r) => r.template_key === template.key);
    if (already) {
      return toCard(
        template,
        already.period_start,
        already.status === 'completed' ? 'completed' : 'active',
        already,
      );
    }
    if (sameCadence.length >= maxPicks)
      throw new LocalError(400, 'quest_pick_limit');

    const now = ctx.now().toISOString();
    const id = newId();
    await tx.run(
      `INSERT INTO user_quests (id, template_key, period_start, status, created_at, updated_at)
       VALUES (?, ?, ?, 'active', ?, ?)`,
      [id, template.key, period, now, now],
    );
    return toCard(template, period, 'active', {
      id,
      template_key: template.key,
      period_start: period,
      status: 'active',
      xp_awarded: 0,
      award_date: null,
    });
  });
}

/**
 * During a day write: completes newly satisfied active quests and returns
 * outside-cap ledger entries for this date (new and earlier ones today).
 */
export const questHook: QuestHook = async (tx, ctx, date, items) => {
  const weekStart = egyptianWeekStart(date);
  const rows = await periodRows(tx, [
    periodStartFor('daily', date),
    periodStartFor('weekly', date),
  ]);
  const awarded = await tx.all<{ xp_awarded: number; award_date: string }>(
    'SELECT xp_awarded, award_date FROM user_quests WHERE award_date IS NOT NULL',
  );
  let dailyAwarded = 0;
  let weeklyAwarded = 0;
  for (const r of awarded) {
    if (r.award_date === date) dailyAwarded += r.xp_awarded;
    if (r.award_date >= weekStart && r.award_date <= date)
      weeklyAwarded += r.xp_awarded;
  }

  const pending: { rowId: string; key: string; xp: number }[] = [];
  for (const row of rows) {
    if (row.status === 'completed') continue;
    const template = templateByKey(row.template_key);
    if (!template || !evaluate(template.criteria, items)) continue;
    pending.push({ rowId: row.id, key: template.key, xp: template.xp });
  }
  const capped = capQuestAwards(
    pending.map((p) => ({ key: p.key, xp: p.xp })),
    { daily: dailyAwarded, weekly: weeklyAwarded },
  );
  const xpByKey = new Map(capped.map((c) => [c.key, c.xp]));
  const now = ctx.now().toISOString();
  const completedKeys: string[] = [];
  for (const item of pending) {
    await tx.run(
      `UPDATE user_quests SET status = 'completed', xp_awarded = ?, award_date = ?,
         completed_at = ?, updated_at = ? WHERE id = ?`,
      [xpByKey.get(item.key) ?? 0, date, now, now, item.rowId],
    );
    completedKeys.push(item.key);
  }

  const after = await tx.all<{ template_key: string; xp_awarded: number }>(
    'SELECT template_key, xp_awarded FROM user_quests WHERE award_date = ? AND xp_awarded > 0',
    [date],
  );
  const entries: LedgerEntry[] = after.map((r) => ({
    track: 'quest',
    sourceKey: `quest:${r.template_key}`,
    amount: r.xp_awarded,
  }));
  return { entries, completedKeys };
};
