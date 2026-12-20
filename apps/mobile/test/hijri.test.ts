import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { hijriLong, hijriParts, isWhiteDay, tabularHijri } from '../lib/hijri';

describe('hijri dates', () => {
  test('Umm al-Qura through Intl for a known date', () => {
    assert.deepEqual(hijriParts('2026-12-04'), {
      day: 24,
      month: 6,
      year: 1448,
    });
    assert.equal(hijriLong('2026-12-04', 'ar'), '24 جمادى الآخرة 1448 هـ');
  });

  test('tabular fallback lands within a day of Umm al-Qura', () => {
    const t = tabularHijri(2026, 12, 4);
    assert.equal(t.year, 1448);
    assert.equal(t.month, 6);
    assert.ok(Math.abs(t.day - 24) <= 1);
  });

  test('1 Ramadan 1447 and the white days', () => {
    assert.deepEqual(hijriParts('2026-02-18'), {
      day: 1,
      month: 9,
      year: 1447,
    });
    assert.equal(isWhiteDay('2026-12-04'), false);
  });
});
