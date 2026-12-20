import {
  DAILY_CEILING,
  FARD_KEYS,
  addDays,
  daysBetweenInclusive,
  egyptianWeekStart,
} from '@good-heart/core';
import type { HistoryBucket, HistoryData, HistoryGranularity } from '../types';
import { LocalError, type LocalContext } from './context';
import type { SqlDb } from './db/types';
import { todayKey } from './days';
import { readProfile } from './profile';

const GRANULARITIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;

type DayStat = {
  date: string;
  total: number;
  percent: number;
  isPerfect: boolean;
  active: boolean;
  jamaah: number;
  pages: number;
};

const TREND_WEEKS = 8;

function lastDayOfMonth(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month, 0));
  return d.toISOString().slice(0, 10);
}

function clampPercent(points: number, days: number): number {
  if (days <= 0) return 0;
  return Math.max(
    0,
    Math.min(100, Math.round((points / (DAILY_CEILING * days)) * 100)),
  );
}

/**
 * History rollups, from stored day totals (server parity). Weeks start on
 * Saturday, like every other week in the product.
 */
export async function getHistory(
  ctx: LocalContext,
  granularity: HistoryGranularity,
  anchorParam?: string,
): Promise<HistoryData> {
  if (!(GRANULARITIES as readonly string[]).includes(granularity)) {
    throw new LocalError(400, 'invalid_granularity');
  }
  const g = granularity;
  const today = todayKey(ctx, await readProfile(ctx));
  let anchor = today;
  if (anchorParam !== undefined) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(anchorParam) ||
      Number.isNaN(Date.parse(anchorParam))
    ) {
      throw new LocalError(400, 'invalid_date');
    }
    anchor = anchorParam > today ? today : anchorParam;
  }

  const [year, month] = anchor.split('-').map(Number) as [number, number];
  const weekStart = egyptianWeekStart(anchor);
  const range: { from: string; to: string } =
    g === 'daily'
      ? { from: anchor, to: anchor }
      : g === 'weekly'
        ? { from: weekStart, to: addDays(weekStart, 6) }
        : g === 'monthly'
          ? {
              from: `${anchor.slice(0, 7)}-01`,
              to: lastDayOfMonth(year, month),
            }
          : { from: `${year}-01-01`, to: `${year}-12-31` };

  const trendFrom = addDays(weekStart, -7 * (TREND_WEEKS - 1));
  const queryFrom = trendFrom < range.from ? trendFrom : range.from;
  const queryTo = range.to < today ? range.to : today;

  const first = await ctx.db.get<{ date: string | null }>(
    'SELECT min(date) AS date FROM days',
  );
  const firstDate = first?.date ?? null;

  const stats = await dayStats(ctx.db, queryFrom, queryTo);
  const byDate = new Map(stats.map((s) => [s.date, s]));

  /** Days in [from, to] that have passed and come after the first record. */
  const elapsed = (from: string, to: string): number => {
    if (!firstDate) return 0;
    const start = from > firstDate ? from : firstDate;
    const end = to < today ? to : today;
    return end < start ? 0 : daysBetweenInclusive(start, end);
  };
  const inRange = (from: string, to: string) =>
    stats.filter((s) => s.date >= from && s.date <= to);
  const sum = (list: DayStat[], pick: (s: DayStat) => number) =>
    list.reduce((acc, s) => acc + pick(s), 0);

  const rangeDays = inRange(range.from, range.to);
  const slots = 5 * elapsed(range.from, range.to);
  const jamaahPrayers = sum(rangeDays, (s) => s.jamaah);
  const totals = {
    points: sum(rangeDays, (s) => s.total),
    perfectDays: rangeDays.filter((s) => s.isPerfect).length,
    activeDays: rangeDays.filter((s) => s.active).length,
    jamaahPrayers,
    prayerSlots: slots,
    jamaahRate: slots > 0 ? Math.round((jamaahPrayers / slots) * 100) : 0,
    quranPages: sum(rangeDays, (s) => s.pages),
  };

  const bucket = (key: string, from: string, to: string): HistoryBucket => {
    const list = inRange(from, to);
    const future = from > today;
    return {
      key,
      from,
      to,
      points: future ? null : sum(list, (s) => s.total),
      percent: clampPercent(
        sum(list, (s) => s.total),
        elapsed(from, to),
      ),
      perfectDays: list.filter((s) => s.isPerfect).length,
    };
  };

  const buckets: HistoryBucket[] = [];
  if (g === 'daily') {
    buckets.push(bucket(anchor, anchor, anchor));
  } else if (g === 'weekly') {
    for (let i = 0; i < 7; i += 1) {
      const date = addDays(range.from, i);
      const day = byDate.get(date);
      buckets.push({
        key: date,
        from: date,
        to: date,
        points: date > today ? null : (day?.total ?? 0),
        percent: day?.percent ?? 0,
        perfectDays: day?.isPerfect ? 1 : 0,
      });
    }
  } else if (g === 'monthly') {
    for (
      let start = range.from, n = 1;
      start <= range.to;
      start = addDays(start, 7), n += 1
    ) {
      const end = addDays(start, 6) < range.to ? addDays(start, 6) : range.to;
      buckets.push(bucket(String(n), start, end));
    }
  } else {
    const firstMonth =
      firstDate && firstDate.startsWith(String(year))
        ? Number(firstDate.slice(5, 7))
        : 1;
    for (let m = firstMonth; m <= month; m += 1) {
      const mm = String(m).padStart(2, '0');
      buckets.push(
        bucket(`${year}-${mm}`, `${year}-${mm}-01`, lastDayOfMonth(year, m)),
      );
    }
  }

  const weeks: Array<{
    from: string;
    to: string;
    jamaahRate: number;
    quranPages: number;
  }> = [];
  for (let i = 0; i < TREND_WEEKS; i += 1) {
    const from = addDays(trendFrom, i * 7);
    const to = addDays(from, 6);
    const list = inRange(from, to);
    const weekSlots = 5 * elapsed(from, to);
    weeks.push({
      from,
      to,
      jamaahRate:
        weekSlots > 0
          ? Math.round((sum(list, (s) => s.jamaah) / weekSlots) * 100)
          : 0,
      quranPages: sum(list, (s) => s.pages),
    });
  }

  return {
    granularity: g,
    today,
    from: range.from,
    to: range.to,
    totals,
    buckets,
    weeks,
  };
}

async function dayStats(
  db: SqlDb,
  from: string,
  to: string,
): Promise<DayStat[]> {
  if (to < from) return [];
  const rows = await db.all<{
    id: string;
    date: string;
    total: number;
    percent: number;
    is_perfect: number;
    tier: string;
  }>(
    'SELECT id, date, total, percent, is_perfect, tier FROM days WHERE date >= ? AND date <= ? ORDER BY date ASC',
    [from, to],
  );
  if (rows.length === 0) return [];
  const items = await db.all<{
    day_id: string;
    act_key: string;
    outcome: string;
  }>(
    `SELECT i.day_id, i.act_key, i.outcome FROM day_items i JOIN days d ON d.id = i.day_id
      WHERE d.date >= ? AND d.date <= ? AND (i.act_key LIKE 'fard.%' OR i.act_key = 'quran')`,
    [from, to],
  );
  const jamaah = new Map<string, number>();
  const pages = new Map<string, number>();
  const fardKeys = new Set<string>(FARD_KEYS.map((k) => `fard.${k}`));
  for (const item of items) {
    const outcome = JSON.parse(item.outcome) as {
      status?: string;
      pages?: number;
    };
    if (fardKeys.has(item.act_key) && outcome.status === 'jamaah') {
      jamaah.set(item.day_id, (jamaah.get(item.day_id) ?? 0) + 1);
    } else if (item.act_key === 'quran') {
      pages.set(item.day_id, Math.max(0, Number(outcome.pages ?? 0)));
    }
  }
  return rows.map((r) => ({
    date: r.date,
    total: r.total,
    percent: r.percent,
    isPerfect: r.is_perfect === 1,
    active: r.tier !== 'none',
    jamaah: jamaah.get(r.id) ?? 0,
    pages: pages.get(r.id) ?? 0,
  }));
}
