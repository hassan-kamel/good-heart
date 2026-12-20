import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  BADGES,
  BADGE_TIERS,
  addDays,
  badgeByKey,
  evaluateBadges,
  hijriNightOf,
  hijriParts,
  newlyEarnedBadges,
  type BadgeDay,
  type BadgeInput,
  type BadgeProgress,
  type DayItems,
} from '../src/index.js';

const STATS: BadgeInput['stats'] = {
  perfectDay: { longest: 0, current: 0 },
  fivePrayers: { longest: 0, current: 0 },
  level: 1,
  activeDays: 0,
  freezesUsed: 0,
};

function run(
  days: BadgeDay[],
  today: string,
  stats = STATS,
): Map<string, BadgeProgress> {
  return new Map(evaluateBadges({ days, stats, today }).map((b) => [b.key, b]));
}

/** `n` consecutive days from `start`, each with `items`. */
function series(start: string, n: number, items: DayItems): BadgeDay[] {
  return Array.from({ length: n }, (_, i) => ({
    date: addDays(start, i),
    items,
  }));
}

/** First Gregorian key on or after `from` whose Hijri date matches. */
function findHijri(from: string, month: number, day: number): string {
  for (let i = 0; i < 400; i++) {
    const k = addDays(from, i);
    const h = hijriParts(k);
    if (h.month === month && h.day === day) return k;
  }
  throw new Error(`no ${day}/${month} after ${from}`);
}

const FAJR: DayItems = { fard: { fajr: 'jamaah' } };
const FAST: DayItems = { fasting: 'planned' };
const QIYAM: DayItems = { night: { qiyam: 'planned' } };

describe('badge catalog', () => {
  test('keys are unique and the six existing badges are kept', () => {
    const keys = BADGES.map((b) => b.key);
    assert.equal(new Set(keys).size, keys.length);
    for (const k of [
      'perfect7',
      'perfect30',
      'five40',
      'level10',
      'active30',
      'active100',
    ]) {
      assert.ok(badgeByKey(k), k);
    }
  });

  test('ladder rungs climb in target and never drop a tier', () => {
    const ladders = new Map<string, typeof BADGES>();
    for (const b of BADGES)
      if (b.ladder)
        ladders.set(b.ladder, [...(ladders.get(b.ladder) ?? []), b]);
    assert.ok(ladders.size >= 3);
    for (const [id, rungs] of ladders) {
      for (let i = 1; i < rungs.length; i++) {
        assert.ok(rungs[i]!.target > rungs[i - 1]!.target, `${id} target`);
        assert.ok(
          BADGE_TIERS.indexOf(rungs[i]!.tier) >=
            BADGE_TIERS.indexOf(rungs[i - 1]!.tier),
          `${id} tier`,
        );
      }
    }
  });
});

describe('streak badges', () => {
  test('seven on-time Fajr days earn fajr7 on the seventh day', () => {
    const r = run(series('2026-11-01', 7, FAJR), '2026-11-07');
    assert.deepEqual(r.get('fajr7'), {
      key: 'fajr7',
      target: 7,
      earned: true,
      earnedOn: '2026-11-07',
      progress: 7,
    });
    assert.equal(r.get('fajr40')!.progress, 7);
    assert.equal(r.get('fajr40')!.earned, false);
  });

  test('haid/nifas days pass over a salah streak; a missing day breaks it', () => {
    const days = series('2026-11-01', 4, FAJR);
    days.push({ date: '2026-11-05', items: {}, exemptionActive: true });
    days.push(...series('2026-11-06', 3, FAJR));
    assert.equal(run(days, '2026-11-08').get('fajr7')!.earned, true);

    const gap = [
      ...series('2026-11-01', 4, FAJR),
      ...series('2026-11-06', 3, FAJR),
    ];
    const r = run(gap, '2026-11-08').get('fajr7')!;
    assert.equal(r.earned, false);
    assert.equal(r.progress, 3);
  });

  test('an open today does not break the run, a lapsed streak shows 0', () => {
    const days = [
      ...series('2026-11-01', 5, FAJR),
      { date: '2026-11-06', items: {} },
    ];
    assert.equal(run(days, '2026-11-06').get('fajr7')!.progress, 5);
    assert.equal(
      run(series('2026-11-01', 5, FAJR), '2026-11-20').get('fajr7')!.progress,
      0,
    );
  });

  test('a lapsed streak keeps a badge it already earned', () => {
    const r = run(series('2026-10-01', 8, FAJR), '2026-11-20').get('fajr7')!;
    assert.equal(r.earned, true);
    assert.equal(r.earnedOn, '2026-10-07');
  });

  test('travel days pass over habit streaks but not salah streaks', () => {
    const adhkar: DayItems = { adhkar: { morning: true, evening: true } };
    const days = [
      ...series('2026-11-01', 3, adhkar),
      { date: '2026-11-04', items: {}, excused: true },
      ...series('2026-11-05', 4, adhkar),
    ];
    assert.equal(run(days, '2026-11-08').get('adhkar7')!.earned, true);
  });
});

describe('count and total badges', () => {
  test('al-Kahf counts only on Fridays', () => {
    // 2026-11-06, 13, 20, 27 are Fridays; 2026-11-07 is a Saturday.
    const kahf: DayItems = { quran: { kahf: true } };
    const days = ['2026-11-06', '2026-11-07', '2026-11-13', '2026-11-20'].map(
      (date) => ({ date, items: kahf }),
    );
    assert.equal(run(days, '2026-11-25').get('kahf4')!.progress, 3);
    days.push({ date: '2026-11-27', items: kahf });
    assert.equal(run(days, '2026-11-27').get('kahf4')!.earnedOn, '2026-11-27');
  });

  test('Quran pages earn on the day the total crosses the target', () => {
    const days = series('2026-11-01', 5, { quran: { pages: 5 } });
    const r = run(days, '2026-11-05');
    assert.equal(r.get('page1')!.earnedOn, '2026-11-01');
    assert.equal(r.get('juz1')!.earnedOn, '2026-11-04');
    assert.equal(r.get('khatm')!.progress, 25);
  });

  test('stat badges read the API totals', () => {
    const r = run([], '2026-11-05', {
      ...STATS,
      perfectDay: { longest: 9, current: 2 },
      level: 12,
      freezesUsed: 1,
    });
    assert.equal(r.get('perfect7')!.earned, true);
    assert.equal(r.get('perfect30')!.progress, 2);
    assert.equal(r.get('level10')!.earned, true);
    assert.equal(r.get('freeze1')!.earned, true);
  });
});

describe('comeback', () => {
  const logged: DayItems = { logged: true };
  test('three days back after three or more away', () => {
    const days = [
      { date: '2026-11-01', items: logged },
      ...series('2026-11-05', 3, logged),
    ];
    assert.equal(
      run(days, '2026-11-07').get('comeback')!.earnedOn,
      '2026-11-07',
    );
  });
  test('two missed days is not a comeback', () => {
    const days = [
      { date: '2026-11-01', items: logged },
      ...series('2026-11-04', 3, logged),
    ];
    assert.equal(run(days, '2026-11-06').get('comeback')!.earned, false);
  });
  test('exemption days are neither away nor a return', () => {
    const exempt = (date: string): BadgeDay => ({
      date,
      items: {},
      exemptionActive: true,
    });
    // Away 11-02..11-04 is covered by exemption: not a gap.
    const covered = [
      { date: '2026-11-01', items: logged },
      exempt('2026-11-02'),
      exempt('2026-11-03'),
      exempt('2026-11-04'),
      ...series('2026-11-05', 3, logged),
    ];
    assert.equal(run(covered, '2026-11-07').get('comeback')!.earned, false);
    // Three exempt days after a real gap do not earn it without logging.
    const exemptOnly = [
      { date: '2026-11-01', items: logged },
      exempt('2026-11-06'),
      exempt('2026-11-07'),
      exempt('2026-11-08'),
    ];
    assert.equal(run(exemptOnly, '2026-11-08').get('comeback')!.earned, false);
  });
});

describe('exemption days without a logged row', () => {
  test('salah streaks pass over them', () => {
    const days: BadgeDay[] = [
      ...series('2026-10-01', 4, FAJR),
      ...['2026-10-05', '2026-10-06'].map((date) => ({
        date,
        items: {},
        exemptionActive: true,
      })),
      ...series('2026-10-07', 3, FAJR),
    ];
    const fajr7 = run(days, '2026-10-09').get('fajr7')!;
    assert.equal(fajr7.earned, true);
    assert.equal(fajr7.earnedOn, '2026-10-09');
  });
});

describe('Hijri season badges', () => {
  test('white days must fall in one Hijri month', () => {
    const d13 = findHijri('2026-06-01', 7, 13);
    const full = series(d13, 3, FAST);
    assert.equal(run(full, addDays(d13, 5)).get('whiteDays')!.earned, true);

    const spread = [
      { date: d13, items: FAST },
      { date: addDays(d13, 1), items: FAST },
      { date: findHijri(addDays(d13, 10), 8, 15), items: FAST },
    ];
    const r = run(spread, addDays(d13, 60)).get('whiteDays')!;
    assert.equal(r.earned, false);
    assert.equal(r.progress, 2);
  });

  test('Shawwal six skips Eid day', () => {
    const eid = findHijri('2026-01-01', 10, 1);
    const withEid = series(eid, 6, FAST);
    assert.equal(run(withEid, addDays(eid, 10)).get('shawwal6')!.progress, 5);
    const r = run(series(addDays(eid, 1), 6, FAST), addDays(eid, 10)).get(
      'shawwal6',
    )!;
    assert.equal(r.earned, true);
  });

  test('Arafah is 9 Dhu al-Hijjah', () => {
    const arafah = findHijri('2026-01-01', 12, 9);
    assert.equal(
      run([{ date: arafah, items: FAST }], arafah).get('arafah')!.earned,
      true,
    );
    const r = run(
      [{ date: addDays(arafah, 1), items: FAST }],
      addDays(arafah, 1),
    );
    assert.equal(r.get('arafah')!.earned, false);
  });

  test('qiyam saved on the 20th of Ramadan is the night of the 21st', () => {
    const day20 = findHijri('2026-01-01', 9, 20);
    assert.deepEqual(
      { m: hijriNightOf(day20).month, d: hijriNightOf(day20).day },
      { m: 9, d: 21 },
    );
    const odd = [0, 2, 4, 6, 8].map((i) => ({
      date: addDays(day20, i),
      items: QIYAM,
    }));
    assert.equal(run(odd, addDays(day20, 12)).get('oddNights')!.earned, true);

    // Saving on the odd Hijri days themselves lands on the even nights.
    const shifted = odd.map((d) => ({ ...d, date: addDays(d.date, 1) }));
    assert.equal(
      run(shifted, addDays(day20, 12)).get('oddNights')!.progress,
      0,
    );
  });

  test('last ten nights of Ramadan', () => {
    const day20 = findHijri('2026-01-01', 9, 20);
    const r = run(series(day20, 9, QIYAM), addDays(day20, 12)).get('lastTen')!;
    assert.equal(r.earned, true);
    assert.equal(r.earnedOn, addDays(day20, 8));
  });
});

describe('newlyEarnedBadges', () => {
  test('returns only keys not earned before', () => {
    const now = evaluateBadges({
      days: series('2026-11-01', 7, FAJR),
      stats: STATS,
      today: '2026-11-07',
    });
    assert.deepEqual(newlyEarnedBadges(new Set(), now), ['fajr7']);
    assert.deepEqual(newlyEarnedBadges(new Set(['fajr7']), now), []);
  });

  test('future-dated days are ignored', () => {
    const r = run(series('2026-11-01', 7, FAJR), '2026-11-03').get('fajr7')!;
    assert.equal(r.progress, 3);
  });
});
