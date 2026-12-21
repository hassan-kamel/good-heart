import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LocalError } from '../../lib/local/context';
import {
  getDay,
  getToday,
  patchDayItems,
  sealPriorDays,
} from '../../lib/local/days';
import { getJourney } from '../../lib/local/journey';
import { getProfile, syncTimeZone } from '../../lib/local/profile';
import { makeCtx } from '../helpers/ctx';

async function rejectsWith(p: Promise<unknown>, status: number, code: string) {
  await assert.rejects(p, (err: unknown) => {
    assert.ok(err instanceof LocalError, String(err));
    assert.equal(err.status, status);
    assert.equal(err.code, code);
    return true;
  });
}

test('empty database: today has five unlogged fard and zero score', async () => {
  const ctx = await makeCtx();
  const today = await getToday(ctx);
  assert.equal(today.date, '2026-12-04');
  assert.equal(today.total, 0);
  assert.equal(today.lockedAt, null);
  assert.deepEqual(today.items, {});
  assert.equal(today.breakdown?.fard, 0);
  const journey = await getJourney(ctx);
  assert.equal(journey?.totalXp, 0);
  assert.equal(journey?.level, 1);
});

test('profile is created on first read with the device time zone', async () => {
  const ctx = await makeCtx('2026-12-04T10:00:00Z', 'Asia/Riyadh');
  const me = await getProfile(ctx);
  assert.equal(me.id, 'local');
  assert.equal(me.timeZone, 'Asia/Riyadh');
  assert.equal(me.isPublic, false);
  assert.equal(me.email, '');
});

test('missed fard scores -15 with 0 XP', async () => {
  const ctx = await makeCtx();
  const res = await patchDayItems(ctx, '2026-12-04', {
    fard: { asr: 'missed' },
  });
  assert.equal(res.total, -15);
  assert.equal(res.percent, 0);
  assert.equal(res.xpDelta, 0);
  assert.equal(res.breakdown?.fard, -15);
  assert.equal(res.breakdown?.fardPenalty, -15);
  assert.equal((await getJourney(ctx))?.totalXp, 0);
});

test('quran pages add up in the journey', async () => {
  const ctx = await makeCtx();
  await patchDayItems(ctx, '2026-12-04', { quran: { pages: 7 } });
  assert.equal((await getJourney(ctx))?.lifetimeQuranPages, 7);
});

test('a prayed fard earns XP and raises the journey total', async () => {
  const ctx = await makeCtx();
  const res = await patchDayItems(ctx, '2026-12-04', {
    fard: { fajr: 'jamaah' },
  });
  assert.ok(res.xpDelta > 0);
  assert.equal((await getJourney(ctx))?.totalXp, res.xpDelta);
});

test('patch to a past day throws day_locked (423)', async () => {
  const ctx = await makeCtx();
  await rejectsWith(
    patchDayItems(ctx, '2020-01-01', { fard: { fajr: 'alone' } }),
    423,
    'day_locked',
  );
});

test('patch to a future day throws future_day (400)', async () => {
  const ctx = await makeCtx();
  await rejectsWith(
    patchDayItems(ctx, '2999-06-01', { fard: { fajr: 'alone' } }),
    400,
    'future_day',
  );
});

test('bad item values throw invalid_items (400)', async () => {
  const ctx = await makeCtx();
  await rejectsWith(
    patchDayItems(ctx, '2026-12-04', {
      fard: { fajr: 'zzz' },
    } as never),
    400,
    'invalid_items',
  );
});

test('bad dates throw invalid_date (400)', async () => {
  const ctx = await makeCtx();
  await rejectsWith(getDay(ctx, '2026-13-40'), 400, 'invalid_date');
});

test('a never-opened past day reads as sealed and empty', async () => {
  const ctx = await makeCtx();
  const past = await getDay(ctx, '2020-01-01');
  assert.equal(typeof past.lockedAt, 'string');
  assert.equal(past.total, 0);
});

test('getDay on a future date throws day_not_found (404)', async () => {
  const ctx = await makeCtx();
  await rejectsWith(getDay(ctx, '2026-12-05'), 404, 'day_not_found');
});

test('opening after 10 days seals each prior day once', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  await patchDayItems(ctx, '2026-12-01', { fard: { fajr: 'jamaah' } });
  ctx.setNow('2026-12-02T10:00:00Z');
  await patchDayItems(ctx, '2026-12-02', { fard: { fajr: 'jamaah' } });
  ctx.setNow('2026-12-12T10:00:00Z');
  // The save on the 2nd already sealed the 1st; ten days later only the 2nd is open.
  assert.equal(await sealPriorDays(ctx), 1);
  assert.equal(await sealPriorDays(ctx), 0);
  const first = await getDay(ctx, '2026-12-01');
  assert.equal(typeof first.lockedAt, 'string');
  const open = await ctx.db.get<{ n: number }>(
    'SELECT count(*) AS n FROM xp_ledger WHERE finalized = 0',
  );
  assert.equal(open?.n, 0);
});

test('a failing quest hook leaves day, items and ledger unchanged', async () => {
  const ctx = await makeCtx();
  await patchDayItems(ctx, '2026-12-04', { fard: { fajr: 'jamaah' } });
  const before = await ctx.db.all('SELECT * FROM xp_ledger ORDER BY id');
  await assert.rejects(
    patchDayItems(
      ctx,
      '2026-12-04',
      { fard: { dhuhr: 'jamaah' } },
      {
        quests: async () => {
          throw new Error('quest boom');
        },
      },
    ),
    /quest boom/,
  );
  const day = await getToday(ctx);
  assert.equal(day.items.fard?.dhuhr, undefined);
  assert.deepEqual(
    await ctx.db.all('SELECT * FROM xp_ledger ORDER BY id'),
    before,
  );
});

test('a failing badge hook never fails the save', async () => {
  const ctx = await makeCtx();
  const res = await patchDayItems(
    ctx,
    '2026-12-04',
    { fard: { fajr: 'jamaah' } },
    {
      badges: async () => {
        throw new Error('badge boom');
      },
    },
  );
  assert.deepEqual(res.badgesEarned, []);
  assert.equal(res.badgeXp, 0);
});

test('time zone change keeps the date of earlier days', async () => {
  const ctx = await makeCtx('2026-12-04T21:30:00Z', 'Africa/Cairo');
  // 23:30 in Cairo: still the 4th.
  await patchDayItems(ctx, '2026-12-04', { fard: { isha: 'jamaah' } });
  ctx.setTimeZone('Asia/Tokyo');
  await syncTimeZone(ctx);
  // Tokyo is already on the 5th; the 4th is now sealed and keeps its items.
  const today = await getToday(ctx);
  assert.equal(today.date, '2026-12-05');
  const prev = await getDay(ctx, '2026-12-04');
  assert.equal(prev.items.fard?.isha, 'jamaah');
  assert.equal(typeof prev.lockedAt, 'string');
});

test('a late-prayer day earns the same xp as before', async () => {
  const { makeCtx: make } = await import('../helpers/ctx');
  const { patchDayItems: save } = await import('../../lib/local/days');
  const ctx = await make('2026-12-01T10:00:00Z');
  const r = await save(ctx, '2026-12-01', {
    fard: {
      fajr: 'qada',
      dhuhr: 'qada',
      asr: 'qada',
      maghrib: 'qada',
      isha: 'qada',
    },
  });
  const row = await ctx.db.get<{ tier: string; xp_earned: number }>(
    'SELECT tier, xp_earned FROM days',
  );
  assert.equal(row?.tier, 'present');
  assert.equal(row?.xp_earned, 20);
  assert.equal(r.xpDelta, 20);
});
