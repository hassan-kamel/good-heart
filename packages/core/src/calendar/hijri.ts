/**
 * Hijri (Umm al-Qura) dates. `Intl` gives the official Umm al-Qura calendar
 * where the engine ships it (Node, browsers, Hermes with full ICU). Where it
 * does not, a tabular (Kuwaiti) conversion is used, which can differ from
 * Umm al-Qura by a day around month starts. Day boundaries and scoring stay
 * on the Gregorian date key; this only labels a key with its Hijri date.
 */

export type HijriParts = { day: number; month: number; year: number };

export const HIJRI_MONTH = {
  muharram: 1,
  ramadan: 9,
  shawwal: 10,
  dhulHijjah: 12,
} as const;

let intlFormatter: Intl.DateTimeFormat | null | undefined;

function umalquraFormatter(): Intl.DateTimeFormat | null {
  if (intlFormatter !== undefined) return intlFormatter;
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
    // Engines without the calendar silently fall back to Gregorian.
    const probe = partsFrom(f, new Date(Date.UTC(2026, 11, 4)));
    intlFormatter = probe && probe.year > 1400 && probe.year < 1500 ? f : null;
  } catch {
    intlFormatter = null;
  }
  return intlFormatter;
}

function partsFrom(f: Intl.DateTimeFormat, d: Date): HijriParts | null {
  const parts = f.formatToParts(d);
  const num = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? NaN);
  const out = {
    day: num('day'),
    month: num('month'),
    year: parseInt(parts.find((p) => p.type === 'year')?.value ?? '', 10),
  };
  return Number.isFinite(out.day) &&
    Number.isFinite(out.month) &&
    Number.isFinite(out.year)
    ? out
    : null;
}

/** Tabular Islamic calendar from the Julian day number. */
export function tabularHijri(y: number, m: number, d: number): HijriParts {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  const jd =
    d +
    Math.floor((153 * mm + 2) / 5) +
    365 * yy +
    Math.floor(yy / 4) -
    Math.floor(yy / 100) +
    Math.floor(yy / 400) -
    32045;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { day, month, year };
}

/** `dateKey` is the app's local YYYY-MM-DD day key. */
export function hijriParts(dateKey: string): HijriParts {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  const f = umalquraFormatter();
  const fromIntl = f ? partsFrom(f, new Date(Date.UTC(y, m - 1, d))) : null;
  return fromIntl ?? tabularHijri(y, m, d);
}

/** Days 13 to 15 of the Hijri month: الأيام البيض. */
export function isWhiteDay(dateKey: string): boolean {
  const { day } = hijriParts(dateKey);
  return day >= 13 && day <= 15;
}

/** Gregorian day key arithmetic, safe across DST (works in UTC). */
export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + days));
  const mm = String(t.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(t.getUTCDate()).padStart(2, '0');
  return `${t.getUTCFullYear()}-${mm}-${dd}`;
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  const ms = (k: string) => {
    const [y, m, d] = k.split('-').map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(b) - ms(a)) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday, for a local day key. */
export function weekdayOf(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * The Hijri night a night act belongs to. The day log closes at midnight, so
 * qiyam or witr saved on key D was prayed on the evening of D, and in Islamic
 * reckoning that evening opens the next Hijri day: the night of 21 Ramadan is
 * the evening of the 20th.
 */
export function hijriNightOf(dateKey: string): HijriParts {
  return hijriParts(addDays(dateKey, 1));
}
