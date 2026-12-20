import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import {
  PRAYER_CALCULATION_METHOD,
  type PrayerTimesResponse,
  type PrayerTimings,
} from '@good-heart/core';

/** HH:mm in the given IANA zone (device zone when omitted), Latin digits. */
function hhmm(at: Date, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    numberingSystem: 'latn',
    ...(timeZone ? { timeZone } : {}),
  }).formatToParts(at);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '--';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '--';
  return `${hour}:${minute}`;
}

/**
 * Prayer times computed on the device with the same convention the API asks
 * Aladhan for (method 5, Egyptian General Authority of Survey; Shafi Asr), so
 * the card stays accurate offline or when the API is down.
 */
export function computePrayerTimings(
  date: string,
  lat: number,
  lng: number,
  timeZone?: string,
): PrayerTimings {
  const [year = 1970, month = 1, day = 1] = date.split('-').map(Number);
  // adhan reads the civil date from the Date's local Y/M/D fields.
  const civil = new Date(year, month - 1, day, 12);
  const params = CalculationMethod.Egyptian();
  params.madhab = Madhab.Shafi;
  const times = new PrayerTimes(new Coordinates(lat, lng), civil, params);
  return {
    fajr: hhmm(times.fajr, timeZone),
    sunrise: hhmm(times.sunrise, timeZone),
    dhuhr: hhmm(times.dhuhr, timeZone),
    asr: hhmm(times.asr, timeZone),
    maghrib: hhmm(times.maghrib, timeZone),
    isha: hhmm(times.isha, timeZone),
  };
}

export function computedPrayerTimes(
  date: string,
  lat: number,
  lng: number,
  locationSource: PrayerTimesResponse['locationSource'],
  timeZone?: string,
): PrayerTimesResponse {
  return {
    date,
    lat,
    lng,
    timezone:
      timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
    method: PRAYER_CALCULATION_METHOD,
    source: 'fallback',
    locationSource,
    timings: computePrayerTimings(date, lat, lng, timeZone),
  };
}
