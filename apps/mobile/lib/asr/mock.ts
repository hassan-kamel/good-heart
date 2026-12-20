import type { StreamingAsrPort } from './types';

/**
 * M1 fixture from plans/09-voice-and-extraction.md. Exercises parse → tally
 * → confirm without a microphone, credentials, or network.
 */
export const MOCK_ASR_FIXTURE = 'صليت الظهر جماعة، وصليت السنن، ونسيت الأذكار';

/**
 * Dev / test recognizer: emits the fixture (or an override) as a final
 * transcript. No audio is captured and nothing is uploaded.
 */
export function createMockAsr(transcript = MOCK_ASR_FIXTURE): StreamingAsrPort {
  return {
    provider: 'mock-asr',
    available: () => true,
    needsConsent: () => false,
    start(handlers) {
      let cancelled = false;
      queueMicrotask(() => {
        if (cancelled) return;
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
