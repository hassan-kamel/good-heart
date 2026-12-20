import { Platform } from 'react-native';
import { speechRecognitionLang } from './locale';
import type { StreamingAsrPort } from './types';

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Browser SpeechRecognition. May process audio in the vendor cloud, so
 * callers must ask for consent first (`needsConsent` is true).
 */
export function createWebAsr(): StreamingAsrPort {
  return {
    provider: 'web-speech',
    available: () => ctor() !== null,
    needsConsent: () => true,
    start(handlers) {
      const Ctor = ctor();
      if (!Ctor) return null;
      const rec = new Ctor();
      rec.lang = speechRecognitionLang();
      rec.continuous = true;
      rec.interimResults = true;
      let finalText = '';
      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (!result) continue;
          if (result.isFinal) finalText += `${result[0].transcript} `;
          else interim += result[0].transcript;
        }
        handlers.onText(`${finalText}${interim}`.trim());
      };
      rec.onerror = (event) => handlers.onError(event.error ?? 'unknown');
      rec.onend = () => handlers.onEnd();
      try {
        rec.start();
      } catch {
        return null;
      }
      return { stop: () => rec.stop() };
    },
  };
}
