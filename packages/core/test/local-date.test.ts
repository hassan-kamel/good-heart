import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '../src/index.js';
import {
  daysBetweenInclusive,
  isDateLocked,
  isFutureDate,
  isValidCivilDate,
  localDateString,
} from '../src/days/local-date.js';

test('localDateString formats Cairo civil date', () => {
  // 2026-12-04 01:00 UTC is still 2026-12-04 in Africa/Cairo (UTC+2).
  const d = new Date('2026-12-04T01:00:00Z');
  assert.equal(localDateString(d, 'Africa/Cairo'), '2026-12-04');
});

test('isDateLocked only for past civil dates', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  assert.equal(isDateLocked('2026-12-03', 'UTC', now), true);
  assert.equal(isDateLocked('2026-12-04', 'UTC', now), false);
  assert.equal(isDateLocked('2026-12-10', 'UTC', now), false);
});

test('isFutureDate only for dates after today', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  assert.equal(isFutureDate('2026-12-10', 'UTC', now), true);
  assert.equal(isFutureDate('2026-12-04', 'UTC', now), false);
  assert.equal(isFutureDate('2026-12-03', 'UTC', now), false);
});

test('isValidCivilDate rejects garbage and non-calendar days', () => {
  assert.equal(isValidCivilDate('2026-12-04'), true);
  assert.equal(isValidCivilDate('notadate'), false);
  assert.equal(isValidCivilDate('2026-13-40'), false);
  assert.equal(isValidCivilDate('2026-02-30'), false);
});

test('addDays and daysBetweenInclusive step civil dates', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(daysBetweenInclusive('2026-12-01', '2026-12-03'), 3);
});
