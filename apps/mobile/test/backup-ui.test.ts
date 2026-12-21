import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { catalogAr } from '../lib/i18n/catalog-ar';
import { catalogEn } from '../lib/i18n/catalog-en';

const src = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('days closed at midnight trigger a folder backup', () => {
  const store = src('lib/day-store.tsx');
  assert.match(store, /const sealed = await catchUp\(\);/);
  assert.match(store, /if \(sealed > 0\) requestBackup\(\);/);
  assert.match(
    src('lib/local/index.ts'),
    /export async function catchUp\(\): Promise<number>/,
  );
});

test('the folder picker opens in Documents', () => {
  assert.match(
    src('lib/backup-folder.ts'),
    /getUriForDirectoryInRoot\('Documents'\)/,
  );
});

test('cancelling the picker keeps the nudge', () => {
  const prompts = src('components/backup-prompts.tsx');
  const body = prompts.slice(
    prompts.indexOf('async function onChooseForNudge'),
  );
  const fn = body.slice(0, body.indexOf('\n  }\n'));
  assert.ok(fn.indexOf('if (!picked) return;') > -1, 'returns on cancel');
  assert.ok(
    fn.indexOf('closeNudge()') > fn.indexOf('if (!picked) return;'),
    'closes only after a folder was picked',
  );
});

test('profile can change or stop the backup folder', () => {
  for (const key of [
    'backupFolderChange',
    'backupFolderStop',
    'backupFolderStopped',
  ] as const) {
    assert.ok(key in catalogAr, `ar ${key}`);
    assert.ok(key in catalogEn, `en ${key}`);
  }
  const card = src('components/backup-folder-card.tsx');
  assert.match(card, /copy\.backupFolderChange/);
  assert.match(card, /copy\.backupFolderStop\b/);
  assert.match(card, /saveFolderState\(null\)/);
});
