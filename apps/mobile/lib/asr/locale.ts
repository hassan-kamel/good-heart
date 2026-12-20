import { getLocale } from '../i18n/locale-store';

/**
 * BCP-47 tag for the platform recognizer. Arabic-first product default is
 * `ar-SA`; English UI uses `en-US` when the OS supports it.
 */
export function speechRecognitionLang(
  locale: ReturnType<typeof getLocale> = getLocale(),
): string {
  return locale === 'en' ? 'en-US' : 'ar-SA';
}
