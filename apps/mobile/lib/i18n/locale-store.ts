import {
  DEFAULT_LOCALE,
  directionOf,
  isLocale,
  type Locale,
} from '@good-heart/core';

const STORAGE_KEY = 'goodheart.locale.v1';

type Listener = () => void;

let activeLocale: Locale = DEFAULT_LOCALE;
let hydrated = false;
const listeners = new Set<Listener>();

type SyncStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

/**
 * localStorage on web; SecureStore's synchronous API on native, so an
 * English choice survives a relaunch. Loaded lazily to keep tests runnable
 * outside Expo.
 */
function preferenceStore(): SyncStore | null {
  if (typeof localStorage !== 'undefined') return localStorage;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const secure = require('expo-secure-store') as SyncStore;
    return typeof secure.getItem === 'function' ? secure : null;
  } catch {
    return null;
  }
}

function readStored(): Locale | null {
  try {
    const raw = preferenceStore()?.getItem(STORAGE_KEY) ?? null;
    return isLocale(raw) ? raw : null;
  } catch {
    return null;
  }
}

function writeStored(locale: Locale): void {
  try {
    preferenceStore()?.setItem(STORAGE_KEY, locale);
  } catch {
    // Preference is best-effort on web/native storage.
  }
}

function applyDocumentDirection(locale: Locale): void {
  if (typeof document === 'undefined') return;
  const dir = directionOf(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = dir;
}

export function getLocale(): Locale {
  return activeLocale;
}

/**
 * Arabic is the product default on every device. English applies only after
 * the user picks it in Profile; the device language is never consulted.
 */
export function hydrateLocale(): Locale {
  if (hydrated) return activeLocale;
  activeLocale = readStored() ?? DEFAULT_LOCALE;
  hydrated = true;
  applyDocumentDirection(activeLocale);
  return activeLocale;
}

export function setLocale(next: Locale): void {
  if (next === activeLocale) return;
  activeLocale = next;
  writeStored(next);
  applyDocumentDirection(next);
  for (const listener of listeners) listener();
}

export function subscribeLocale(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
