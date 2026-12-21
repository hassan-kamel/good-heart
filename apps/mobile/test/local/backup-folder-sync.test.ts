import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportBackup, type Backup } from '../../lib/local/backup';
import {
  datedBackupName,
  findLatestBackup,
  KEEP_DAILY,
  LATEST_BACKUP,
  writeBackupToFolder,
  type BackupFolder,
} from '../../lib/local/backup-folder-sync';
import { patchDayItems } from '../../lib/local/days';
import { makeCtx } from '../helpers/ctx';

function memoryFolder(files: Record<string, string> = {}) {
  const store = new Map(Object.entries(files));
  const folder: BackupFolder = {
    list: async () => [...store.keys()],
    read: async (name) => {
      const text = store.get(name);
      if (text === undefined) throw new Error(`no ${name}`);
      return text;
    },
    write: async (name, text) => {
      store.set(name, text);
    },
    remove: async (name) => {
      store.delete(name);
    },
  };
  return { folder, store };
}

async function sampleBackup(): Promise<Backup> {
  const ctx = await makeCtx('2026-12-21T10:00:00Z');
  await patchDayItems(ctx, '2026-12-21', { fard: { fajr: 'alone' } });
  return exportBackup(ctx);
}

const NOW = new Date('2026-12-21T10:00:00Z');

test("writes the latest and today's dated file", async () => {
  const { folder, store } = memoryFolder();
  const backup = await sampleBackup();
  await writeBackupToFolder(folder, backup, NOW, 'UTC');
  assert.deepEqual(
    [...store.keys()].sort(),
    [LATEST_BACKUP, datedBackupName('2026-12-21')].sort(),
  );
  const found = await findLatestBackup(folder);
  assert.equal(found?.summary.dayCount, 1);
  assert.equal(found?.fileName, LATEST_BACKUP);
});

test('dated file uses the local date', async () => {
  const { folder, store } = memoryFolder();
  await writeBackupToFolder(
    folder,
    await sampleBackup(),
    new Date('2026-12-21T22:30:00Z'),
    'Asia/Riyadh',
  );
  assert.ok(store.has('qalb-saleem-backup-2026-12-22.json'));
});

test('keeps only the 30 newest dated files', async () => {
  const old: Record<string, string> = {};
  for (let d = 1; d <= 35; d++) {
    const date = `2026-10-${String(d).padStart(2, '0')}`;
    old[
      datedBackupName(
        d <= 31 ? date : `2026-11-${String(d - 31).padStart(2, '0')}`,
      )
    ] = '{}';
  }
  const { folder, store } = memoryFolder(old);
  await writeBackupToFolder(folder, await sampleBackup(), NOW, 'UTC');
  const dated = [...store.keys()].filter((n) => n !== LATEST_BACKUP).sort();
  assert.equal(KEEP_DAILY, 30);
  assert.equal(dated.length, 30);
  assert.equal(dated.at(-1), datedBackupName('2026-12-21'));
  assert.ok(!store.has(datedBackupName('2026-10-06')));
  assert.ok(store.has(datedBackupName('2026-10-07')));
});

test('pruning never touches files the app did not name', async () => {
  const mine: Record<string, string> = {
    'notes.txt': 'mine',
    'qalb-saleem-backup-old.json': 'mine',
  };
  for (let d = 1; d <= 31; d++)
    mine[datedBackupName(`2026-10-${String(d).padStart(2, '0')}`)] = '{}';
  const { folder, store } = memoryFolder(mine);
  await writeBackupToFolder(folder, await sampleBackup(), NOW, 'UTC');
  assert.equal(store.get('notes.txt'), 'mine');
  assert.equal(store.get('qalb-saleem-backup-old.json'), 'mine');
});

test("writeBackupToFolder surfaces the folder's error", async () => {
  const { folder } = memoryFolder();
  folder.write = async () => {
    throw new Error('access revoked');
  };
  await assert.rejects(
    writeBackupToFolder(folder, await sampleBackup(), NOW, 'UTC'),
    /access revoked/,
  );
});

test('findLatestBackup falls back to the newest valid dated file', async () => {
  const good = JSON.stringify(await sampleBackup());
  const { folder } = memoryFolder({
    [LATEST_BACKUP]: '{oops',
    [datedBackupName('2026-12-19')]: good,
    [datedBackupName('2026-12-20')]: good,
  });
  const found = await findLatestBackup(folder);
  assert.equal(found?.fileName, datedBackupName('2026-12-20'));
  assert.equal(found?.ok, true);
});

test('findLatestBackup returns null for an empty folder', async () => {
  assert.equal(await findLatestBackup(memoryFolder().folder), null);
});
