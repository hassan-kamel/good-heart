import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { speechRecognitionLang } from '../lib/asr/locale';
import { createMockAsr } from '../lib/asr/mock';
import { createNativeAsr, type SpeechModule } from '../lib/asr/native';
import { setLocale } from '../lib/i18n/locale-store';

type Listener = (payload: Record<string, unknown>) => void;

function fakeSpeech(options: {
  available?: boolean;
  onDevice?: boolean;
  granted?: boolean;
}) {
  const listeners = new Map<string, Listener[]>();
  const starts: Parameters<SpeechModule['start']>[0][] = [];
  const mod: SpeechModule = {
    isRecognitionAvailable: () => options.available ?? true,
    supportsOnDeviceRecognition: () => options.onDevice ?? true,
    requestPermissionsAsync: async () => ({ granted: options.granted ?? true }),
    start: (opts) => {
      starts.push(opts);
    },
    stop: () => undefined,
    abort: () => undefined,
    addListener: (event, listener) => {
      listeners.set(event, [...(listeners.get(event) ?? []), listener]);
      return { remove: () => undefined };
    },
  };
  const emit = (event: string, payload: Record<string, unknown>) => {
    for (const l of listeners.get(event) ?? []) l(payload);
  };
  return { mod, starts, emit };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('on-device voice only', () => {
  test('speechRecognitionLang is Arabic-first and EN when locale is English', () => {
    setLocale('ar');
    assert.equal(speechRecognitionLang(), 'ar-SA');
    setLocale('en');
    assert.equal(speechRecognitionLang(), 'en-US');
    assert.equal(speechRecognitionLang('ar'), 'ar-SA');
    setLocale('ar');
  });

  test('mock port is available and emits its transcript', async () => {
    const port = createMockAsr('fixture');
    assert.equal(port.available(), true);
    const heard = await new Promise<string>((resolve, reject) => {
      port.start({
        onText: resolve,
        onEnd: () => undefined,
        onError: (c) => reject(new Error(c)),
      });
    });
    assert.equal(heard, 'fixture');
  });

  test('no on-device support means unavailable', () => {
    const { mod, starts } = fakeSpeech({ onDevice: false });
    const port = createNativeAsr(mod);
    assert.equal(port.available(), false);
    const session = port.start({
      onText: () => undefined,
      onEnd: () => undefined,
      onError: () => undefined,
    });
    assert.equal(session, null);
    assert.equal(starts.length, 0);
  });

  test('no speech module means unavailable', () => {
    assert.equal(createNativeAsr(null).available(), false);
  });

  test('start always passes requiresOnDeviceRecognition: true', async () => {
    const { mod, starts, emit } = fakeSpeech({});
    const port = createNativeAsr(mod);
    assert.equal(port.available(), true);
    assert.equal(port.provider, 'native-on-device');
    const heard: string[] = [];
    port.start({
      onText: (t) => heard.push(t),
      onEnd: () => undefined,
      onError: () => undefined,
    });
    await flush();
    assert.equal(starts.length, 1);
    assert.equal(starts[0]?.requiresOnDeviceRecognition, true);
    emit('result', { isFinal: true, results: [{ transcript: 'صليت العصر' }] });
    assert.deepEqual(heard, ['صليت العصر']);
  });

  test('mic denied surfaces not-allowed and never starts', async () => {
    const { mod, starts } = fakeSpeech({ granted: false });
    const port = createNativeAsr(mod);
    const code = await new Promise<string>((resolve) => {
      port.start({
        onText: () => undefined,
        onEnd: () => undefined,
        onError: resolve,
      });
    });
    assert.equal(code, 'not-allowed');
    assert.equal(starts.length, 0);
  });

  test('a port has no consent path', () => {
    const port = createNativeAsr(fakeSpeech({}).mod);
    assert.equal('needsConsent' in port, false);
  });
});
