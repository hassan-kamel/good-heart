import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  DAILY_CEILING,
  DAILY_FLOOR,
  SCORING_VERSION,
  applySoftCap,
  baselinePrayerXp,
  BASELINE_PRAYER_SOURCE_KEY,
  computeDayXp,
  computeScore,
  dayTier,
  displayPercent,
  floorDayItems,
  golden129DayItems,
  isFive,
  isPerfect,
  isPresent,
  levelFor,
  maxDayItems,
  stageFor,
  xpForLevel,
  type DayItems,
  type ScoreCtx,
} from '../src/index.js';

const baseCtx: ScoreCtx = {
  jamaahExpected: true,
  quranTierPages: 5,
};

describe('ACTS v2 golden fixtures', () => {
  test('constants', () => {
    assert.equal(SCORING_VERSION, 2);
    assert.equal(DAILY_CEILING, 248);
    assert.equal(DAILY_FLOOR, -93);
  });

  test('max day totals 248 at 100%', () => {
    const result = computeScore(maxDayItems(), baseCtx);
    assert.equal(result.total, 248);
    assert.equal(result.percent, 100);
    assert.equal(result.parts.fard, 150);
    assert.equal(result.parts.sunnah, 18);
    assert.equal(result.parts.postPrayerAdhkar, 10);
    assert.equal(result.parts.dailyAdhkar, 6);
    assert.equal(result.parts.night, 30);
    assert.equal(result.parts.quran, 20);
    assert.equal(result.parts.hifz, 5);
    assert.equal(result.parts.misc, 9);
  });

  test('floor day totals −93', () => {
    const result = computeScore(floorDayItems(), baseCtx);
    assert.equal(result.total, -93);
    assert.equal(result.percent, 0);
  });

  test('launcher golden 129 → 52%', () => {
    const items = golden129DayItems();
    const result = computeScore(items, baseCtx);
    assert.equal(result.total, 129);
    assert.equal(result.percent, 52);
    assert.equal(displayPercent(129), 52);
  });

  test('negative display floors percent at 0', () => {
    const items: DayItems = {
      fard: { fajr: 'missed', dhuhr: 'missed' },
    };
    const result = computeScore(items, baseCtx);
    assert.equal(result.total, -30);
    assert.equal(result.percent, 0);
  });

  test('jamaahExpected false → alone scores full 30', () => {
    const items: DayItems = {
      fard: { fajr: 'alone' },
    };
    const withExpected = computeScore(items, {
      ...baseCtx,
      jamaahExpected: true,
    });
    const without = computeScore(items, {
      ...baseCtx,
      jamaahExpected: false,
    });
    assert.equal(withExpected.parts.fard, 20);
    assert.equal(without.parts.fard, 30);
  });

  test('exemption skips fard penalties', () => {
    const items = floorDayItems();
    const result = computeScore(items, {
      ...baseCtx,
      exemptionActive: true,
    });
    assert.equal(result.parts.fard, 0);
    assert.equal(result.parts.fardPenalty, 0);
    assert.equal(result.total, -18); // only night penalties
  });

  test('fardPenalty isolates missed and qada deductions inside fard', () => {
    const items: DayItems = {
      fard: { fajr: 'jamaah', dhuhr: 'alone', asr: 'missed', isha: 'qada' },
    };
    const result = computeScore(items, baseCtx);
    assert.equal(result.parts.fard, 30 + 20 - 15 - 10);
    assert.equal(result.parts.fardPenalty, -25);
    assert.equal(computeScore(maxDayItems(), baseCtx).parts.fardPenalty, 0);
  });

  test('travel waives night −6', () => {
    const items: DayItems = {
      night: { qiyam: 'planned_not_done' },
    };
    const normal = computeScore(items, baseCtx);
    const travel = computeScore(items, {
      ...baseCtx,
      excuseKind: 'travel',
    });
    assert.equal(normal.parts.night, -6);
    assert.equal(travel.parts.night, 0);
  });
});

describe('day tiers', () => {
  test('Present / Five / Perfect are predicates', () => {
    assert.equal(isPresent({}, baseCtx), false);
    assert.equal(isPresent({ logged: true }, baseCtx), true);
    assert.equal(isPresent({}, { ...baseCtx, exemptionActive: true }), true);

    const five: DayItems = {
      fard: {
        fajr: 'jamaah',
        dhuhr: 'alone',
        asr: 'jamaah',
        maghrib: 'alone',
        isha: 'jamaah',
      },
    };
    assert.equal(isFive(five, baseCtx), true);
    assert.equal(isPerfect(five, baseCtx), false);

    const withQada: DayItems = {
      fard: {
        fajr: 'jamaah',
        dhuhr: 'jamaah',
        asr: 'jamaah',
        maghrib: 'jamaah',
        isha: 'qada',
      },
    };
    assert.equal(isFive(withQada, baseCtx), false);

    const perfect: DayItems = {
      fard: {
        fajr: 'jamaah',
        dhuhr: 'jamaah',
        asr: 'jamaah',
        maghrib: 'jamaah',
        isha: 'jamaah',
      },
      postPrayerAdhkar: {
        fajr: true,
        dhuhr: true,
        asr: true,
        maghrib: true,
        isha: true,
      },
      adhkar: { morning: true, evening: true },
      quran: { pages: 5 },
      night: { qiyam: 'planned', witr: 'planned', wird: 'planned' },
    };
    assert.equal(isPerfect(perfect, baseCtx), true);
    assert.equal(dayTier(perfect, baseCtx), 'perfect');
  });

  test('travel Perfect only requires fard', () => {
    const items: DayItems = {
      fard: {
        fajr: 'jamaah',
        dhuhr: 'jamaah',
        asr: 'jamaah',
        maghrib: 'jamaah',
        isha: 'jamaah',
      },
    };
    assert.equal(isPerfect(items, { ...baseCtx, excuseKind: 'illness' }), true);
  });
});

describe('journey XP', () => {
  test('XP never negative on missed acts', () => {
    const { entries } = computeDayXp(floorDayItems(), baseCtx);
    assert.ok(entries.every((e) => e.amount >= 0));
    assert.equal(
      entries.filter((e) => e.sourceKey.includes('primary')).length,
      0,
    );
  });

  test('soft cap formula', () => {
    assert.equal(applySoftCap(100), 100);
    assert.equal(applySoftCap(149), 100 + 0.5 * 49);
    assert.equal(applySoftCap(149), 124.5);
  });

  test('level curve spot checks', () => {
    assert.equal(xpForLevel(1), 0);
    assert.equal(levelFor(0), 1);
    assert.equal(xpForLevel(5), 25 * 16);
    assert.equal(levelFor(400), 5);
    assert.equal(xpForLevel(10), 25 * 81);
    assert.equal(levelFor(2025), 10);
    assert.equal(xpForLevel(21), 25 * 400);
    assert.equal(levelFor(10000), 21);
    assert.equal(stageFor(1).id, 'setting_out');
    assert.equal(stageFor(5).id, 'the_walk');
    assert.equal(stageFor(21).id, 'the_horizon');
  });

  test('baseline prayer XP trailing-28 average capped at 72', () => {
    const history = [];
    for (let i = 1; i <= 28; i++) {
      const day = String(i).padStart(2, '0');
      history.push({
        date: `2026-01-${day}`,
        prayerXp: 60,
        exempt: i === 28,
      });
    }
    // asOf Jan 28: window includes 27 non-exempt at 60 → avg 60
    const xp = baselinePrayerXp(history, '2026-01-28');
    assert.equal(xp, 60);

    const high = baselinePrayerXp(
      history.map((h) => ({ ...h, prayerXp: 80, exempt: false })),
      '2026-01-28',
    );
    assert.equal(high, 72);

    assert.equal(BASELINE_PRAYER_SOURCE_KEY, 'prayer:baseline');

    const { entries } = computeDayXp(
      {},
      { ...baseCtx, exemptionActive: true },
      { prayerHistory: history, date: '2026-01-28' },
    );
    assert.equal(entries[0]?.sourceKey, 'prayer:baseline');
    assert.equal(entries[0]?.amount, 60);
  });
});
