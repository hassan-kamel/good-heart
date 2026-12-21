import { createMockAsr, MOCK_ASR_FIXTURE } from './mock';
import { createNativeAsr } from './native';
import type { StreamingAsrPort } from './types';

export type { AsrHandlers, AsrSession, StreamingAsrPort } from './types';
export { createMockAsr, MOCK_ASR_FIXTURE } from './mock';
export { createNativeAsr } from './native';
export { speechRecognitionLang } from './locale';

/**
 * Mock when `EXPO_PUBLIC_VOICE_ASR=mock` (tests / no-mic demos), otherwise
 * on-device native recognition. Manual logging stays first-class when the
 * port is unavailable or mic permission is denied.
 */
export function createAsrPort(
  override?: StreamingAsrPort | 'mock' | 'native',
): StreamingAsrPort {
  if (override && typeof override === 'object') return override;
  const mode =
    override ??
    (process.env.EXPO_PUBLIC_VOICE_ASR === 'mock' ? 'mock' : 'native');
  if (mode === 'mock') return createMockAsr();
  return createNativeAsr();
}

/**
 * True when this phone can recognize the app language without a network.
 * Asked again on each call, so a newly installed language turns voice on.
 */
export function voiceAvailable(): Promise<boolean> {
  return defaultAsrPort.ready();
}

/** Default app port (resolved once; override via createAsrPort for tests). */
export const defaultAsrPort: StreamingAsrPort = createAsrPort();

/** Re-export fixture for demos that type the M1 sample without starting ASR. */
export const DEV_VOICE_SAMPLE = MOCK_ASR_FIXTURE;
