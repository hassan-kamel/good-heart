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
  installed?: string[];
}) {
  const listeners = new Map<string, Listener[]>();
  const starts: Parameters<SpeechModule['start']>[0][] = [];
  const mod: SpeechModule = {
    isRecognitionAvailable: () => options.available ?? true,
    supportsOnDeviceRecognition: () => options.onDevice ?? true,
    requestPermissionsAsync: async () => ({ granted: options.granted ?? true }),
    getSupportedLocales: async () => ({
      locales: ['ar-SA', 'en-US'],
      installedLocales: options.installed ?? ['ar_SA', 'en-US'],
    }),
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

const IOS = { os: 'ios', version: 18 } as const;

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

  test('no on-device support means unavailable', async () => {
    const { mod, starts } = fakeSpeech({ onDevice: false });
    const port = createNativeAsr(mod, IOS);
    assert.equal(await port.ready(), false);
    assert.equal(port.available(), false);
    const session = port.start({
      onText: () => undefined,
      onEnd: () => undefined,
      onError: () => undefined,
    });
    assert.equal(session, null);
    assert.equal(starts.length, 0);
  });

  test('no speech module means unavailable', async () => {
    const port = createNativeAsr(null, IOS);
    assert.equal(await port.ready(), false);
    assert.equal(port.available(), false);
  });

  test('on-device English but no on-device Arabic means unavailable in Arabic', async () => {
    const { mod, starts } = fakeSpeech({ installed: ['en-US'] });
    const port = createNativeAsr(mod, IOS);
    assert.equal(await port.ready(), false);
    assert.equal(
      port.start({
        onText: () => undefined,
        onEnd: () => undefined,
        onError: () => undefined,
      }),
      null,
    );
    assert.equal(starts.length, 0);
  });

  test('Android 12 (API 32) is unavailable even when it claims on-device support', async () => {
    const port = createNativeAsr(fakeSpeech({}).mod, {
      os: 'android',
      version: 32,
    });
    assert.equal(await port.ready(), false);
  });

  test('Android 13 (API 33) with Arabic installed is available', async () => {
    const port = createNativeAsr(fakeSpeech({}).mod, {
      os: 'android',
      version: 33,
    });
    assert.equal(await port.ready(), true);
  });

  test('start always passes requiresOnDeviceRecognition: true', async () => {
    const { mod, starts, emit } = fakeSpeech({});
    const port = createNativeAsr(mod, IOS);
    assert.equal(await port.ready(), true);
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
    // The installed on-device locale is used, not a guess.
    assert.equal(starts[0]?.lang, 'ar_SA');
    emit('result', { isFinal: true, results: [{ transcript: 'صليت العصر' }] });
    assert.deepEqual(heard, ['صليت العصر']);
  });

  test('mic denied surfaces not-allowed and never starts', async () => {
    const { mod, starts } = fakeSpeech({ granted: false });
    const port = createNativeAsr(mod, IOS);
    await port.ready();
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
    const port = createNativeAsr(fakeSpeech({}).mod, IOS);
    assert.equal('needsConsent' in port, false);
  });
});
