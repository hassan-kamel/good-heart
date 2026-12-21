import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createBackupScheduler } from '../lib/backup-scheduler';
import {
  syncBackupFolderWith,
  type BackupFolderState,
} from '../lib/backup-sync';
import {
  exportBackup,
  isEmptyInstall,
  staleCacheBackups,
  type Backup,
} from '../lib/local/backup';
import {
  adoptPlan,
  datedBackupName,
  findLatestBackup,
  LATEST_BACKUP,
  writeBackupToFolder,
} from '../lib/local/backup-folder-sync';
import { getToday, patchDayItems } from '../lib/local/days';
import { safFolder, type SafApi } from '../lib/local/saf-folder';
import { makeCtx } from './helpers/ctx';

/** Android's documents provider as it behaves on a device. */
function deviceSaf(opts: { namesInUri?: boolean } = {}) {
  const namesInUri = opts.namesInUri ?? true;
  const files = new Map<string, { name: string; text: string }>();
  let seq = 0;
  const dir = 'content://tree/primary%3AQalb';
  const saf: SafApi = {
    readDirectoryAsync: async () => [...files.keys()],
    readAsStringAsync: async (uri) => {
      const f = files.get(uri);
      if (!f) throw new Error('gone');
      return f.text;
    },
    // "w" does not truncate: a shorter text leaves the old tail behind.
    writeAsStringAsync: async (uri, text) => {
      const f = files.get(uri);
      if (!f) throw new Error('gone');
      f.text = text + f.text.slice(text.length);
    },
    createFileAsync: async (_parent, name) => {
      const taken = new Set([...files.values()].map((f) => f.name));
      let final = name;
      for (let i = 1; taken.has(final); i++)
        final = name.replace(/\.json$/, ` (${i}).json`);
      const uri = namesInUri
        ? `${dir}/document/${encodeURIComponent(`primary:Qalb/${final}`)}`
        : `${dir}/document/msf%3A${++seq}`;
      files.set(uri, { name: final, text: '' });
      return uri;
    },
    deleteAsync: async (uri) => {
      files.delete(uri);
    },
  };
  return { saf, dir, files };
}

async function backupWithDays(n: number): Promise<Backup> {
  const ctx = await makeCtx('2026-12-01T10:00:00Z');
  for (let d = 1; d <= n; d++) {
    const date = `2026-12-${String(d).padStart(2, '0')}`;
    ctx.setNow(`${date}T10:00:00Z`);
    await patchDayItems(ctx, date, { fard: { fajr: 'alone', dhuhr: 'qada' } });
  }
  return exportBackup(ctx);
}

const NOW = new Date('2026-12-21T10:00:00Z');

test('a fresh install is still empty after today opens', async () => {
  const ctx = await makeCtx('2026-12-21T10:00:00Z');
  await getToday(ctx);
  assert.equal(await isEmptyInstall(ctx), true);
  await patchDayItems(ctx, '2026-12-21', { fard: { fajr: 'alone' } });
  assert.equal(await isEmptyInstall(ctx), false);
});

test('a folder with a richer backup is offered for restore, never overwritten', async () => {
  const { saf, dir } = deviceSaf();
  const folder = safFolder(saf, dir);
  await writeBackupToFolder(folder, await backupWithDays(5), NOW, 'UTC');
  const found = await findLatestBackup(folder);
  assert.equal(adoptPlan(found, 1), 'offer-restore');
  assert.equal(adoptPlan(found, 5), 'write');
  assert.equal(adoptPlan(null, 0), 'write');
});

test('a shorter backup over a longer one still reads back', async () => {
  const { saf, dir, files } = deviceSaf();
  const folder = safFolder(saf, dir);
  await writeBackupToFolder(folder, await backupWithDays(6), NOW, 'UTC');
  await writeBackupToFolder(folder, await backupWithDays(1), NOW, 'UTC');
  const found = await findLatestBackup(folder);
  assert.equal(found?.fileName, LATEST_BACKUP);
  assert.equal(found?.summary.dayCount, 1);
  for (const f of files.values()) JSON.parse(f.text);
  const names = [...files.values()].map((f) => f.name).sort();
  assert.deepEqual(
    names,
    [LATEST_BACKUP, datedBackupName('2026-12-21')].sort(),
  );
});

test('a folder whose files carry no names is an error, not a pile of copies', async () => {
  const { saf, dir } = deviceSaf({ namesInUri: false });
  await assert.rejects(
    writeBackupToFolder(
      safFolder(saf, dir),
      await backupWithDays(1),
      NOW,
      'UTC',
    ),
  );
});

test('a run asked for during another run waits for it', async () => {
  let active = 0;
  let overlap = false;
  const timers: (() => void)[] = [];
  const s = createBackupScheduler({
    now: () => 0,
    setTimer: (fn) => timers.push(fn),
    clearTimer: () => undefined,
    run: async () => {
      active++;
      if (active > 1) overlap = true;
      await new Promise((r) => setTimeout(r, 5));
      active--;
    },
  });
  s.request();
  timers.shift()?.();
  await Promise.all([s.runNow(), s.runNow()]);
  assert.equal(overlap, false);
});

test('a sync that finds the folder forgotten mid-run writes nothing', async () => {
  const state: BackupFolderState = {
    uri: 'u',
    name: 'Q',
    lastWrittenAt: null,
    lastError: null,
  };
  let reads = 0;
  let wrote = false;
  let saved = false;
  await syncBackupFolderWith({
    readState: async () => (reads++ === 0 ? state : null),
    saveState: async () => {
      saved = true;
    },
    openFolder: () => ({
      list: async () => [],
      read: async () => '',
      write: async () => {
        wrote = true;
      },
      remove: async () => undefined,
    }),
    exportBackup: async () => backupWithDays(0),
    now: () => NOW,
    timeZone: async () => 'UTC',
  });
  assert.equal(wrote, false);
  assert.equal(saved, false);
});

test('profile re-reads the folder status each time it is shown', () => {
  const src = readFileSync(
    new URL('../components/backup-folder-card.tsx', import.meta.url),
    'utf8',
  );
  assert.match(src, /useFocusEffect/);
});

test('old shared backups are cleared from the cache, the new one is kept', () => {
  assert.deepEqual(
    staleCacheBackups(
      [
        'qalb-saleem-backup-2026-12-20.json',
        'other.json',
        'qalb-saleem-backup-2026-12-21.json',
      ],
      'qalb-saleem-backup-2026-12-21.json',
    ),
    ['qalb-saleem-backup-2026-12-20.json'],
  );
});
