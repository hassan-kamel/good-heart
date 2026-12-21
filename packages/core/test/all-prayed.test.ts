import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dayTier,
  hasMissedFard,
  isAllPrayed,
  type DayItems,
  type FardStatus,
  type ScoreCtx,
} from '../src/index';

const ctx: ScoreCtx = { jamaahExpected: true, quranTierPages: 1 };

function fard(...statuses: (FardStatus | null)[]): DayItems {
  const [fajr, dhuhr, asr, maghrib, isha] = statuses;
  return { fard: { fajr, dhuhr, asr, maghrib, isha } };
}

test('isAllPrayed accepts jamaah, alone and qada', () => {
  assert.equal(
    isAllPrayed(fard('qada', 'qada', 'qada', 'qada', 'qada'), ctx),
    true,
  );
  assert.equal(
    isAllPrayed(fard('jamaah', 'alone', 'qada', 'alone', 'jamaah'), ctx),
    true,
  );
});

test('isAllPrayed rejects a missed or unset prayer', () => {
  assert.equal(
    isAllPrayed(fard('jamaah', 'alone', 'missed', 'alone', 'jamaah'), ctx),
    false,
  );
  assert.equal(
    isAllPrayed(fard('jamaah', 'alone', null, 'alone', 'jamaah'), ctx),
    false,
  );
});

test('isAllPrayed is false while fard is exempt', () => {
  const all = fard('jamaah', 'jamaah', 'jamaah', 'jamaah', 'jamaah');
  assert.equal(isAllPrayed(all, { ...ctx, exemptionActive: true }), false);
});

test('hasMissedFard ignores qada', () => {
  assert.equal(
    hasMissedFard(fard('qada', 'qada', 'qada', 'qada', 'qada')),
    false,
  );
  assert.equal(hasMissedFard(fard('qada', 'missed', null, null, null)), true);
});

test('dayTier still treats a qada day as present, not five', () => {
  assert.equal(
    dayTier(fard('qada', 'qada', 'qada', 'qada', 'qada'), ctx),
    'present',
  );
});

test('PRAYED_STATUSES is jamaah, alone and qada; isPrayed follows it', async () => {
  const { PRAYED_STATUSES, isPrayed } = await import('../src/index');
  assert.deepEqual([...PRAYED_STATUSES], ['jamaah', 'alone', 'qada']);
  assert.equal(isPrayed('qada'), true);
  assert.equal(isPrayed('missed'), false);
  assert.equal(isPrayed(null), false);
  assert.equal(isPrayed(undefined), false);
});
