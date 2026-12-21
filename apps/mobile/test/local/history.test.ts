import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '@good-heart/core';
import { LocalError } from '../../lib/local/context';
import { patchDayItems } from '../../lib/local/days';
import { getHistory } from '../../lib/local/history';
import { getJourney } from '../../lib/local/journey';
import { getQuranMilestones } from '../../lib/local/quran';
import { makeCtx } from '../helpers/ctx';

const TODAY = '2026-12-04';

test('history, Quran milestones and points read the local record', async () => {
  const ctx = await makeCtx();
  await patchDayItems(ctx, TODAY, {
    fard: { fajr: 'jamaah', dhuhr: 'jamaah', asr: 'missed' },
    quran: { pages: 25 },
  });
  const week = await getHistory(ctx, 'weekly');
  assert.equal(week.totals.jamaahPrayers, 2);
  assert.equal(week.totals.quranPages, 25);
  assert.equal(week.buckets.length, 7);
  assert.equal(week.weeks.length, 8);

  const milestones = await getQuranMilestones(ctx);
  assert.equal(milestones.lifetimePages, 25);
  assert.equal(
    milestones.milestones.find((m) => m.key === 'juz1')?.achievedOn,
    TODAY,
  );
  assert.equal(
    milestones.milestones.find((m) => m.key === 'khatm1')?.achievedOn,
    null,
  );

  assert.equal((await getJourney(ctx)).lifetimePoints, 30 + 30 - 15 + 20);
});

test('every granularity answers over a 400-day record', async () => {
  const ctx = await makeCtx('2025-11-01T10:00:00Z');
  for (let i = 0; i < 400; i += 3) {
    const date = addDays('2025-11-01', i);
    ctx.setNow(`${date}T10:00:00Z`);
    await patchDayItems(ctx, date, { fard: { fajr: 'jamaah' } });
  }
  ctx.setNow(`${addDays('2025-11-01', 399)}T10:00:00Z`);
  const daily = await getHistory(ctx, 'daily');
  assert.equal(daily.buckets.length, 1);
  const weekly = await getHistory(ctx, 'weekly');
  assert.equal(weekly.buckets.length, 7);
  const monthly = await getHistory(ctx, 'monthly');
  assert.ok(monthly.buckets.length >= 4 && monthly.buckets.length <= 5);
  const yearly = await getHistory(ctx, 'yearly');
  assert.equal(yearly.from, '2026-01-01');
  assert.equal(yearly.buckets.length, 12);
  assert.ok(yearly.totals.activeDays > 100);
});

test('an anchor in the future clamps to today; a bad granularity is rejected', async () => {
  const ctx = await makeCtx();
  const h = await getHistory(ctx, 'daily', '2999-01-01');
  assert.equal(h.from, TODAY);
  await assert.rejects(getHistory(ctx, 'hourly' as never), (err: unknown) => {
    assert.ok(err instanceof LocalError);
    assert.equal(err.code, 'invalid_granularity');
    return true;
  });
});
