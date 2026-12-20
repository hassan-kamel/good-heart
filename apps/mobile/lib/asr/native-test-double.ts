import type { AsrHandlers, StreamingAsrPort } from './types';

/** Test seam: exercise permission-denied → error without a device. */
export function createNativeAsrForTest(options: {
  available?: boolean;
  onDevice?: boolean;
  permissionGranted?: boolean;
  transcript?: string;
}): StreamingAsrPort {
  const available = options.available ?? true;
  const onDevice = options.onDevice ?? true;
  const permissionGranted = options.permissionGranted ?? true;
  const transcript = options.transcript ?? 'صليت الظهر جماعة';

  return {
    provider: onDevice ? 'native-on-device' : 'native-os-speech',
    available: () => available,
    needsConsent: () => available && !onDevice,
    start(handlers: AsrHandlers) {
      if (!available) return null;
      let cancelled = false;
      queueMicrotask(() => {
        if (cancelled) return;
        if (!permissionGranted) {
          handlers.onError('not-allowed');
          handlers.onEnd();
          return;
        }
        handlers.onText(transcript);
        handlers.onEnd();
      });
      return {
        stop: () => {
          cancelled = true;
        },
      };
    },
  };
}
