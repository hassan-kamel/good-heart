import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { computePrayerTimings } from '../lib/prayer-times/compute';

function minutes(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

describe('on-device prayer times', () => {
  test('match Aladhan method 5 for Cairo within a minute', () => {
    // api.aladhan.com/v1/timings/06-12-2026?latitude=30.04&longitude=31.24&method=5
    const aladhan = {
      fajr: '05:05',
      sunrise: '06:37',
      dhuhr: '11:46',
      asr: '14:36',
      maghrib: '16:55',
      isha: '18:17',
    };
    const local = computePrayerTimings(
      '2026-12-06',
      30.04,
      31.24,
      'Africa/Cairo',
    );
    for (const key of Object.keys(aladhan) as (keyof typeof aladhan)[]) {
      assert.ok(
        Math.abs(minutes(local[key]) - minutes(aladhan[key])) <= 1,
        `${key}: ${local[key]} vs ${aladhan[key]}`,
      );
    }
  });

  test('follow the location: Riyadh differs from Cairo', () => {
    const cairo = computePrayerTimings(
      '2026-12-06',
      30.04,
      31.24,
      'Africa/Cairo',
    );
    const riyadh = computePrayerTimings(
      '2026-12-06',
      24.71,
      46.68,
      'Asia/Riyadh',
    );
    assert.notDeepEqual(riyadh, cairo);
  });

  test('use Latin digits in HH:mm', () => {
    const times = computePrayerTimings(
      '2026-06-21',
      21.42,
      39.83,
      'Asia/Riyadh',
    );
    for (const value of Object.values(times)) {
      assert.match(value, /^[0-2]\d:[0-5]\d$/);
    }
  });
});
