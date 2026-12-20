import type { PrayerTimesResponse } from '@good-heart/core';
import { readCachedPrayerTimes } from './cache';
import { computedPrayerTimes } from './compute';
import type { ResolvedLocation } from './location';

/** Times for one place and day, computed on the device: instant and offline. */
export function localPrayerTimes(
  date: string,
  location: ResolvedLocation,
): PrayerTimesResponse {
  const cached = readCachedPrayerTimes(date, location.lat, location.lng);
  if (cached) {
    return {
      ...cached,
      source: 'cache',
      locationSource: location.locationSource,
    };
  }
  return computedPrayerTimes(
    date,
    location.lat,
    location.lng,
    location.locationSource,
  );
}

/** The same times as `localPrayerTimes`, behind the async shape callers use. Never throws. */
export async function loadPrayerTimes(
  date: string,
  location: ResolvedLocation,
): Promise<PrayerTimesResponse> {
  return localPrayerTimes(date, location);
}
