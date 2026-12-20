import { useCallback, useEffect, useRef, useState } from 'react';
import { defaultAsrPort, type StreamingAsrPort } from './asr';
import { copy } from './copy';

/** Consent lasts for this app session (plans/09: recorded per session). */
let consentGiven = false;

/**
 * Voice capture for the quick check and the evening recap: start / stop,
 * the live transcript, a timer, and the consent gate before any OS / browser
 * cloud recognition. Where recognition is unavailable or mic permission is
 * denied, `text` is typed instead.
 *
 * Pass a custom `port` in tests (e.g. `createMockAsr()`).
 */
export function useVoiceCapture(port: StreamingAsrPort = defaultAsrPort) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [askConsent, setAskConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const session = useRef<{ stop: () => void } | null>(null);
  const base = useRef('');
  const available = port.available();

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  useEffect(() => () => session.current?.stop(), []);

  const begin = useCallback(() => {
    setError(null);
    base.current = text ? `${text} ` : '';
    const started = port.start({
      onText: (heard) => setText(`${base.current}${heard}`.trim()),
      onEnd: () => {
        session.current = null;
        setRecording(false);
      },
      onError: (code) => {
        if (code === 'aborted' || code === 'no-speech') return;
        if (code === 'not-allowed') {
          setError(copy.speechPermissionDenied);
          return;
        }
        setError(copy.speechFailed);
      },
    });
    if (!started) {
      setError(copy.speechFailed);
      return;
    }
    session.current = started;
    setRecording(true);
  }, [text, port]);

  const toggle = useCallback(() => {
    if (recording) {
      session.current?.stop();
      session.current = null;
      setRecording(false);
      return;
    }
    if (port.needsConsent() && !consentGiven) {
      setAskConsent(true);
      return;
    }
    begin();
  }, [recording, begin, port]);

  const acceptConsent = useCallback(() => {
    consentGiven = true;
    setAskConsent(false);
    begin();
  }, [begin]);

  return {
    available,
    provider: port.provider,
    text,
    setText,
    recording,
    seconds,
    error,
    askConsent,
    acceptConsent,
    declineConsent: () => setAskConsent(false),
    toggle,
  };
}

export function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
