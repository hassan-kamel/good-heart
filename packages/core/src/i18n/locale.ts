export const SUPPORTED_LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ar';

/** Collapse regional tags (`ar-EG`, `en_US`) to a supported base locale. */
export function normalizeLocale(input: string | null | undefined): Locale {
  if (!input) return DEFAULT_LOCALE;
  const base = input.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
  if (base === 'en') return 'en';
  if (base === 'ar') return 'ar';
  return DEFAULT_LOCALE;
}

export function directionOf(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

/** Value for the Accept-Language request header. */
export function acceptLanguageHeader(locale: Locale): string {
  return locale;
}

export function isLocale(value: unknown): value is Locale {
  return value === 'ar' || value === 'en';
}
