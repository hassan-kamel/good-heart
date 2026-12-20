import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  DEFAULT_LOCALE,
  acceptLanguageHeader,
  directionOf,
  isLocale,
  normalizeLocale,
} from '../src/i18n/locale.js';

describe('normalizeLocale', () => {
  test('collapses regional Arabic and English tags', () => {
    assert.equal(normalizeLocale('ar-EG'), 'ar');
    assert.equal(normalizeLocale('en_US'), 'en');
    assert.equal(normalizeLocale('EN-gb'), 'en');
  });

  test('falls back to Arabic for unsupported or empty input', () => {
    assert.equal(normalizeLocale(undefined), DEFAULT_LOCALE);
    assert.equal(normalizeLocale(null), DEFAULT_LOCALE);
    assert.equal(normalizeLocale('fr-CA'), 'ar');
    assert.equal(normalizeLocale(''), 'ar');
  });
});

describe('directionOf', () => {
  test('Arabic is rtl and English is ltr', () => {
    assert.equal(directionOf('ar'), 'rtl');
    assert.equal(directionOf('en'), 'ltr');
  });
});

describe('acceptLanguageHeader', () => {
  test('emits the base locale only', () => {
    assert.equal(acceptLanguageHeader('ar'), 'ar');
    assert.equal(acceptLanguageHeader('en'), 'en');
  });
});

describe('isLocale', () => {
  test('accepts only supported codes', () => {
    assert.equal(isLocale('ar'), true);
    assert.equal(isLocale('en'), true);
    assert.equal(isLocale('fr'), false);
    assert.equal(isLocale(1), false);
  });
});
