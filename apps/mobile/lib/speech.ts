import { defaultAsrPort, type StreamingAsrPort } from './asr';

/**
 * Speech recognition facade over the pluggable ASR port
 * (plans/09-voice-and-extraction.md). Prefer importing from `./asr` for
 * tests and custom ports; this module keeps existing call sites stable.
 */
export const speech: StreamingAsrPort = defaultAsrPort;
