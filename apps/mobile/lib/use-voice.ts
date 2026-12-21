import { useCallback, useEffect, useRef, useState } from 'react';
import { defaultAsrPort, type StreamingAsrPort } from './asr';
import { copy } from './copy';

/**
 * Voice capture for the quick check and the evening recap: start / stop,
 * the live transcript and a timer, all on the device. Where recognition is
 * unavailable or mic permission is denied, `text` is typed instead.
 *
 * Pass a custom `port` in tests (e.g. `createMockAsr()`).
 */
export function useVoiceCapture(port: StreamingAsrPort = defaultAsrPort) {
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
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
    begin();
  }, [recording, begin]);

  return {
    available,
    provider: port.provider,
    text,
    setText,
    recording,
    seconds,
    error,
    toggle,
  };
}

export function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
