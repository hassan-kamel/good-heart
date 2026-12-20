/**
 * Pluggable on-device ASR ports (plans/09-voice-and-extraction.md).
 *
 * Audio never leaves the app through Sidq APIs. Implementations may still
 * use an OS engine that processes audio on-device or (with consent) in the
 * vendor cloud - that is disclosed via `needsConsent`.
 */

export type AsrHandlers = {
  /** Full transcript so far (final text plus the live partial). */
  onText: (text: string) => void;
  onEnd: () => void;
  onError: (code: string) => void;
};

export type AsrSession = {
  stop: () => void;
};

/**
 * Streaming recognition for live transcript display (quick check + evening
 * recap). File-based / one-shot recognition can wrap the same handlers.
 */
export type StreamingAsrPort = {
  /** True when this port can start a recognition session. */
  available(): boolean;
  /** True when recognition may leave the device (needs explicit consent). */
  needsConsent(): boolean;
  /** Stable id for debugging / optional transcript provider field. */
  readonly provider: string;
  start(handlers: AsrHandlers): AsrSession | null;
};
