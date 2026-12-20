import { z } from 'zod';
import { FARD_KEYS, type FardKey } from '../scoring/config.js';

/** Default coords when device location is unavailable (Cairo). */
export const DEFAULT_PRAYER_LOCATION = {
  lat: 30.0444,
  lng: 31.2357,
  label: 'Cairo',
} as const;

/** Egyptian General Authority of Survey - Aladhan method id 5. */
export const PRAYER_CALCULATION_METHOD = 5 as const;

export const prayerTimingsSchema = z.object({
  fajr: z.string(),
  sunrise: z.string(),
  dhuhr: z.string(),
  asr: z.string(),
  maghrib: z.string(),
  isha: z.string(),
});

export type PrayerTimings = z.infer<typeof prayerTimingsSchema>;

export const prayerTimesResponseSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lat: z.number(),
  lng: z.number(),
  timezone: z.string(),
  method: z.number().int(),
  source: z.enum(['live', 'cache', 'fallback']),
  locationSource: z.enum(['device', 'default', 'cached']),
  timings: prayerTimingsSchema,
});

export type PrayerTimesResponse = z.infer<typeof prayerTimesResponseSchema>;

/** Fard keys that map 1:1 onto prayer timings (sunrise is informational only). */
export const PRAYER_TIME_FARD_KEYS = FARD_KEYS;

export type PrayerTimeFardKey = FardKey;

export function roundCoord(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
