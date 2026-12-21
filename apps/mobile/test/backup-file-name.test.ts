import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogAr } from '../lib/i18n/catalog-ar';
import { catalogEn } from '../lib/i18n/catalog-en';
import { backupFileName } from '../lib/local/backup';

test('manual backup file name uses the local date', () => {
  assert.equal(
    backupFileName(new Date('2026-12-21T22:30:00Z'), 'Asia/Riyadh'),
    'qalb-saleem-backup-2026-12-22.json',
  );
});

const KEYS = [
  'backupFolderTitle',
  'backupFolderChoose',
  'backupFolderChooseAgain',
  'backupFolderLast',
  'backupFolderError',
  'backupNudgeTitle',
  'backupNudgeChoose',
  'backupNudgeLater',
  'restoreOfferTitle',
  'restoreOfferPick',
  'backupSaveNow',
  'backupIosNote',
  'eraseKeepsFolder',
] as const;

test('backup folder copy exists in both languages', () => {
  for (const key of KEYS) {
    assert.ok(key in catalogAr, `ar ${key}`);
    assert.ok(key in catalogEn, `en ${key}`);
  }
  const ar = catalogAr as unknown as Record<string, (t: string) => string>;
  assert.doesNotMatch(ar.backupFolderLast!('10:30'), /[٠-٩]/);
});

test('last saved time reads in Latin digits and the local zone', async () => {
  const { savedAtLabel } = await import('../lib/format');
  assert.equal(
    savedAtLabel('2026-12-21T22:30:00Z', 'Asia/Riyadh'),
    '2026-12-22 01:30',
  );
});
