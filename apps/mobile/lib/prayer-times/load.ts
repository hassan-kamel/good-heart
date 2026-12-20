import type { PrayerTimesResponse } from '@good-heart/core';
import { fetchPrayerTimes } from '../api';
import { readCachedPrayerTimes, writeCachedPrayerTimes } from './cache';
import { computedPrayerTimes } from './compute';
import type { ResolvedLocation } from './location';

/**
 * Times for one place and day, computed on the device first: instant, offline
 * and the same convention as the API. Used while the API answers or when it
 * cannot.
 */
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

/** Live times from the API, cached; falls back to the local result. Never throws. */
export async function loadPrayerTimes(
  date: string,
  location: ResolvedLocation,
): Promise<PrayerTimesResponse> {
  try {
    const live = await fetchPrayerTimes({
      lat: location.lat,
      lng: location.lng,
      date,
    });
    // The API's own fallback is a fixed Cairo table: the device does better.
    if (live.source === 'fallback') return localPrayerTimes(date, location);
    const normalized: PrayerTimesResponse = {
      ...live,
      locationSource: location.locationSource,
    };
    writeCachedPrayerTimes(normalized);
    return normalized;
  } catch {
    return localPrayerTimes(date, location);
  }
}
