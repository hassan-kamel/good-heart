import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patchDayItems } from '../../lib/local/days';
import { getGarden } from '../../lib/local/garden';
import { makeCtx } from '../helpers/ctx';

test('a new garden is a seed with the first stage unlocked', async () => {
  const ctx = await makeCtx();
  const garden = await getGarden(ctx);
  assert.equal(garden.enabled, true);
  assert.equal(garden.asOf, '2026-12-04');
  assert.equal(garden.stageId, 'seed');
  assert.equal(garden.stageNameAr, 'بذرة');
  assert.equal(garden.stages.length, 9);
  assert.equal(garden.stages[0]?.unlocked, true);
  assert.equal(garden.stages[8]?.unlocked, false);
  assert.doesNotMatch(JSON.stringify(garden), /exemption|haid|nifas|إعفاء/i);
});

test('the garden averages the last 7 day percents and tracks the five-prayer streak', async () => {
  const ctx = await makeCtx();
  const res = await patchDayItems(ctx, '2026-12-04', {
    fard: {
      fajr: 'jamaah',
      dhuhr: 'jamaah',
      asr: 'jamaah',
      maghrib: 'jamaah',
      isha: 'jamaah',
    },
  });
  const garden = await getGarden(ctx);
  assert.equal(garden.avgDisplayPercent7d, res.percent);
  assert.equal(garden.fivePrayersAlive, true);
  assert.equal(garden.lifetimeActiveDays, 1);
});

test('an exempt today makes the garden rest', async () => {
  const ctx = await makeCtx();
  await ctx.db.run(
    "INSERT INTO prayer_exemptions (id, kind, start_date, end_date, created_at) VALUES ('x', 'haid', '2026-12-04', '2026-12-04', '2026-12-01T00:00:00Z')",
  );
  const garden = await getGarden(ctx);
  assert.equal(garden.mood, 'resting');
});

test('late prayers keep the five-prayers plant alive', async () => {
  const ctx = await makeCtx('2026-12-04T10:00:00Z');
  await patchDayItems(ctx, '2026-12-04', {
    fard: {
      fajr: 'qada',
      dhuhr: 'qada',
      asr: 'qada',
      maghrib: 'qada',
      isha: 'qada',
    },
  });
  assert.equal((await getGarden(ctx)).fivePrayersAlive, true);
});
