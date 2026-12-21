import type { PrayerTimesResponse } from '@good-heart/core';

const STORAGE_KEY = 'goodheart.prayer-times.v1';

export type PrayerTimesCacheFile = {
  /** Newest first is not required; keyed lookup uses date+coords. */
  entries: PrayerTimesResponse[];
};

function readFile(): PrayerTimesCacheFile {
  if (typeof localStorage === 'undefined') return { entries: [] };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { entries: [] };
    const parsed = JSON.parse(raw) as PrayerTimesCacheFile;
    return Array.isArray(parsed.entries) ? parsed : { entries: [] };
  } catch {
    return { entries: [] };
  }
}

function writeFile(file: PrayerTimesCacheFile): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(file));
  } catch {
    // Cache is best-effort.
  }
}

function entryKey(date: string, lat: number, lng: number): string {
  return `${date}:${lat}:${lng}`;
}

export function readCachedPrayerTimes(
  date: string,
  lat: number,
  lng: number,
): PrayerTimesResponse | null {
  const key = entryKey(date, lat, lng);
  const hit = readFile().entries.find(
    (row) => entryKey(row.date, row.lat, row.lng) === key,
  );
  return hit ?? null;
}

/** Prefer any cached row for the civil date when coords changed offline. */
export function readCachedPrayerTimesForDate(
  date: string,
): PrayerTimesResponse | null {
  return readFile().entries.find((row) => row.date === date) ?? null;
}

export function writeCachedPrayerTimes(value: PrayerTimesResponse): void {
  const file = readFile();
  const key = entryKey(value.date, value.lat, value.lng);
  const next = [
    value,
    ...file.entries.filter(
      (row) => entryKey(row.date, row.lat, row.lng) !== key,
    ),
  ].slice(0, 14);
  writeFile({ entries: next });
}
