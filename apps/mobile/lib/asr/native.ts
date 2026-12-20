import type { StreamingAsrPort } from './types';
import { speechRecognitionLang } from './locale';

type PermissionResult = { granted: boolean };

export type SpeechModule = {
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
  try {
    // Native module; absent in Expo Go without a dev client.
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
 * Android SpeechRecognizer), on the device only. Available only when the OS
 * can recognize speech without a network; audio never leaves the phone and
 * there is no fallback to the OS cloud engine.
 *
 * Requires a development / prebuild binary (not Expo Go alone). When the
 * module is missing, on-device recognition is unsupported or mic permission
 * is denied, callers keep manual logging.
 */
export function createNativeAsr(
  mod: SpeechModule | null = loadModule(),
): StreamingAsrPort {
  const ready = () => recognitionReady(mod) && onDeviceSupported(mod);

  return {
    provider: 'native-on-device',
    available: ready,
    start(handlers) {
      if (!mod || !ready()) return null;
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

        try {
          mod.start({
            lang: speechRecognitionLang(),
            interimResults: true,
            continuous: true,
            requiresOnDeviceRecognition: true,
            addsPunctuation: true,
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
