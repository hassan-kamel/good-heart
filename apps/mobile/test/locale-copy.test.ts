import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { catalogAr } from '../lib/i18n/catalog-ar';
import { catalogEn } from '../lib/i18n/catalog-en';
import { copy, fardLabels } from '../lib/copy';
import { setLocale } from '../lib/i18n/locale-store';

describe('locale catalogs', () => {
  test('ar and en expose the same key set', () => {
    const arKeys = Object.keys(catalogAr).sort();
    const enKeys = Object.keys(catalogEn).sort();
    assert.deepEqual(enKeys, arKeys);
  });

  test('copy proxy and fard labels follow setLocale', () => {
    setLocale('ar');
    assert.equal(copy.today, catalogAr.today);
    assert.equal(fardLabels.fajr, 'الفجر');
    setLocale('en');
    assert.equal(copy.today, catalogEn.today);
    assert.equal(fardLabels.fajr, 'Fajr');
    assert.equal(copy.prayerTimes, catalogEn.prayerTimes);
    setLocale('ar');
  });
});
