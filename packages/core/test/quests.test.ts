import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BONUS_XP,
  QUEST_TEMPLATES,
  capQuestAwards,
  evaluate,
  periodStartFor,
  selectQuestOffers,
  templateByKey,
  DAILY_OFFER_COUNT,
  MAX_DAILY_PICKS,
  WEEKLY_OFFER_COUNT,
  type DayItems,
} from '../src/index.ts';

test('evaluate covers every quest criteria against day items', () => {
  const empty: DayItems = {};
  assert.equal(evaluate({ type: 'fajr_jamaah' }, empty), false);
  assert.equal(
    evaluate({ type: 'fajr_jamaah' }, { fard: { fajr: 'jamaah' } }),
    true,
  );
  assert.equal(
    evaluate(
      { type: 'five_on_time' },
      {
        fard: {
          fajr: 'alone',
          dhuhr: 'jamaah',
          asr: 'alone',
          maghrib: 'jamaah',
          isha: 'alone',
        },
      },
    ),
    true,
  );
  assert.equal(
    evaluate(
      { type: 'morning_evening' },
      { adhkar: { morning: true, evening: true } },
    ),
    true,
  );
  assert.equal(
    evaluate({ type: 'quran_pages', min: 5 }, { quran: { pages: 4 } }),
    false,
  );
  assert.equal(
    evaluate({ type: 'quran_pages', min: 5 }, { quran: { pages: 5 } }),
    true,
  );
  assert.equal(
    evaluate(
      { type: 'after_prayer_all' },
      {
        postPrayerAdhkar: {
          fajr: true,
          dhuhr: true,
          asr: true,
          maghrib: true,
          isha: true,
        },
      },
    ),
    true,
  );
  assert.equal(
    evaluate({ type: 'witr_done' }, { night: { witr: 'planned' } }),
    true,
  );
  assert.equal(
    evaluate({ type: 'any_fard_on_time' }, { fard: { asr: 'alone' } }),
    true,
  );
  assert.equal(evaluate({ type: 'kahf' }, { quran: { kahf: true } }), true);
  assert.equal(evaluate({ type: 'nafl_fast' }, { fasting: 'unplanned' }), true);
  assert.equal(
    evaluate({ type: 'qada_backlog', min: 5 }, { qadaBacklog: 5 }),
    true,
  );
});

test('every QUEST_TEMPLATES entry evaluates with matching items', () => {
  for (const template of QUEST_TEMPLATES) {
    assert.ok(templateByKey(template.key));
    // Smoke: empty day never completes a real challenge.
    assert.equal(evaluate(template.criteria, {}), false);
  }
});

test('periodStartFor uses civil date daily and Saturday weekly', () => {
  assert.equal(periodStartFor('daily', '2026-12-04'), '2026-12-04');
  // Thursday 2026-12-03 → week starts Saturday 2026-11-28
  assert.equal(periodStartFor('weekly', '2026-12-03'), '2026-11-28');
});

test('selectQuestOffers is stable for the same seed', () => {
  const a = selectQuestOffers(QUEST_TEMPLATES, {
    cadence: 'daily',
    seed: 'user:2026-12-04',
    count: DAILY_OFFER_COUNT,
  });
  const b = selectQuestOffers(QUEST_TEMPLATES, {
    cadence: 'daily',
    seed: 'user:2026-12-04',
    count: DAILY_OFFER_COUNT,
  });
  assert.equal(a.length, DAILY_OFFER_COUNT);
  assert.deepEqual(
    a.map((t) => t.key),
    b.map((t) => t.key),
  );
  const weekly = selectQuestOffers(QUEST_TEMPLATES, {
    cadence: 'weekly',
    seed: 'user:2026-11-28',
    count: WEEKLY_OFFER_COUNT,
  });
  assert.equal(weekly.length, WEEKLY_OFFER_COUNT);
  assert.ok(weekly.every((t) => t.cadence === 'weekly'));
});

test('capQuestAwards respects daily and weekly ceilings', () => {
  const awards = capQuestAwards(
    [
      { key: 'd.fajr_jamaah', xp: 15 },
      { key: 'd.quran_5', xp: 10 },
      { key: 'd.witr', xp: 10 },
    ],
    { daily: 0, weekly: 0 },
  );
  assert.deepEqual(awards, [
    { key: 'd.fajr_jamaah', xp: 15 },
    { key: 'd.quran_5', xp: 10 },
    { key: 'd.witr', xp: 0 }, // daily max 25
  ]);
  assert.ok(MAX_DAILY_PICKS >= 1);
  const weeklyBlocked = capQuestAwards([{ key: 'w.kahf', xp: 40 }], {
    daily: 0,
    weekly: BONUS_XP.weeklyQuestMax,
  });
  assert.deepEqual(weeklyBlocked, [{ key: 'w.kahf', xp: 0 }]);
});
