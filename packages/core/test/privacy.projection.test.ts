import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FORBIDDEN_PUBLIC_FIELD,
  PUBLIC_PROJECTION_KEYS,
  assertNoForbiddenPublicFields,
  egyptianWeekStart,
  isPubliclyPresent,
  ownerFivePrayersStreak,
  publicFeedEventsForDay,
  publicLevelSnapshot,
  publicProjectionSchema,
  toPublicProjection,
  type PublicDayInput,
  type ToPublicProjectionInput,
} from '../src/index.js';

function baseInput(
  days: PublicDayInput[],
  overrides: Partial<ToPublicProjectionInput> = {},
): ToPublicProjectionInput {
  return {
    days,
    weeklySnapshotXp: 400,
    asOf: days[days.length - 1]?.date ?? '2026-01-10',
    consistencyOverall: 0.78,
    lifetimeActiveDays: 30,
    avgDisplayPercent7d: 80,
    lastActiveDate: days[days.length - 1]?.date ?? null,
    ...overrides,
  };
}

describe('AC-P2 public DTO schema', () => {
  test('no forbidden field names', () => {
    assertNoForbiddenPublicFields(PUBLIC_PROJECTION_KEYS);
    for (const key of PUBLIC_PROJECTION_KEYS) {
      assert.equal(FORBIDDEN_PUBLIC_FIELD.test(key), false);
    }
    const shape = publicProjectionSchema.shape;
    for (const key of Object.keys(shape)) {
      assert.equal(FORBIDDEN_PUBLIC_FIELD.test(key), false, key);
    }
  });
});

describe('AC-P1 indistinguishability', () => {
  test('exempt days vs five-on-time control → identical public projection', () => {
    const exemptDays: PublicDayInput[] = [
      {
        date: '2026-01-03', // Saturday week start
        exemptionActive: true,
        present: true,
        fiveQualifiesOwner: false,
        perfectQualifiesOwner: false,
      },
      {
        date: '2026-01-04',
        exemptionActive: true,
        present: true,
        fiveQualifiesOwner: false,
        perfectQualifiesOwner: false,
      },
    ];
    const controlDays: PublicDayInput[] = exemptDays.map((d) => ({
      ...d,
      exemptionActive: false,
      fiveQualifiesOwner: true,
      perfectQualifiesOwner: false,
    }));

    const a = toPublicProjection(baseInput(exemptDays, { asOf: '2026-01-04' }));
    const b = toPublicProjection(
      baseInput(controlDays, { asOf: '2026-01-04' }),
    );

    assert.deepEqual(a.fivePrayersStreak, b.fivePrayersStreak);
    assert.deepEqual(a.perfectDayStreak, b.perfectDayStreak);
    assert.equal(a.present, b.present);
    assert.equal(a.tier, b.tier);
    assert.equal(a.gardenMood, b.gardenMood);
    assert.equal(a.gardenPrayerPart, b.gardenPrayerPart);
    assert.equal(a.activeThisWeek, b.activeThisWeek);
    assert.equal(a.level, b.level);
    assert.equal(a.stageId, b.stageId);
    assert.deepEqual(a.feedEvents, b.feedEvents);
  });
});

describe('AC-P4 presence + empty feed', () => {
  test('exempt day counts present; feed empty', () => {
    const day: PublicDayInput = {
      date: '2026-01-05',
      exemptionActive: true,
      present: false,
      fiveQualifiesOwner: false,
      perfectQualifiesOwner: false,
    };
    assert.equal(isPubliclyPresent(day), true);
    assert.deepEqual(publicFeedEventsForDay(day), []);
  });
});

describe('AC-P5 owner vs public streak divergence', () => {
  test('public five rises through exempt days; owner neither rises nor breaks', () => {
    const days: PublicDayInput[] = [
      {
        date: '2026-01-01',
        exemptionActive: false,
        present: true,
        fiveQualifiesOwner: true,
        perfectQualifiesOwner: false,
      },
      {
        date: '2026-01-02',
        exemptionActive: true,
        present: true,
        fiveQualifiesOwner: false,
        perfectQualifiesOwner: false,
      },
      {
        date: '2026-01-03',
        exemptionActive: true,
        present: true,
        fiveQualifiesOwner: false,
        perfectQualifiesOwner: false,
      },
      {
        date: '2026-01-04',
        exemptionActive: false,
        present: true,
        fiveQualifiesOwner: true,
        perfectQualifiesOwner: false,
      },
    ];

    const pub = toPublicProjection(baseInput(days, { asOf: '2026-01-04' }));
    const owner = ownerFivePrayersStreak(days);

    assert.equal(pub.fivePrayersStreak.current, 4);
    assert.equal(owner.current, 2);
    assert.equal(owner.lastBrokenOn, null);
  });
});

describe('AC-P6 / AC-P10 shape', () => {
  test('projection emits no exemption reason codes; same shape for both', () => {
    const exempt = toPublicProjection(
      baseInput([
        {
          date: '2026-01-10',
          exemptionActive: true,
          present: true,
          fiveQualifiesOwner: false,
          perfectQualifiesOwner: false,
        },
      ]),
    );
    const normal = toPublicProjection(
      baseInput([
        {
          date: '2026-01-10',
          exemptionActive: false,
          present: true,
          fiveQualifiesOwner: true,
          perfectQualifiesOwner: false,
        },
      ]),
    );
    assert.deepEqual(Object.keys(exempt).sort(), Object.keys(normal).sort());
    const json = JSON.stringify(exempt);
    assert.equal(/exemption|excuse|jamaahExpected|gender/i.test(json), false);
  });
});

describe('weekly public level + last-active', () => {
  test('Egyptian week starts Saturday', () => {
    assert.equal(egyptianWeekStart('2026-01-07'), '2026-01-03'); // Wed → Sat
    assert.equal(egyptianWeekStart('2026-01-03'), '2026-01-03'); // Sat
  });

  test('mid-week XP change does not alter public snapshot', () => {
    const weekStartXp = 400; // level 5
    const snapEarly = publicLevelSnapshot(weekStartXp, '2026-01-05');
    const snapLate = publicLevelSnapshot(weekStartXp, '2026-01-09');
    assert.equal(snapEarly.level, snapLate.level);
    assert.equal(snapEarly.weekStart, snapLate.weekStart);

    // Live XP rose mid-week, but public still uses week-start snapshot
    const liveHigher = 2025; // would be level 10
    const stillPublic = publicLevelSnapshot(weekStartXp, '2026-01-08');
    assert.equal(stillPublic.level, 5);
    assert.notEqual(stillPublic.level, 10);
    void liveHigher;
  });

  test('public last-active is only activeThisWeek; exempt counts', () => {
    const days: PublicDayInput[] = [
      {
        date: '2026-01-04', // Sunday in week of Sat Jan 3
        exemptionActive: true,
        present: false,
        fiveQualifiesOwner: false,
        perfectQualifiesOwner: false,
      },
    ];
    const pub = toPublicProjection(
      baseInput(days, {
        asOf: '2026-01-07',
        lastActiveDate: '2026-01-04',
      }),
    );
    assert.equal(pub.activeThisWeek, true);
    assert.equal('lastActiveDate' in pub, false);
  });
});
