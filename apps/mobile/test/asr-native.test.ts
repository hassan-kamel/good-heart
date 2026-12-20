import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { speechRecognitionLang } from '../lib/asr/locale';
import { createMockAsr } from '../lib/asr/mock';
import { createNativeAsrForTest } from '../lib/asr/native-test-double';
import { setLocale } from '../lib/i18n/locale-store';

describe('ASR locale + native fallbacks', () => {
  test('speechRecognitionLang is Arabic-first and EN when locale is English', () => {
    setLocale('ar');
    assert.equal(speechRecognitionLang(), 'ar-SA');
    setLocale('en');
    assert.equal(speechRecognitionLang(), 'en-US');
    assert.equal(speechRecognitionLang('ar'), 'ar-SA');
    setLocale('ar');
  });

  test('mock port stays available without mic consent', async () => {
    const port = createMockAsr('fixture');
    assert.equal(port.available(), true);
    assert.equal(port.needsConsent(), false);
    const heard = await new Promise<string>((resolve, reject) => {
      const session = port.start({
        onText: (text) => resolve(text),
        onEnd: () => undefined,
        onError: (code) => reject(new Error(code)),
      });
      assert.ok(session);
    });
    assert.equal(heard, 'fixture');
  });

  test('native test double: on-device needs no consent and emits transcript', async () => {
    const port = createNativeAsrForTest({
      onDevice: true,
      permissionGranted: true,
      transcript: 'صليت العصر',
    });
    assert.equal(port.provider, 'native-on-device');
    assert.equal(port.needsConsent(), false);
    const heard = await new Promise<string>((resolve) => {
      port.start({
        onText: resolve,
        onEnd: () => undefined,
        onError: () => undefined,
      });
    });
    assert.equal(heard, 'صليت العصر');
  });

  test('native test double: OS cloud path asks consent', () => {
    const port = createNativeAsrForTest({ onDevice: false });
    assert.equal(port.provider, 'native-os-speech');
    assert.equal(port.needsConsent(), true);
  });

  test('native test double: mic denied surfaces not-allowed', async () => {
    const port = createNativeAsrForTest({ permissionGranted: false });
    const code = await new Promise<string>((resolve) => {
      port.start({
        onText: () => undefined,
        onEnd: () => undefined,
        onError: resolve,
      });
    });
    assert.equal(code, 'not-allowed');
  });

  test('unavailable native port returns null session', () => {
    const port = createNativeAsrForTest({ available: false });
    assert.equal(port.available(), false);
    assert.equal(
      port.start({
        onText: () => undefined,
        onEnd: () => undefined,
        onError: () => undefined,
      }),
      null,
    );
  });
});
