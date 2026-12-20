import { Platform } from 'react-native';
import { createMockAsr, MOCK_ASR_FIXTURE } from './mock';
import { createNativeAsr } from './native';
import { createWebAsr } from './web';
import type { StreamingAsrPort } from './types';

export type { AsrHandlers, AsrSession, StreamingAsrPort } from './types';
export { createMockAsr, MOCK_ASR_FIXTURE } from './mock';
export { createNativeAsr } from './native';
export { createNativeAsrForTest } from './native-test-double';
export { createWebAsr } from './web';
export { speechRecognitionLang } from './locale';

/**
 * Prefer mock when `EXPO_PUBLIC_VOICE_ASR=mock` (tests / no-mic demos).
 * Otherwise: web SpeechRecognition on web; native on-device / OS speech on
 * iOS/Android. Typing remains first-class when the port is unavailable or
 * mic permission is denied.
 */
export function createAsrPort(
  override?: StreamingAsrPort | 'mock' | 'web' | 'native',
): StreamingAsrPort {
  if (override && typeof override === 'object') return override;
  const mode =
    override ??
    (process.env.EXPO_PUBLIC_VOICE_ASR === 'mock'
      ? 'mock'
      : Platform.OS === 'web'
        ? 'web'
        : 'native');
  if (mode === 'mock') return createMockAsr();
  if (mode === 'web') return createWebAsr();
  return createNativeAsr();
}

/** Default app port (resolved once; override via createAsrPort for tests). */
export const defaultAsrPort: StreamingAsrPort = createAsrPort();

/** Re-export fixture for demos that type the M1 sample without starting ASR. */
export const DEV_VOICE_SAMPLE = MOCK_ASR_FIXTURE;
