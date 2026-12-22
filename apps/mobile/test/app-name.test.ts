import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { catalogAr } from '../lib/i18n/catalog-ar';
import { catalogEn } from '../lib/i18n/catalog-en';
import { BACKUP_FORMAT } from '../lib/local/backup';
import { LATEST_BACKUP } from '../lib/local/backup-folder-sync';

const { expo } = JSON.parse(
  readFileSync(new URL('../app.json', import.meta.url), 'utf8'),
) as {
  expo: {
    name: string;
    ios: { bundleIdentifier: string };
    android: { package: string };
  };
};

test('the app is Soft Heart in English and قلب سليم in Arabic', () => {
  assert.equal(catalogEn.brand, 'Soft Heart');
  assert.equal(
    catalogEn.backupInvalid,
    'This is not a Soft Heart backup file.',
  );
  assert.equal(catalogAr.brand, 'قلب سليم');
  assert.equal(expo.name, 'قلب سليم');
});

test('ids that installed apps and saved backups depend on keep the old name', () => {
  // Changing the app id installs a second, empty app; changing the backup
  // format or file name makes existing backups unreadable.
  assert.equal(expo.android.package, 'app.goodheart.mobile');
  assert.equal(expo.ios.bundleIdentifier, 'app.goodheart.mobile');
  assert.equal(BACKUP_FORMAT, 'qalb-saleem-backup');
  assert.equal(LATEST_BACKUP, 'qalb-saleem-backup.json');
});
