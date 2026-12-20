import { hijriParts, type Locale } from '@good-heart/core';

/**
 * Hijri date labels for display. The calendar itself (Umm al-Qura through
 * `Intl`, tabular fallback) lives in @good-heart/core so badges and the API use
 * the same conversion. Display only: day boundaries and scoring stay on the
 * Gregorian date key.
 */
export {
  hijriParts,
  isWhiteDay,
  tabularHijri,
  type HijriParts,
} from '@good-heart/core';

const MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
] as const;

const MONTHS_EN = [
  'Muharram',
  'Safar',
  'Rabi al-Awwal',
  'Rabi al-Akhir',
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qa'dah",
  'Dhu al-Hijjah',
] as const;

export function hijriMonthName(month: number, locale: Locale): string {
  const list = locale === 'en' ? MONTHS_EN : MONTHS_AR;
  return list[(month - 1 + 12) % 12] ?? '';
}

/** «24 جمادى الآخرة 1448 هـ» */
export function hijriLong(dateKey: string, locale: Locale): string {
  const h = hijriParts(dateKey);
  const suffix = locale === 'en' ? 'AH' : 'هـ';
  return `${h.day} ${hijriMonthName(h.month, locale)} ${h.year} ${suffix}`;
}

/** «24 جمادى الآخرة» for compact places (week strips, list rows). */
export function hijriDayMonth(dateKey: string, locale: Locale): string {
  const h = hijriParts(dateKey);
  return `${h.day} ${hijriMonthName(h.month, locale)}`;
}
