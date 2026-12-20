import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patchDayItems } from '../../lib/local/days';
import { getJourney } from '../../lib/local/journey';
import { makeCtx } from '../helpers/ctx';

test('journey sums every day score into lifetimePoints', async () => {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  const a = await patchDayItems(ctx, '2026-12-01', {
    fard: { fajr: 'jamaah' },
  });
  ctx.setNow('2026-12-02T10:00:00Z');
  const b = await patchDayItems(ctx, '2026-12-02', { fard: { fajr: 'alone' } });
  const j = await getJourney(ctx);
  assert.equal(j?.lifetimePoints, a.total + b.total);
  assert.equal(j?.lifetimeActiveDays, 2);
  assert.equal(j?.lastActiveDate, '2026-12-02');
  assert.equal(j?.tracks.prayer.xp, j?.totalXp);
});
