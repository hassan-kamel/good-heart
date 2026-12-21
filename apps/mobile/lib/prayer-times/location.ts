import { DEFAULT_PRAYER_LOCATION, roundCoord } from '@good-heart/core';
import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type ResolvedLocation = {
  lat: number;
  lng: number;
  /** City (or region) name when the OS could reverse-geocode it. */
  label?: string;
  locationSource: 'device' | 'default' | 'cached';
};

export type LocationPermission = 'granted' | 'denied' | 'undetermined';

const STORAGE_KEY = 'goodheart.prayer-location.v1';

type SyncStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

/** localStorage on web; SecureStore's synchronous API on native. */
function store(): SyncStore | null {
  if (typeof localStorage !== 'undefined') return localStorage;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const secure = require('expo-secure-store') as SyncStore;
    return typeof secure.getItem === 'function' ? secure : null;
  } catch {
    return null;
  }
}

export const DEFAULT_LOCATION: ResolvedLocation = {
  lat: DEFAULT_PRAYER_LOCATION.lat,
  lng: DEFAULT_PRAYER_LOCATION.lng,
  locationSource: 'default',
};

/** Last device fix, so the card opens on the right city before GPS answers. */
export function readLastLocation(): ResolvedLocation | null {
  try {
    const raw = store()?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ResolvedLocation>;
    if (!Number.isFinite(parsed.lat) || !Number.isFinite(parsed.lng)) {
      return null;
    }
    return {
      lat: parsed.lat as number,
      lng: parsed.lng as number,
      ...(parsed.label ? { label: parsed.label } : {}),
      locationSource: 'cached',
    };
  } catch {
    return null;
  }
}

function saveLastLocation(location: ResolvedLocation): void {
  try {
    store()?.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lat: location.lat,
        lng: location.lng,
        label: location.label,
      }),
    );
  } catch {
    // Best-effort.
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

export async function locationPermission(): Promise<LocationPermission> {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === 'granted'
      ? 'granted'
      : status === 'denied'
        ? 'denied'
        : 'undetermined';
  } catch {
    return 'undetermined';
  }
}

/**
 * Device coordinates for prayer times, rounded to ~1 km (enough for prayer
 * times, and coarse enough to stay private). Asks for permission only when
 * `ask` is set. Never throws: returns null when no fix is available.
 */
export async function resolveDeviceLocation({
  ask,
}: {
  ask: boolean;
}): Promise<ResolvedLocation | null> {
  try {
    let { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted' && ask) {
      ({ status } = await Location.requestForegroundPermissionsAsync());
    }
    if (status !== 'granted') return null;

    const recent =
      Platform.OS === 'web'
        ? null
        : await Location.getLastKnownPositionAsync({
            maxAge: 30 * 60 * 1000,
          }).catch(() => null);
    const position =
      recent ??
      (await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Low,
        }),
        15000,
      ));
    if (!position) return null;

    const lat = roundCoord(position.coords.latitude);
    const lng = roundCoord(position.coords.longitude);
    // No city name: naming a place means asking Apple's or Google's
    // geocoding servers, and the coordinates must not leave the phone.
    const resolved: ResolvedLocation = { lat, lng, locationSource: 'device' };
    saveLastLocation(resolved);
    return resolved;
  } catch {
    return null;
  }
}
