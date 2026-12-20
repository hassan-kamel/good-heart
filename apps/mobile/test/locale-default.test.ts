import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { getLocale, hydrateLocale } from '../lib/i18n/locale-store';

describe('locale default', () => {
  test('hydrates to Arabic when nothing is stored, whatever the device says', () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: { language: 'en-US' },
      configurable: true,
    });
    assert.equal(hydrateLocale(), 'ar');
    assert.equal(getLocale(), 'ar');
  });
});
