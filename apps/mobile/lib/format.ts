import type { Locale } from '@good-heart/core';
import { copy } from './copy';
import { getLocale } from './i18n/locale-store';

const MINUS = '−';

/** A date formatter in the chosen language; en-GB keeps day before month. */
function byLocale(options: Intl.DateTimeFormatOptions) {
  const made: Partial<Record<Locale, Intl.DateTimeFormat>> = {};
  return () => {
    const locale = getLocale();
    return (made[locale] ??= new Intl.DateTimeFormat(
      locale === 'en' ? 'en-GB' : 'ar',
      options,
    ));
  };
}

/** Signed points for chips and totals: +36, −15, 0. */
export function formatPoints(points: number): string {
  if (points > 0) return `+${points}`;
  if (points < 0) return `${MINUS}${Math.abs(points)}`;
  return '0';
}

const weekdayFormatter = byLocale({
  weekday: 'long',
  timeZone: 'UTC',
});
const longDateFormatter = byLocale({
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  numberingSystem: 'latn',
  timeZone: 'UTC',
});

function fromIsoDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** "السبت" for a civil date string (YYYY-MM-DD). */
export function weekday(date: string): string {
  return weekdayFormatter().format(fromIsoDate(date));
}

/** "السبت · 5 سبتمبر 2026" for a civil date string (YYYY-MM-DD). */
export function longDate(date: string): string {
  const d = fromIsoDate(date);
  return `${weekdayFormatter().format(d)} · ${longDateFormatter().format(d)}`;
}

/** "4 ديسمبر 2026": the Gregorian line under the Hijri date. */
export function gregorian(date: string): string {
  return longDateFormatter().format(fromIsoDate(date));
}

const monthYearFormatter = byLocale({
  month: 'long',
  year: 'numeric',
  numberingSystem: 'latn',
  timeZone: 'UTC',
});
const dayMonthFormatter = byLocale({
  day: 'numeric',
  month: 'long',
  numberingSystem: 'latn',
  timeZone: 'UTC',
});
const monthFormatter = byLocale({
  month: 'long',
  timeZone: 'UTC',
});
const groupFormatter = new Intl.NumberFormat('en-US');

/** "يونيو 2026" for a date or ISO timestamp. */
export function monthYear(value: string): string {
  return monthYearFormatter().format(
    new Date(value.length === 10 ? `${value}T00:00:00Z` : value),
  );
}

/** "5 سبتمبر" for a civil date. */
export function dayMonth(date: string): string {
  return dayMonthFormatter().format(fromIsoDate(date));
}

/** "أغسطس" for a civil date. */
export function monthName(date: string): string {
  return monthFormatter().format(fromIsoDate(date));
}

/** "30 أغسطس – 5 سبتمبر 2026". */
export function dateRange(from: string, to: string): string {
  const year = to.slice(0, 4);
  return `${dayMonth(from)} – ${dayMonth(to)} ${year}`;
}

/** "4,916": Western digits with grouping, as in the handoff. */
export function groupedNumber(value: number): string {
  const text = groupFormatter.format(Math.abs(value));
  return value < 0 ? `${MINUS}${text}` : text;
}

/** "1 من 4 · 25%": RTL-safe progress label (no slash between digits). */
export function progressLabel(current: number, target: number): string {
  const percent = target > 0 ? Math.round((current / target) * 100) : 0;
  return `${copy.countOf(current, target)} · ${percent}%`;
}

/** Shift a civil date by whole days. */
export function addDaysIso(date: string, delta: number): string {
  return new Date(fromIsoDate(date).getTime() + delta * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** First day of the month containing `date`, shifted by `delta` months. */
export function addMonthsIso(date: string, delta: number): string {
  const d = fromIsoDate(date);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + delta;
  const yy = y + Math.floor(m / 12);
  const mm = ((m % 12) + 12) % 12;
  return `${yy}-${String(mm + 1).padStart(2, '0')}-01`;
}

/**
 * History period anchor for `GET /history?date=`. Previous/next relative to
 * the loaded window (`from`/`to`); returns null when next would pass `today`.
 */
export function shiftHistoryAnchor(
  granularity: 'daily' | 'weekly' | 'monthly' | 'yearly',
  from: string,
  to: string,
  today: string,
  direction: -1 | 1,
): string | null {
  let next: string;
  switch (granularity) {
    case 'daily':
      next = addDaysIso(from, direction);
      break;
    case 'weekly':
      next = addDaysIso(from, direction * 7);
      break;
    case 'monthly':
      next = addMonthsIso(from, direction);
      break;
    case 'yearly': {
      const y = Number(from.slice(0, 4)) + direction;
      next = `${y}-01-01`;
      break;
    }
  }
  if (direction > 0) {
    if (next > today) return null;
    // Already viewing the period that contains today.
    if (from <= today && to >= today) return null;
  }
  return next;
}

/** "فجر" for «الفجر»: drops the Arabic article where space is tight. */
export function withoutArticle(name: string): string {
  return name.replace(/^\u0627\u0644/, '');
}

/** "أحد" style short weekday for a civil date. */
export function shortWeekday(date: string): string {
  const name = weekday(date);
  return getLocale() === 'en' ? name.slice(0, 3) : withoutArticle(name);
}

/** "2026-12-22 01:30": a saved-at moment in the person's zone, Latin digits. */
export function savedAtLabel(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    numberingSystem: 'latn',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}
