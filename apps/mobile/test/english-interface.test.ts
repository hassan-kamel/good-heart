import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { GARDEN_STAGES, JOURNEY_STAGES } from '@good-heart/core';
import type { RecapCandidate } from '@good-heart/core';
import { copy } from '../lib/copy';
import * as format from '../lib/format';
import { setLocale } from '../lib/i18n/locale-store';
import { describeCandidate } from '../lib/voice';

const root = fileURLToPath(new URL('../', import.meta.url));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Code only: comments may quote Arabic or name a style. */
function code(path: string): string {
  return readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
}

const sources = ['app', 'components', 'lib'].flatMap((d) =>
  files(join(root, d)),
);

// Arabic that is data or already chosen by language, not interface copy.
const ARABIC_OK = new Set([
  'lib/i18n/catalog-ar.ts',
  'lib/i18n/catalog-en.ts', // the name of the Arabic language, on its button
  'lib/hijri.ts', // month names for both languages
  'lib/sound-credits.ts', // the recorded phrases themselves
  'lib/asr/mock.ts', // spoken test sentence
  'lib/local/days.ts', // stored exemption label, never shown
]);

afterEach(() => setLocale('ar'));

test('no interface text is hard-coded in Arabic', () => {
  const hits = sources
    .map((path) => relative(root, path))
    .filter((rel) => !ARABIC_OK.has(rel))
    .filter((rel) => /[\u0600-\u06ff]/.test(code(join(root, rel))));
  assert.deepEqual(hits, []);
});

test('text direction comes from lib/rtl, not from fixed sides', () => {
  const fixed =
    /textAlign(: '|=")(right|left)|writingDirection: 'rtl'|'row-reverse'|\bdirection: 'rtl',/;
  const hits = sources
    .map((path) => relative(root, path))
    .filter((rel) => rel !== 'lib/rtl.ts')
    .filter((rel) => fixed.test(code(join(root, rel))));
  assert.deepEqual(hits, []);
});

const act = (name: string, value: unknown) =>
  ({ act: name, value, spans: [[0, 4]] }) as unknown as RecapCandidate;

const voiceCases: [string, unknown, string, string][] = [
  ['fard.fajr', 'jamaah', 'الفجر جماعة', 'Fajr in jama’ah'],
  ['fard.asr', 'missed', 'العصر فائتة', 'Asr missed'],
  ['sunnah.duha', true, 'صلاة الضحى', 'Duha prayer'],
  ['postPrayerAdhkar.isha', true, 'أذكار العشاء', 'Adhkar after Isha'],
  ['adhkar.morning', true, 'أذكار الصباح', 'Morning adhkar'],
  ['night.witr', 'planned', 'الوتر', 'Witr'],
  ['quran.pages', 3, 'قرآن · 3 صفحات', 'Qur’an · 3 pages'],
  ['quran.kahf', true, 'سورة الكهف', 'Surah Al-Kahf'],
  ['fasting.voluntary', 'planned', 'صيام نافلة', 'Voluntary fast'],
  ['misc.tasbih', true, 'التسبيح', 'Tasbih'],
];

test('acts heard by voice are named in the chosen language', () => {
  for (const [name, value, ar, en] of voiceCases) {
    setLocale('ar');
    assert.equal(describeCandidate(act(name, value), 'test').title, ar);
    setLocale('en');
    assert.equal(describeCandidate(act(name, value), 'test').title, en);
  }
});

test('dates and counts follow the language, always in digits 0-9', () => {
  const day = '2026-12-22';
  assert.equal(format.weekday(day), 'الثلاثاء');
  assert.equal(format.shortWeekday(day), 'ثلاثاء');
  assert.equal(format.gregorian(day), '22 ديسمبر 2026');
  assert.deepEqual([1, 2, 3, 11].map(copy.daysCount), [
    'يوم واحد',
    'يومان',
    '3 أيام',
    '11 يومًا',
  ]);
  assert.equal(format.progressLabel(1, 4), '1 من 4 · 25%');
  setLocale('en');
  assert.equal(format.weekday(day), 'Tuesday');
  assert.equal(format.shortWeekday(day), 'Tue');
  assert.equal(format.gregorian(day), '22 December 2026');
  assert.equal(
    format.dateRange('2026-12-20', day),
    '20 December – 22 December 2026',
  );
  assert.deepEqual([1, 2].map(copy.daysCount), ['1 day', '2 days']);
  assert.deepEqual([1, 2].map(copy.pagesCount), ['1 page', '2 pages']);
  assert.equal(format.progressLabel(1, 4), '1 of 4 · 25%');
});

test('every level and garden stage has a name in both languages', () => {
  for (const s of JOURNEY_STAGES) {
    setLocale('ar');
    assert.equal(copy.journeyStages[s.id], s.nameAr);
    setLocale('en');
    assert.match(copy.journeyStages[s.id], /^[A-Z][a-z ]+$/i);
  }
  for (const s of GARDEN_STAGES) {
    setLocale('ar');
    assert.equal(copy.gardenStageNames[s.id], s.nameAr);
    setLocale('en');
    assert.match(copy.gardenStageNames[s.id], /^[A-Z][a-z ]+$/i);
  }
});
