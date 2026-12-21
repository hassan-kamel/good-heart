const MINUS = '−';

/** Signed points for chips and totals: +36, −15, 0. */
export function formatPoints(points: number): string {
  if (points > 0) return `+${points}`;
  if (points < 0) return `${MINUS}${Math.abs(points)}`;
  return '0';
}

const weekdayFormatter = new Intl.DateTimeFormat('ar', {
  weekday: 'long',
  timeZone: 'UTC',
});
const longDateFormatter = new Intl.DateTimeFormat('ar', {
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
export function weekdayAr(date: string): string {
  return weekdayFormatter.format(fromIsoDate(date));
}

/** "السبت · 5 سبتمبر 2026" for a civil date string (YYYY-MM-DD). */
export function longDateAr(date: string): string {
  const d = fromIsoDate(date);
  return `${weekdayFormatter.format(d)} · ${longDateFormatter.format(d)}`;
}

/** "4 ديسمبر 2026": the Gregorian line under the Hijri date. */
export function gregorianAr(date: string): string {
  return longDateFormatter.format(fromIsoDate(date));
}

/** Arabic day count with the right plural: يوم، يومان، 3 أيام، 11 يومًا. */
export function daysAr(count: number): string {
  if (count === 0) return '0 يوم';
  if (count === 1) return 'يوم واحد';
  if (count === 2) return 'يومان';
  if (count >= 3 && count <= 10) return `${count} أيام`;
  return `${count} يومًا`;
}

/** Arabic page count: صفحة، صفحتان، 3 صفحات، 11 صفحة. */
export function pagesAr(count: number): string {
  if (count === 0) return '0 صفحة';
  if (count === 1) return 'صفحة واحدة';
  if (count === 2) return 'صفحتان';
  if (count >= 3 && count <= 10) return `${count} صفحات`;
  return `${count} صفحة`;
}

const monthYearFormatter = new Intl.DateTimeFormat('ar', {
  month: 'long',
  year: 'numeric',
  numberingSystem: 'latn',
  timeZone: 'UTC',
});
const dayMonthFormatter = new Intl.DateTimeFormat('ar', {
  day: 'numeric',
  month: 'long',
  numberingSystem: 'latn',
  timeZone: 'UTC',
});
const monthFormatter = new Intl.DateTimeFormat('ar', {
  month: 'long',
  timeZone: 'UTC',
});
const groupFormatter = new Intl.NumberFormat('en-US');

/** "يونيو 2026" for a date or ISO timestamp. */
export function monthYearAr(value: string): string {
  return monthYearFormatter.format(
    new Date(value.length === 10 ? `${value}T00:00:00Z` : value),
  );
}

/** "5 سبتمبر" for a civil date. */
export function dayMonthAr(date: string): string {
  return dayMonthFormatter.format(fromIsoDate(date));
}

/** "أغسطس" for a civil date. */
export function monthAr(date: string): string {
  return monthFormatter.format(fromIsoDate(date));
}

/** "30 أغسطس – 5 سبتمبر 2026". */
export function dateRangeAr(from: string, to: string): string {
  const year = to.slice(0, 4);
  return `${dayMonthAr(from)} – ${dayMonthAr(to)} ${year}`;
}

/** "4,916": Western digits with grouping, as in the handoff. */
export function groupedNumber(value: number): string {
  const text = groupFormatter.format(Math.abs(value));
  return value < 0 ? `${MINUS}${text}` : text;
}

/** "x من y · n%": RTL-safe progress label (no slash between digits). */
export function progressLabel(current: number, target: number): string {
  const percent = target > 0 ? Math.round((current / target) * 100) : 0;
  return `${current} من ${target} · ${percent}%`;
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

/** "أحد" style short weekday for a civil date. */
export function shortWeekdayAr(date: string): string {
  return weekdayFormatter.format(fromIsoDate(date)).replace(/^ال/, '');
}

/** The unit word after a day count: يوم، يومان، أيام، يومًا. */
export function dayUnitAr(count: number): string {
  if (count === 2) return 'يومان';
  if (count >= 3 && count <= 10) return 'أيام';
  if (count >= 11) return 'يومًا';
  return 'يوم';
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
