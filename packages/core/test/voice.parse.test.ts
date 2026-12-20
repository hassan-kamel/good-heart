import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { computeScore, parseRecap } from '../src/index.js';

const ctx = { jamaahExpected: true, quranTierPages: 5 } as const;

describe('parseRecap', () => {
  test('M1 fixture: jamaah, sunnah after a comma, forgotten adhkar', () => {
    const { items } = parseRecap(
      'صليت الظهر جماعة، وصليت السنن، ونسيت الأذكار',
    );
    assert.deepEqual(items.fard, { dhuhr: 'jamaah' });
    assert.deepEqual(items.sunnah, { dhuhr_before: true, dhuhr_after: true });
    assert.equal(items.postPrayerAdhkar, undefined);
  });

  test('evening recap from the handoff review screen', () => {
    const text =
      'صليت الظهر جماعة و السنتين، والعصر فاتتني. قرأت خمس صفحات، وصليت الوتر وركعتين قيام كما خططت، وذكرت دعاء الوضوء والأكل والنوم.';
    const { items, highlights } = parseRecap(text);
    assert.deepEqual(items.fard, { dhuhr: 'jamaah', asr: 'missed' });
    assert.deepEqual(items.sunnah, { dhuhr_before: true, dhuhr_after: true });
    assert.equal(items.quran?.pages, 5);
    assert.deepEqual(items.night, { witr: 'planned', qiyam: 'planned' });
    assert.deepEqual(items.misc, { other: true });
    assert.equal(computeScore(items, ctx).total, 30 + 6 - 15 + 5 + 10 + 10 + 1);
    const missed = highlights.find((h) => h.tone === 'negative');
    assert.ok(missed);
    assert.equal(text.slice(missed.start, missed.end), 'فاتتني');
  });

  test('quick check scopes a bare status to the focus prayer', () => {
    const { items } = parseRecap('صليت جماعة في المسجد، والسنة البعدية', {
      focus: 'isha',
    });
    assert.deepEqual(items.fard, { isha: 'jamaah' });
    assert.deepEqual(items.sunnah, { isha: true });
  });

  test('quick check with the prayer named', () => {
    const { items } = parseRecap(
      'صليت العشاء جماعة في المسجد، والسنة البعدية.',
      { focus: 'isha' },
    );
    assert.deepEqual(items.fard, { isha: 'jamaah' });
    assert.deepEqual(items.sunnah, { isha: true });
  });

  test('negation means missed, not absent', () => {
    assert.deepEqual(parseRecap('ما صليت العصر').items.fard, { asr: 'missed' });
    assert.deepEqual(parseRecap('لم أصلِّ الفجر').items.fard, {
      fajr: 'missed',
    });
    assert.deepEqual(parseRecap('فاتتني صلاة المغرب').items.fard, {
      maghrib: 'missed',
    });
  });

  test('several prayers share one status; alone at home', () => {
    assert.deepEqual(parseRecap('صليت الفجر والظهر جماعة').items.fard, {
      fajr: 'jamaah',
      dhuhr: 'jamaah',
    });
    assert.deepEqual(parseRecap('صليت المغرب في البيت').items.fard, {
      maghrib: 'alone',
    });
  });

  test('an unqualified prayer is proposed as alone for review', () => {
    const { items, candidates } = parseRecap('صليت المغرب');
    assert.deepEqual(items.fard, { maghrib: 'alone' });
    assert.ok(candidates[0]!.confidence < 0.7);
  });

  test('quantities: digits, Arabic-Indic digits, words, dual, juz', () => {
    assert.equal(parseRecap('قرأت 3 صفحات').items.quran?.pages, 3);
    assert.equal(parseRecap('قرأت ٤ صفحات').items.quran?.pages, 4);
    assert.equal(parseRecap('قرأت صفحتين').items.quran?.pages, 2);
    assert.equal(parseRecap('قرأت خمسة عشر صفحة').items.quran?.pages, 15);
    assert.equal(parseRecap('قرأت نصف جزء').items.quran?.pages, 10);
    assert.equal(parseRecap('قرأت جزء').items.quran?.pages, 20);
  });

  test('ركعتين before قيام is not read as pages', () => {
    const { items } = parseRecap('صليت ركعتين قيام');
    assert.equal(items.quran, undefined);
    assert.deepEqual(items.night, { qiyam: 'unplanned' });
  });

  test('kahf, daily adhkar, salawat and fasting', () => {
    const { items } = parseRecap(
      'قرأت سورة الكهف، وأذكار الصباح، وصليت على النبي، وصمت اليوم',
    );
    assert.equal(items.quran?.kahf, true);
    assert.deepEqual(items.adhkar, { morning: true });
    assert.deepEqual(items.misc, { salawat: true });
    assert.equal(items.fasting, 'planned');
    assert.equal(items.fard, undefined);
  });

  test('a planned night act that slipped costs points only when planned', () => {
    assert.deepEqual(parseRecap('نسيت الوتر').items.night, undefined);
    assert.deepEqual(
      parseRecap('خططت للوتر ونسيت الوتر').items.night?.witr,
      'planned_not_done',
    );
  });

  test('diacritics and letter variants are normalized', () => {
    assert.deepEqual(parseRecap('صَلَّيْتُ الظُّهْرَ جَمَاعَةً').items.fard, {
      dhuhr: 'jamaah',
    });
  });
});
