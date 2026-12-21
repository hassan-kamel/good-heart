import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publicConsistencyPercent, type DayItems } from '@good-heart/core';
import { getToday, patchDayItems } from '../../lib/local/days';
import { getStreaks } from '../../lib/local/streaks';
import { makeCtx, type TestCtx } from '../helpers/ctx';

const allFive: DayItems = {
  fard: {
    fajr: 'jamaah',
    dhuhr: 'jamaah',
    asr: 'jamaah',
    maghrib: 'jamaah',
    isha: 'jamaah',
  },
};

async function logOn(ctx: TestCtx, date: string, items: DayItems) {
  ctx.setNow(`${date}T10:00:00Z`);
  await patchDayItems(ctx, date, items);
}

test('five-prayer streak counts consecutive done days', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  await logOn(ctx, '2026-12-01', allFive);
  await logOn(ctx, '2026-12-02', allFive);
  await logOn(ctx, '2026-12-03', allFive);
  const s = await getStreaks(ctx);
  assert.equal(s.fivePrayers.current, 3);
  assert.equal(s.fivePrayers.total, 3);
  assert.equal(s.fivePrayers.lastBrokenOn, null);
});

test('a missed prayer breaks the streak and records the ended run', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  await logOn(ctx, '2026-12-01', allFive);
  await logOn(ctx, '2026-12-02', allFive);
  await logOn(ctx, '2026-12-03', { fard: { ...allFive.fard, asr: 'missed' } });
  await logOn(ctx, '2026-12-04', allFive);
  const s = await getStreaks(ctx);
  assert.equal(s.fivePrayers.current, 1);
  assert.equal(s.fivePrayers.longest, 2);
  assert.equal(s.fivePrayers.lastBrokenOn, '2026-12-03');
  assert.equal(s.fivePrayers.endedRun, 2);
});

test('exempt days do not break the five-prayer streak', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  await ctx.db.run(
    "INSERT INTO prayer_exemptions (id, kind, start_date, end_date, created_at) VALUES ('x', 'haid', '2026-12-02', '2026-12-02', '2026-12-01T00:00:00Z')",
  );
  await logOn(ctx, '2026-12-01', allFive);
  await logOn(ctx, '2026-12-02', {});
  await logOn(ctx, '2026-12-03', allFive);
  const s = await getStreaks(ctx);
  assert.equal(s.fivePrayers.lastBrokenOn, null);
  assert.equal(s.fivePrayers.current, 2);
  assert.equal(
    s.fivePrayers.recent?.find((d) => d.date === '2026-12-02')?.state,
    'rest',
  );
});

test('recent lists 7 days oldest first with today last', async () => {
  const ctx = await makeCtx('2026-12-10T10:00:00Z');
  await logOn(ctx, '2026-12-08', allFive);
  await logOn(ctx, '2026-12-10', {});
  const recent = (await getStreaks(ctx)).fivePrayers.recent ?? [];
  assert.equal(recent.length, 7);
  assert.equal(recent[0]?.date, '2026-12-04');
  assert.equal(recent[6]?.date, '2026-12-10');
  assert.equal(recent[6]?.state, 'today');
  assert.equal(recent[4]?.state, 'done');
  assert.equal(recent[5]?.state, 'missed');
  assert.equal(recent[0]?.state, 'none');
});

test('empty database: streaks are zero and consistency matches the server (stored, not computed)', async () => {
  const ctx = await makeCtx();
  const s = await getStreaks(ctx);
  assert.equal(s.today, '2026-12-04');
  assert.equal(s.fivePrayers.current, 0);
  assert.equal(s.consistency.overall, publicConsistencyPercent(0));
  assert.equal(s.lifetimeActiveDays, 0);
});

test('days the app was never opened break the streak', async () => {
  const { makeCtx: make } = await import('../helpers/ctx');
  const { patchDayItems: save } = await import('../../lib/local/days');
  const { getStreaks: streaksOf } = await import('../../lib/local/streaks');
  const { getGarden } = await import('../../lib/local/garden');
  const all = {
    fard: {
      fajr: 'jamaah',
      dhuhr: 'jamaah',
      asr: 'jamaah',
      maghrib: 'jamaah',
      isha: 'jamaah',
    },
  } as const;
  const ctx = await make('2026-12-01T10:00:00Z');
  for (const d of ['2026-12-01', '2026-12-02', '2026-12-03']) {
    ctx.setNow(`${d}T10:00:00Z`);
    await save(ctx, d, all);
  }
  ctx.setNow('2026-12-20T10:00:00Z');
  await save(ctx, '2026-12-20', all);
  const s = await streaksOf(ctx);
  assert.equal(s.fivePrayers.current, 1);
  assert.equal(s.fivePrayers.longest, 3);
  assert.equal((await getGarden(ctx)).fivePrayersAlive, true);
  const sealed = await ctx.db.get<{ n: number }>(
    "SELECT count(*) AS n FROM days WHERE date > '2026-12-03' AND date < '2026-12-20' AND locked_at IS NOT NULL",
  );
  assert.equal(sealed?.n, 16);
});

const allLate: DayItems = {
  fard: {
    fajr: 'qada',
    dhuhr: 'qada',
    asr: 'qada',
    maghrib: 'qada',
    isha: 'qada',
  },
};

test('late prayers count toward the five-prayers streak', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  await logOn(ctx, '2026-12-01', allLate);
  await logOn(ctx, '2026-12-02', allLate);
  await logOn(ctx, '2026-12-03', allLate);
  const s = await getStreaks(ctx);
  assert.equal(s.fivePrayers.current, 3);
  assert.equal(s.perfectDay.current, 0);
});

test('an open day with a late prayer is not a break', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  await logOn(ctx, '2026-12-01', allFive);
  await logOn(ctx, '2026-12-02', allFive);
  await logOn(ctx, '2026-12-03', { fard: { fajr: 'qada' } });
  const s = await getStreaks(ctx);
  assert.equal(s.fivePrayers.current, 2);
});

test('a missed prayer still breaks the five-prayers streak', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  await logOn(ctx, '2026-12-01', allLate);
  await logOn(ctx, '2026-12-02', { fard: { ...allLate.fard, asr: 'missed' } });
  await logOn(ctx, '2026-12-03', allLate);
  const s = await getStreaks(ctx);
  assert.equal(s.fivePrayers.current, 1);
});

test("today's status: open, done, broken by a missed prayer, rest when exempt", async () => {
  const ctx = await makeCtx('2026-12-10T10:00:00Z');
  assert.equal((await getStreaks(ctx)).fivePrayers.todayStatus, 'open');
  await patchDayItems(ctx, '2026-12-10', { fard: { fajr: 'qada' } });
  assert.equal((await getStreaks(ctx)).fivePrayers.todayStatus, 'open');
  await patchDayItems(ctx, '2026-12-10', { fard: { dhuhr: 'missed' } });
  assert.equal((await getStreaks(ctx)).fivePrayers.todayStatus, 'broken');
  await patchDayItems(ctx, '2026-12-10', allFive);
  assert.equal((await getStreaks(ctx)).fivePrayers.todayStatus, 'done');

  const rest = await makeCtx('2026-12-10T10:00:00Z');
  await rest.db.run(
    "INSERT INTO prayer_exemptions (id, kind, start_date, end_date, created_at) VALUES ('e', 'haid', '2026-12-09', '2026-12-12', 'x')",
  );
  await getToday(rest);
  assert.equal((await getStreaks(rest)).fivePrayers.todayStatus, 'rest');
});
