import { MUSHAF_PAGES } from '@good-heart/core';
import type { QuranMilestones } from '../types';
import type { LocalContext } from './context';

/** About 20 pages per juz of the Madani mushaf. */
const JUZ_PAGES = 20;

const QURAN_MILESTONES = [
  { key: 'juz1', target: JUZ_PAGES },
  { key: 'khatm1', target: MUSHAF_PAGES },
  { key: 'khatm2', target: MUSHAF_PAGES * 2 },
] as const;

/** The running page total, and the date each milestone was first reached. */
export async function getQuranMilestones(
  ctx: LocalContext,
): Promise<QuranMilestones> {
  const rows = await ctx.db.all<{ date: string; outcome: string }>(
    `SELECT d.date, i.outcome FROM day_items i JOIN days d ON d.id = i.day_id
      WHERE i.act_key = 'quran' ORDER BY d.date ASC`,
  );
  let running = 0;
  const reached = new Map<string, string>();
  for (const row of rows) {
    running += Math.max(
      0,
      Number((JSON.parse(row.outcome) as { pages?: number }).pages ?? 0),
    );
    for (const m of QURAN_MILESTONES) {
      if (running >= m.target && !reached.has(m.key))
        reached.set(m.key, row.date);
    }
  }
  return {
    lifetimePages: running,
    milestones: QURAN_MILESTONES.map((m) => ({
      key: m.key,
      target: m.target,
      achievedOn: reached.get(m.key) ?? null,
    })),
  };
}
