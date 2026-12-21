import type { StreamingAsrPort } from './types';
import { speechRecognitionLang } from './locale';

type PermissionResult = { granted: boolean };

export type SpeechModule = {
  isRecognitionAvailable: () => boolean;
  supportsOnDeviceRecognition: () => boolean;
  requestPermissionsAsync: () => Promise<PermissionResult>;
  getSupportedLocales: (options: object) => Promise<{
    locales: string[];
    installedLocales: string[];
  }>;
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

export type PlatformInfo = { os: string; version: number };

function loadPlatform(): PlatformInfo {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Platform } = require('react-native') as {
      Platform: { OS: string; Version: number | string };
    };
    return { os: Platform.OS, version: Number(Platform.Version) || 0 };
  } catch {
    return { os: 'unknown', version: 0 };
  }
}

/** Same language: 'ar-SA', 'ar_EG' and 'ar' all match 'ar'. */
function languageOf(locale: string): string {
  return locale.toLowerCase().split(/[-_]/)[0] ?? '';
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
  platform: PlatformInfo = loadPlatform(),
): StreamingAsrPort {
  // The installed on-device locale for the app language; null means no voice.
  let installed: string | null = null;

  const check = async (): Promise<boolean> => {
    installed = null;
    if (!mod || !recognitionReady(mod) || !onDeviceSupported(mod)) return false;
    // Android only builds the on-device recognizer from API 33; below that
    // the library falls back to the default, usually online, recognizer.
    if (platform.os === 'android' && platform.version < 33) return false;
    try {
      const { installedLocales } = await mod.getSupportedLocales({});
      const want = languageOf(speechRecognitionLang());
      installed = installedLocales.find((l) => languageOf(l) === want) ?? null;
    } catch {
      installed = null;
    }
    return installed !== null;
  };

  return {
    provider: 'native-on-device',
    ready: check,
    available: () => installed !== null,
    start(handlers) {
      const lang = installed;
      if (!mod || !lang) return null;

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
            lang,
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
