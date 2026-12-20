import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  computeFivePrayersStreak,
  computeLenientStreak,
  computePerfectDayStreak,
  FREEZE_MAX,
  type DayStreakInput,
} from '../src/index.js';

describe('5-Prayers streak (salah strict)', () => {
  test('restarts on miss; no grace', () => {
    const days: DayStreakInput[] = [
      { date: '2026-01-01', qualifies: true },
      { date: '2026-01-02', qualifies: true },
      { date: '2026-01-03', qualifies: false },
      { date: '2026-01-04', qualifies: true },
    ];
    const s = computeFivePrayersStreak(days);
    assert.equal(s.current, 1);
    assert.equal(s.longest, 2);
    assert.equal(s.lastBrokenOn, '2026-01-03');
    assert.equal(s.graceUsedOn, undefined);
    assert.equal(s.freezesLeft, undefined);
  });

  test('locked empty breaks', () => {
    const s = computeFivePrayersStreak([
      { date: '2026-01-01', qualifies: true },
      { date: '2026-01-02', qualifies: false, lockedEmpty: true },
    ]);
    assert.equal(s.current, 0);
    assert.equal(s.lastBrokenOn, '2026-01-02');
  });

  test('owner haid/nifas pass-over', () => {
    const s = computeFivePrayersStreak([
      { date: '2026-01-01', qualifies: true },
      { date: '2026-01-02', qualifies: false, exemptionActive: true },
      { date: '2026-01-03', qualifies: true },
    ]);
    assert.equal(s.current, 2);
    assert.equal(s.longest, 2);
    assert.equal(s.lastBrokenOn, null);
  });
});

describe('non-salah lenient streaks', () => {
  test('grace then qualify holds streak', () => {
    const s = computeLenientStreak([
      { date: '2026-01-01', qualifies: true },
      { date: '2026-01-02', qualifies: true },
      { date: '2026-01-03', qualifies: false }, // grace
      { date: '2026-01-04', qualifies: true },
    ]);
    assert.equal(s.current, 3);
    assert.equal(s.graceUsedOn, '2026-01-03');
  });

  test('second miss with no freeze breaks', () => {
    const s = computeLenientStreak([
      { date: '2026-01-01', qualifies: true },
      { date: '2026-01-02', qualifies: false }, // grace
      { date: '2026-01-03', qualifies: false }, // break
    ]);
    assert.equal(s.current, 0);
    assert.equal(s.lastBrokenOn, '2026-01-03');
  });

  test('freeze earns 1 per 7, max 2; used after grace', () => {
    const days: DayStreakInput[] = [];
    for (let i = 1; i <= 14; i++) {
      days.push({
        date: `2026-01-${String(i).padStart(2, '0')}`,
        qualifies: true,
      });
    }
    // After 14 qualifies → 2 freezes earned
    days.push({ date: '2026-01-15', qualifies: false }); // grace
    days.push({ date: '2026-01-16', qualifies: false }); // freeze
    days.push({ date: '2026-01-17', qualifies: true });
    const s = computeLenientStreak(days);
    assert.equal(s.current, 15);
    assert.ok((s.freezesLeft ?? 0) <= FREEZE_MAX);
    assert.equal(s.freezesLeft, 1); // earned 2, used 1
  });

  test('excused travel/illness pass-over', () => {
    const s = computeLenientStreak([
      { date: '2026-01-01', qualifies: true },
      { date: '2026-01-02', qualifies: false, excusedNonSalah: true },
      { date: '2026-01-03', qualifies: true },
    ]);
    assert.equal(s.current, 2);
    assert.equal(s.lastBrokenOn, null);
  });
});

describe('Perfect-Day streak', () => {
  test('fard miss breaks immediately', () => {
    const s = computePerfectDayStreak([
      { date: '2026-01-01', qualifies: true },
      {
        date: '2026-01-02',
        qualifies: false,
        perfectFardFailed: true,
      },
    ]);
    assert.equal(s.current, 0);
    assert.equal(s.lastBrokenOn, '2026-01-02');
  });

  test('non-salah-only fail can use grace', () => {
    const s = computePerfectDayStreak([
      { date: '2026-01-01', qualifies: true },
      {
        date: '2026-01-02',
        qualifies: false,
        perfectNonSalahOnlyFail: true,
      },
      { date: '2026-01-03', qualifies: true },
    ]);
    assert.equal(s.current, 2);
    assert.equal(s.graceUsedOn, '2026-01-02');
  });
});

describe('open day (today, still editable)', () => {
  const run: DayStreakInput[] = [
    { date: '2026-01-01', qualifies: true },
    { date: '2026-01-02', qualifies: true },
  ];

  test('5-Prayers: unfinished today neither adds nor breaks', () => {
    const s = computeFivePrayersStreak([
      ...run,
      { date: '2026-01-03', qualifies: false, open: true },
    ]);
    assert.equal(s.current, 2);
    assert.equal(s.lastBrokenOn, null);
  });

  test('5-Prayers: today counts once it qualifies', () => {
    const s = computeFivePrayersStreak([
      ...run,
      { date: '2026-01-03', qualifies: true, open: true },
    ]);
    assert.equal(s.current, 3);
  });

  test('Perfect-Day: unfinished today keeps the streak and the grace', () => {
    const s = computePerfectDayStreak([
      ...run,
      {
        date: '2026-01-03',
        qualifies: false,
        open: true,
        perfectFardFailed: true,
      },
    ]);
    assert.equal(s.current, 2);
    assert.equal(s.lastBrokenOn, null);
    assert.equal(s.graceUsedOn, null);
  });

  test('lenient: unfinished today does not burn grace', () => {
    const s = computeLenientStreak([
      ...run,
      { date: '2026-01-03', qualifies: false, open: true },
    ]);
    assert.equal(s.current, 2);
    assert.equal(s.graceUsedOn, null);
  });
});
