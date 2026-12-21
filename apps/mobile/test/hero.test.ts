import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogAr } from '../lib/i18n/catalog-ar';
import { catalogEn } from '../lib/i18n/catalog-en';
import { heroLine, shouldCelebrateFive } from '../lib/hero';

test('day one before the fifth prayer shows progress', () => {
  assert.deepEqual(
    heroLine({ prayedToday: 3, todayStatus: 'open', current: 0 }),
    {
      kind: 'progress',
      prayed: 3,
    },
  );
});

test('after the fifth prayer shows kept', () => {
  assert.deepEqual(
    heroLine({ prayedToday: 5, todayStatus: 'done', current: 1 }),
    {
      kind: 'kept',
      day: 1,
    },
  );
});

test('day two before finishing says keep it going', () => {
  assert.deepEqual(
    heroLine({ prayedToday: 2, todayStatus: 'open', current: 1 }),
    {
      kind: 'keepGoing',
      day: 2,
    },
  );
});

test('celebrates once per day', () => {
  const base = { wasAllPrayed: false, isAllPrayed: true, date: '2026-12-21' };
  assert.equal(shouldCelebrateFive({ ...base, celebratedOn: null }), true);
  assert.equal(
    shouldCelebrateFive({ ...base, celebratedOn: '2026-12-21' }),
    false,
  );
  assert.equal(
    shouldCelebrateFive({ ...base, wasAllPrayed: true, celebratedOn: null }),
    false,
  );
  assert.equal(
    shouldCelebrateFive({
      ...base,
      date: '2026-12-22',
      celebratedOn: '2026-12-21',
    }),
    true,
  );
});

test('hero copy reads the same in both languages', () => {
  assert.equal(catalogAr.heroProgress(3), '3 من 5 صلوات اليوم');
  assert.equal(catalogEn.heroProgress(3), '3 of 5 prayed today');
  assert.equal(catalogAr.heroKept(1), 'حافظت اليوم · اليوم 1');
  assert.equal(catalogEn.heroKept(1), 'Kept today · day 1');
  assert.equal(catalogAr.heroKeepGoing(2), 'واصل: اليوم 2');
  assert.equal(catalogEn.heroKeepGoing(2), 'Keep it going: day 2');
  assert.equal(catalogAr.heroCelebrateTitle, 'أتممت الصلوات الخمس');
  assert.equal(catalogEn.heroCelebrateTitle, 'All five prayed');
  assert.equal(catalogAr.heroCelebrateBody(4), 'بارك الله فيك. سلسلتك: 4');
  assert.equal(
    catalogEn.heroCelebrateBody(4),
    'May Allah bless you. Your streak: 4',
  );
});

test('an exempt day says the streak is kept, not a count of five', () => {
  assert.deepEqual(
    heroLine({ prayedToday: 0, todayStatus: 'rest', current: 4 }),
    {
      kind: 'rest',
    },
  );
});

test('a missed prayer today says so instead of keep it going', () => {
  assert.deepEqual(
    heroLine({ prayedToday: 4, todayStatus: 'broken', current: 0 }),
    {
      kind: 'broken',
    },
  );
});

test('rest and broken lines read the same in both languages', () => {
  assert.equal(typeof catalogAr.heroRest, 'string');
  assert.equal(typeof catalogEn.heroRest, 'string');
  assert.equal(typeof catalogAr.heroBroken, 'string');
  assert.equal(typeof catalogEn.heroBroken, 'string');
});
