import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { directionOf, type Locale } from '@good-heart/core';
import { catalogAr, type CopyCatalog } from './catalog-ar';
import { catalogEn } from './catalog-en';
import {
  getLocale,
  hydrateLocale,
  setLocale as writeLocale,
  subscribeLocale,
} from './locale-store';
import { syncNativeDirection } from './native-direction';

type LocaleContextValue = {
  locale: Locale;
  direction: 'rtl' | 'ltr';
  copy: CopyCatalog;
  setLocale: (locale: Locale) => { needsRestart: boolean };
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

function catalogFor(locale: Locale): CopyCatalog {
  return locale === 'en' ? catalogEn : catalogAr;
}

/** Call once at root so the first paint uses stored/device locale. */
hydrateLocale();

export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocale,
    () => 'ar' as Locale,
  );
  const setLocale = useCallback((next: Locale) => {
    writeLocale(next);
    return { needsRestart: syncNativeDirection(next) };
  }, []);
  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      direction: directionOf(locale),
      copy: catalogFor(locale),
      setLocale,
    }),
    [locale, setLocale],
  );
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    // Safe fallback for modules rendered outside the provider (tests / early boot).
    const locale = getLocale();
    return {
      locale,
      direction: directionOf(locale),
      copy: catalogFor(locale),
      setLocale: (next) => {
        writeLocale(next);
        return { needsRestart: syncNativeDirection(next) };
      },
    };
  }
  return ctx;
}

export function useCopy(): CopyCatalog {
  return useLocale().copy;
}
