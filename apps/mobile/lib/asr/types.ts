/**
 * Pluggable on-device ASR ports. Audio never leaves the phone: a port is
 * available only when recognition runs on the device itself.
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
  /** Checks the device once; resolves true when sessions can start. */
  ready(): Promise<boolean>;
  /** The last `ready` answer (false until it resolves). */
  available(): boolean;
  /** Stable id for debugging / optional transcript provider field. */
  readonly provider: string;
  start(handlers: AsrHandlers): AsrSession | null;
};
