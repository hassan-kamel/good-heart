import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { PrayerTimesResponse } from '@good-heart/core';
import {
  readCachedPrayerTimes,
  readCachedPrayerTimesForDate,
  writeCachedPrayerTimes,
} from '../lib/prayer-times/cache';

const sample: PrayerTimesResponse = {
  date: '2026-12-04',
  lat: 30.04,
  lng: 31.24,
  timezone: 'Africa/Cairo',
  method: 5,
  source: 'live',
  locationSource: 'default',
  timings: {
    fajr: '05:12',
    sunrise: '06:40',
    dhuhr: '11:52',
    asr: '14:55',
    maghrib: '17:04',
    isha: '18:34',
  },
};

describe('prayer times local cache', () => {
  test('round-trips by date and coords', () => {
    const store = new Map<string, string>();
    const original = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => store.clear(),
        key: () => null,
        get length() {
          return store.size;
        },
      },
    });
    try {
      writeCachedPrayerTimes(sample);
      const hit = readCachedPrayerTimes('2026-12-04', 30.04, 31.24);
      assert.equal(hit?.timings.fajr, '05:12');
      assert.equal(
        readCachedPrayerTimesForDate('2026-12-04')?.timings.isha,
        '18:34',
      );
      assert.equal(readCachedPrayerTimes('2026-12-05', 30.04, 31.24), null);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: original,
      });
    }
  });
});
