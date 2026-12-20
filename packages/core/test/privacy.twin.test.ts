import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  computeScore,
  dayTier,
  publicTwinDisplayPercent,
  publicTwinItems,
  toPublicProjection,
  type DayItems,
  type ScoreCtx,
} from '../src/index.js';

const FIVE_JAMAAH: DayItems = {
  fard: {
    fajr: 'jamaah',
    dhuhr: 'jamaah',
    asr: 'jamaah',
    maghrib: 'jamaah',
    isha: 'jamaah',
  },
};

function ownerCtx(overrides: Partial<ScoreCtx> = {}): ScoreCtx {
  return {
    jamaahExpected: false,
    quranTierPages: 1,
    excuseKind: null,
    ...overrides,
  };
}

describe('public twin of an exempt day', () => {
  test('exempt empty day scores like a five-prayed day', () => {
    const exemptCtx = ownerCtx({ exemptionActive: true });
    // Owner path: fard skipped, so the stored percent is 0.
    assert.equal(computeScore({}, exemptCtx).percent, 0);

    const twin = publicTwinDisplayPercent({}, exemptCtx);
    assert.equal(twin, computeScore(FIVE_JAMAAH, ownerCtx()).percent);
    assert.equal(twin, 60);
  });

  test('keeps the non-salah acts the owner logged', () => {
    const items: DayItems = {
      adhkar: { morning: true, evening: true },
      quran: { pages: 3 },
    };
    const exemptCtx = ownerCtx({ exemptionActive: true });
    assert.equal(
      publicTwinDisplayPercent(items, exemptCtx),
      computeScore({ ...items, ...FIVE_JAMAAH }, ownerCtx()).percent,
    );
  });

  test('twin overrides logged fard and reaches Five when jamaah is expected', () => {
    const items = publicTwinItems({ fard: { fajr: 'missed' } });
    assert.equal(dayTier(items, ownerCtx({ jamaahExpected: true })), 'five');
  });

  test('garden mood matches a five-prayed control (M2)', () => {
    const date = '2026-01-04';
    const exemptCtx = ownerCtx({ exemptionActive: true });
    const base = {
      weeklySnapshotXp: 0,
      asOf: date,
      consistencyOverall: 0,
      lifetimeActiveDays: 1,
      lastActiveDate: date,
    };
    const exempt = toPublicProjection({
      ...base,
      days: [
        {
          date,
          exemptionActive: true,
          present: true,
          fiveQualifiesOwner: false,
          perfectQualifiesOwner: false,
        },
      ],
      avgDisplayPercent7d: publicTwinDisplayPercent({}, exemptCtx),
    });
    const control = toPublicProjection({
      ...base,
      days: [
        {
          date,
          exemptionActive: false,
          present: true,
          fiveQualifiesOwner: true,
          perfectQualifiesOwner: false,
        },
      ],
      avgDisplayPercent7d: computeScore(FIVE_JAMAAH, ownerCtx()).percent,
    });
    assert.deepEqual(exempt, control);
    assert.equal(exempt.gardenMood, 'thriving');
  });
});
