import { Platform } from 'react-native';
import type { StreamingAsrPort } from './types';
import { speechRecognitionLang } from './locale';

type PermissionResult = { granted: boolean };

type SpeechModule = {
  isRecognitionAvailable: () => boolean;
  supportsOnDeviceRecognition: () => boolean;
  requestPermissionsAsync: () => Promise<PermissionResult>;
  start: (options: {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    requiresOnDeviceRecognition: boolean;
    addsPunctuation?: boolean;
  }) => void;
  stop: () => void;
  abort: () => void;
  addListener: (
    event: string,
    listener: (payload: Record<string, unknown>) => void,
  ) => { remove: () => void };
};

type ResultEvent = {
  isFinal?: boolean;
  results?: Array<{ transcript?: string }>;
};

type ErrorEvent = {
  error?: string;
};

function loadModule(): SpeechModule | null {
  if (Platform.OS === 'web') return null;
  try {
    // Native module; absent in Expo Go / web bundles without a dev client.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-speech-recognition') as {
      ExpoSpeechRecognitionModule?: SpeechModule;
    };
    return mod.ExpoSpeechRecognitionModule ?? null;
  } catch {
    return null;
  }
}

function recognitionReady(mod: SpeechModule | null): boolean {
  if (!mod) return false;
  try {
    return mod.isRecognitionAvailable();
  } catch {
    return false;
  }
}

function onDeviceSupported(mod: SpeechModule | null): boolean {
  if (!mod) return false;
  try {
    return mod.supportsOnDeviceRecognition();
  } catch {
    return false;
  }
}

/**
 * Native ASR via `expo-speech-recognition` (iOS SFSpeechRecognizer /
 * Android SpeechRecognizer). Prefers on-device recognition when the OS
 * reports support; otherwise uses the OS engine and sets `needsConsent`
 * so the UI names that audio may leave the device (plans/09).
 *
 * Requires a development / prebuild binary (not Expo Go alone). When the
 * module is missing, mic permission is denied, or recognition is
 * unavailable, callers keep typing / mock as first-class paths.
 */
export function createNativeAsr(): StreamingAsrPort {
  const mod = loadModule();
  const preferOnDevice = onDeviceSupported(mod);

  return {
    provider: preferOnDevice ? 'native-on-device' : 'native-os-speech',
    available: () => recognitionReady(mod),
    needsConsent: () => recognitionReady(mod) && !onDeviceSupported(mod),
    start(handlers) {
      if (!mod || !recognitionReady(mod)) return null;

      let stopped = false;
      let ended = false;
      let finalText = '';
      const subscriptions: Array<{ remove: () => void }> = [];

      const finish = () => {
        if (ended) return;
        ended = true;
        for (const sub of subscriptions) sub.remove();
        handlers.onEnd();
      };

      const fail = (code: string) => {
        if (stopped || ended) return;
        handlers.onError(code);
        finish();
      };

      subscriptions.push(
        mod.addListener('result', (raw) => {
          if (stopped) return;
          const event = raw as ResultEvent;
          const chunk = event.results?.[0]?.transcript?.trim() ?? '';
          if (!chunk) return;
          if (event.isFinal) {
            finalText = `${finalText} ${chunk}`.trim();
            handlers.onText(finalText);
          } else {
            handlers.onText(`${finalText} ${chunk}`.trim());
          }
        }),
        mod.addListener('error', (raw) => {
          const code = (raw as ErrorEvent).error ?? 'unknown';
          if (code === 'aborted' || code === 'no-speech') {
            handlers.onError(code);
            finish();
            return;
          }
          fail(code);
        }),
        mod.addListener('end', () => {
          finish();
        }),
      );

      void (async () => {
        let granted = false;
        try {
          const permission = await mod.requestPermissionsAsync();
          granted = permission.granted;
        } catch {
          granted = false;
        }
        if (stopped || ended) return;
        if (!granted) {
          fail('not-allowed');
          return;
        }

        const useOnDevice = onDeviceSupported(mod);
        try {
          mod.start({
            lang: speechRecognitionLang(),
            interimResults: true,
            continuous: true,
            requiresOnDeviceRecognition: useOnDevice,
            addsPunctuation: useOnDevice,
          });
        } catch {
          fail('service-not-allowed');
        }
      })();

      return {
        stop: () => {
          if (stopped) return;
          stopped = true;
          try {
            mod.stop();
          } catch {
            try {
              mod.abort();
            } catch {
              // Session already gone.
            }
          }
          finish();
        },
      };
    },
  };
}
