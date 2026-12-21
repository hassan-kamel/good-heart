import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isEmptyInstall } from '../../lib/local/backup';
import { patchDayItems } from '../../lib/local/days';
import { makeCtx } from '../helpers/ctx';

test('isEmptyInstall is true on a fresh database and false after one save', async () => {
  const ctx = await makeCtx('2026-12-21T10:00:00Z');
  assert.equal(await isEmptyInstall(ctx), true);
  await patchDayItems(ctx, '2026-12-21', { fard: { fajr: 'alone' } });
  assert.equal(await isEmptyInstall(ctx), false);
});
