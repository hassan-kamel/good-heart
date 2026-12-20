import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BONUS_XP,
  claimableKhatmIndexes,
  circleGoalLedgerKey,
  circleGoalPeriod,
  contributionForGoal,
  countJamaah,
  earnedKhatmCount,
  goalProgress,
  isFullJamaahDay,
  capCircleGoalAwards,
  khatmLedgerKey,
  MUSHAF_PAGES,
  type DayItems,
} from '../src/index.js';

const empty: DayItems = {};

test('countJamaah and full-day helpers', () => {
  assert.equal(countJamaah(empty), 0);
  assert.equal(isFullJamaahDay(empty), false);
  assert.equal(
    countJamaah({
      fard: { fajr: 'jamaah', dhuhr: 'alone', asr: 'jamaah' },
    }),
    2,
  );
  assert.equal(
    isFullJamaahDay({
      fard: {
        fajr: 'jamaah',
        dhuhr: 'jamaah',
        asr: 'jamaah',
        maghrib: 'jamaah',
        isha: 'jamaah',
      },
    }),
    true,
  );
});

test('contributionForGoal by kind', () => {
  const partial: DayItems = { fard: { fajr: 'jamaah', dhuhr: 'jamaah' } };
  const full: DayItems = {
    fard: {
      fajr: 'jamaah',
      dhuhr: 'jamaah',
      asr: 'jamaah',
      maghrib: 'jamaah',
      isha: 'jamaah',
    },
  };
  assert.equal(contributionForGoal('jamaah_count', partial), 2);
  assert.equal(contributionForGoal('days', partial), 0);
  assert.equal(contributionForGoal('days', full), 1);
});

test('circleGoalPeriod is Egyptian week Sat–Fri', () => {
  // 2026-12-04 is Friday → week started 2026-11-28 (Sat).
  const fri = circleGoalPeriod('2026-12-04');
  assert.equal(fri.periodStart, '2026-11-28');
  assert.equal(fri.periodEnd, '2026-12-04');
  const sat = circleGoalPeriod('2026-11-28');
  assert.equal(sat.periodStart, '2026-11-28');
  assert.equal(sat.periodEnd, '2026-12-04');
});

test('capCircleGoalAwards respects weekly max', () => {
  const capped = capCircleGoalAwards(
    [
      { goalId: 'a', xp: BONUS_XP.circleGoal },
      { goalId: 'b', xp: BONUS_XP.circleGoal },
    ],
    0,
  );
  assert.deepEqual(capped, [
    { goalId: 'a', xp: BONUS_XP.circleGoal },
    { goalId: 'b', xp: 0 },
  ]);
  const already = capCircleGoalAwards(
    [{ goalId: 'a', xp: BONUS_XP.circleGoal }],
    BONUS_XP.circleGoalMaxPerWeek,
  );
  assert.deepEqual(already, [{ goalId: 'a', xp: 0 }]);
});

test('goalProgress never exceeds 1 and marks complete', () => {
  assert.deepEqual(goalProgress(29, 60), {
    current: 29,
    target: 60,
    ratio: 29 / 60,
    completed: false,
  });
  assert.equal(goalProgress(60, 60).completed, true);
  assert.equal(goalProgress(90, 60).ratio, 1);
});

test('khatm claim indexing from lifetime pages', () => {
  assert.equal(earnedKhatmCount(0), 0);
  assert.equal(earnedKhatmCount(MUSHAF_PAGES - 1), 0);
  assert.equal(earnedKhatmCount(MUSHAF_PAGES), 1);
  assert.equal(earnedKhatmCount(MUSHAF_PAGES * 2 + 10), 2);
  assert.deepEqual(claimableKhatmIndexes(MUSHAF_PAGES * 2, []), [1, 2]);
  assert.deepEqual(claimableKhatmIndexes(MUSHAF_PAGES * 2, [1]), [2]);
  assert.deepEqual(claimableKhatmIndexes(MUSHAF_PAGES * 2, [1, 2]), []);
  assert.equal(khatmLedgerKey(1), 'khatm:1');
  assert.equal(
    circleGoalLedgerKey('g1', '2026-11-28'),
    'circle:goal:g1:2026-11-28',
  );
});
