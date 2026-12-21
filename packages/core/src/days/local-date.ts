/** Format a Date as YYYY-MM-DD in an IANA time zone. */
export function localDateString(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True when `date` (YYYY-MM-DD) is before today's local civil date in `timeZone`. */
export function isDateLocked(
  date: string,
  timeZone: string,
  now: Date = new Date(),
): boolean {
  const today = localDateString(now, timeZone);
  return date < today;
}

/** True when `date` is after today's local civil date in `timeZone`. */
export function isFutureDate(
  date: string,
  timeZone: string,
  now: Date = new Date(),
): boolean {
  const today = localDateString(now, timeZone);
  return date > today;
}

/** YYYY-MM-DD with a real calendar day (rejects `2026-13-40`). */
export function isValidCivilDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === date;
}

export function daysBetweenInclusive(start: string, end: string): number {
  const a = Date.parse(`${start}T00:00:00Z`);
  const b = Date.parse(`${end}T00:00:00Z`);
  return Math.floor((b - a) / 86_400_000) + 1;
}
