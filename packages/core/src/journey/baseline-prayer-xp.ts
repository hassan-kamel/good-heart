/** Ledger source_key for exempt-day Prayer baseline XP. */
export const BASELINE_PRAYER_SOURCE_KEY = 'prayer:baseline' as const;

/** Daily Prayer track maximum (soft-cap input). */
export const PRAYER_TRACK_DAILY_MAX = 72 as const;

export type PrayerXpHistoryDay = {
  date: string; // YYYY-MM-DD
  prayerXp: number;
  exempt: boolean;
};

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
}

function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(iso: string, delta: number): string {
  const date = parseIsoDate(iso);
  date.setUTCDate(date.getUTCDate() + delta);
  return formatIsoDate(date);
}

/**
 * Trailing 28-day average Prayer XP over non-exempt days, capped at 72.
 * Window is [asOf − 27, asOf] inclusive (28 days). Returns 0 if no samples.
 */
export function baselinePrayerXp(
  history: PrayerXpHistoryDay[],
  asOf: string,
): number {
  const start = addDays(asOf, -27);
  const byDate = new Map(history.map((h) => [h.date, h]));

  const samples: number[] = [];
  for (let i = 0; i < 28; i++) {
    const date = addDays(start, i);
    const day = byDate.get(date);
    if (!day || day.exempt) continue;
    samples.push(day.prayerXp);
  }

  if (samples.length === 0) return 0;
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
  return Math.min(PRAYER_TRACK_DAILY_MAX, avg);
}

export function baselinePrayerLedgerEntry(
  history: PrayerXpHistoryDay[],
  asOf: string,
): {
  track: 'prayer';
  sourceKey: typeof BASELINE_PRAYER_SOURCE_KEY;
  amount: number;
} {
  return {
    track: 'prayer',
    sourceKey: BASELINE_PRAYER_SOURCE_KEY,
    amount: baselinePrayerXp(history, asOf),
  };
}
