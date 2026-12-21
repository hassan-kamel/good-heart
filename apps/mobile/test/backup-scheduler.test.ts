import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBackupScheduler } from '../lib/backup-scheduler';
import {
  syncBackupFolderWith,
  type BackupFolderState,
} from '../lib/backup-sync';
import { exportBackup, type Backup } from '../lib/local/backup';
import { makeCtx } from './helpers/ctx';
import type { BackupFolder } from '../lib/local/backup-folder-sync';

function fakeClock() {
  let now = 0;
  const timers: { at: number; fn: () => void }[] = [];
  return {
    now: () => now,
    setTimer: (fn: () => void, ms: number) => {
      const t = { at: now + ms, fn };
      timers.push(t);
      return t;
    },
    clearTimer: (t: unknown) => {
      const i = timers.indexOf(t as (typeof timers)[number]);
      if (i >= 0) timers.splice(i, 1);
    },
    async advance(ms: number) {
      now += ms;
      for (const t of timers.filter((x) => x.at <= now)) {
        timers.splice(timers.indexOf(t), 1);
        t.fn();
      }
      await new Promise((r) => setImmediate(r));
    },
  };
}

test('coalesces requests within ten seconds', async () => {
  const clock = fakeClock();
  let runs = 0;
  const s = createBackupScheduler({ ...clock, run: async () => void runs++ });
  for (let i = 0; i < 5; i++) {
    s.request();
    await clock.advance(600);
  }
  assert.equal(runs, 0);
  await clock.advance(10_000);
  assert.equal(runs, 1);
});

test('flush runs a pending request immediately', async () => {
  const clock = fakeClock();
  let runs = 0;
  const s = createBackupScheduler({ ...clock, run: async () => void runs++ });
  s.request();
  await s.flush();
  assert.equal(runs, 1);
  await clock.advance(20_000);
  assert.equal(runs, 1);
});

test('a failing run does not stop later runs', async () => {
  const clock = fakeClock();
  let runs = 0;
  const s = createBackupScheduler({
    ...clock,
    run: async () => {
      runs++;
      if (runs === 1) throw new Error('boom');
    },
  });
  s.request();
  await s.flush();
  s.request();
  await s.flush();
  assert.equal(runs, 2);
});

const backup = { format: 'qalb-saleem-backup' } as unknown as Backup;

function stateStore(initial: BackupFolderState | null) {
  let state = initial;
  return {
    read: async () => state,
    save: async (next: BackupFolderState | null) => {
      state = next;
    },
    get: () => state,
  };
}

test('a failing folder never fails the sync', async () => {
  const store = stateStore({
    uri: 'content://x',
    name: 'Documents/Qalb Saleem',
    lastWrittenAt: '2026-12-20T10:00:00.000Z',
    lastError: null,
  });
  const broken: BackupFolder = {
    list: async () => [],
    read: async () => '',
    write: async () => {
      throw new Error('access revoked');
    },
    remove: async () => undefined,
  };
  await syncBackupFolderWith({
    readState: store.read,
    saveState: store.save,
    openFolder: () => broken,
    exportBackup: async () => backup,
    now: () => new Date('2026-12-21T10:00:00Z'),
    timeZone: async () => 'UTC',
  });
  assert.equal(store.get()?.lastWrittenAt, '2026-12-20T10:00:00.000Z');
  assert.match(store.get()?.lastError ?? '', /access revoked/);
});

test('a successful sync records the time and clears the error', async () => {
  const store = stateStore({
    uri: 'content://x',
    name: 'Q',
    lastWrittenAt: null,
    lastError: 'old',
  });
  const files = new Map<string, string>();
  await syncBackupFolderWith({
    readState: store.read,
    saveState: store.save,
    openFolder: () => ({
      list: async () => [...files.keys()],
      read: async (n) => files.get(n) ?? '',
      write: async (n, t) => void files.set(n, t),
      remove: async (n) => void files.delete(n),
    }),
    exportBackup: async () => exportBackup(await makeCtx()),
    now: () => new Date('2026-12-21T10:00:00Z'),
    timeZone: async () => 'UTC',
  });
  assert.equal(store.get()?.lastWrittenAt, '2026-12-21T10:00:00.000Z');
  assert.equal(store.get()?.lastError, null);
  assert.ok(files.has('qalb-saleem-backup.json'));
});

test('no chosen folder means nothing is written', async () => {
  let opened = false;
  await syncBackupFolderWith({
    readState: async () => null,
    saveState: async () => undefined,
    openFolder: () => {
      opened = true;
      throw new Error('should not open');
    },
    exportBackup: async () => backup,
    now: () => new Date(),
    timeZone: async () => 'UTC',
  });
  assert.equal(opened, false);
});
