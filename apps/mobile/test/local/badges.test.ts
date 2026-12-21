import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, type DayItems } from '@good-heart/core';
import { getBadges, markBadgesSeen } from '../../lib/local/badges';
import { patchDayItems } from '../../lib/local/days';
import { defaultDayWriteHooks } from '../../lib/local/hooks';
import { makeCtx, type TestCtx } from '../helpers/ctx';

const TODAY = '2026-12-04';

function save(ctx: TestCtx, items: DayItems) {
  return patchDayItems(ctx, TODAY, items, defaultDayWriteHooks);
}

test('a badge earned today celebrates once, awards XP once, and shows as new', async () => {
  const ctx = await makeCtx();
  const first = await save(ctx, { quran: { pages: 1 } });
  assert.deepEqual(
    first.badgesEarned?.map((b) => b.key),
    ['page1'],
  );
  assert.equal(first.badgesEarned?.[0]?.earnedOn, TODAY);
  assert.equal(first.badgeXp, 50);

  const again = await save(ctx, { quran: { pages: 2 } });
  assert.deepEqual(again.badgesEarned, []);
  assert.equal(again.badgeXp, 0);

  const ledger = await ctx.db.all<{ amount: number; finalized: number }>(
    "SELECT amount, finalized FROM xp_ledger WHERE source_key = 'badge:page1'",
  );
  assert.equal(ledger.length, 1);
  assert.equal(ledger[0]?.amount, 50);
  assert.equal(ledger[0]?.finalized, 1);

  const list = await getBadges(ctx);
  assert.ok(list.total >= 30);
  const page1 = list.badges.find((b) => b.key === 'page1');
  assert.equal(page1?.earned, true);
  assert.equal(page1?.isNew, true);
  const juz = list.badges.find((b) => b.key === 'juz1');
  assert.equal(juz?.progress, 2);
  assert.equal(juz?.earned, false);

  await markBadgesSeen(ctx, ['page1', 'not-a-badge']);
  const after = await getBadges(ctx);
  assert.equal(after.badges.find((b) => b.key === 'page1')?.isNew, false);
});

test('history before the first sync is stored quietly, not celebrated', async () => {
  const ctx = await makeCtx();
  const now = '2026-12-01T00:00:00Z';
  for (let back = 8; back >= 2; back -= 1) {
    const date = addDays(TODAY, -back);
    const id = `d-${back}`;
    await ctx.db.run(
      `INSERT INTO days (id, date, tier, time_zone, locked_at, created_at, updated_at)
       VALUES (?, ?, 'present', 'Africa/Cairo', ?, ?, ?)`,
      [id, date, now, now, now],
    );
    await ctx.db.run(
      `INSERT INTO day_items (id, day_id, act_key, outcome, points, source, created_at, updated_at)
       VALUES (?, ?, 'fard.fajr', '{"status":"jamaah"}', 30, 'MANUAL', ?, ?)`,
      [`i-${back}`, id, now, now],
    );
  }
  const res = await save(ctx, { adhkar: { morning: true } });
  assert.ok(
    !res.badgesEarned?.some((b) => b.key === 'fajr7'),
    JSON.stringify(res.badgesEarned),
  );
  const fajr7 = (await getBadges(ctx)).badges.find((b) => b.key === 'fajr7');
  assert.equal(fajr7?.earned, true);
  assert.equal(fajr7?.earnedOn, addDays(TODAY, -2));
  assert.equal(fajr7?.isNew, true);
});

test('badge XP lifts the journey total', async () => {
  const ctx = await makeCtx();
  const res = await save(ctx, { quran: { pages: 1 } });
  const row = await ctx.db.get<{ total_xp: number }>(
    'SELECT total_xp FROM journey_progress WHERE id = 1',
  );
  assert.equal(row?.total_xp, res.xpDelta + (res.badgeXp ?? 0));
});
