import { Platform } from 'react-native';
import * as Network from 'expo-network';

/**
 * True when the device reports a usable network. On web, also trust
 * `navigator.onLine` when Expo Network is unavailable.
 */
export async function isOnline(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    if (typeof state.isInternetReachable === 'boolean') {
      return state.isInternetReachable && state.isConnected !== false;
    }
    if (typeof state.isConnected === 'boolean') {
      return state.isConnected;
    }
  } catch {
    // Fall through to navigator / optimistic online.
  }
  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    return navigator.onLine;
  }
  // Unknown: try the write; enqueue on failure.
  return true;
}

export function subscribeOnline(
  listener: (online: boolean) => void,
): () => void {
  const sub = Network.addNetworkStateListener((state) => {
    const online =
      typeof state.isInternetReachable === 'boolean'
        ? state.isInternetReachable && state.isConnected !== false
        : state.isConnected !== false;
    listener(online);
  });
  return () => sub.remove();
}

/** Fetch / TypeError / aborted requests that should enqueue, not surface as saveFailed. */
export function isTransportError(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('network request failed') ||
    msg.includes('aborted')
  );
}
