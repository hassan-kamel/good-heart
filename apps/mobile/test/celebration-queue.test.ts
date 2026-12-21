import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insertNext } from '../lib/celebration-queue';

test('a new celebration waits behind the one on screen', () => {
  assert.deepEqual(insertNext(['badge', 'level'], 'five'), [
    'badge',
    'five',
    'level',
  ]);
});

test('with nothing on screen it shows at once', () => {
  assert.deepEqual(insertNext([], 'five'), ['five']);
});
