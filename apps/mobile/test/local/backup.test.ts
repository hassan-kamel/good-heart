import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  exportBackup,
  importBackup,
  parseBackup,
  type Backup,
} from '../../lib/local/backup';
import { patchDayItems } from '../../lib/local/days';
import { V1_TABLES } from '../../lib/local/db/migrations';
import { defaultDayWriteHooks } from '../../lib/local/hooks';
import { makeCtx, type TestCtx } from '../helpers/ctx';

async function seed(ctx: TestCtx) {
  await patchDayItems(
    ctx,
    '2026-12-04',
    { fard: { fajr: 'jamaah', dhuhr: 'alone' }, quran: { pages: 3 } },
    defaultDayWriteHooks,
  );
  await ctx.db.run(
    "INSERT INTO prayer_exemptions (id, kind, start_date, end_date, created_at) VALUES ('ex1', 'haid', '2026-11-20', '2026-11-26', '2026-11-20T08:00:00Z')",
  );
}

async function dump(ctx: TestCtx) {
  const out: Record<string, unknown[]> = {};
  for (const table of V1_TABLES) {
    out[table] = await ctx.db.all(`SELECT * FROM ${table} ORDER BY 1`);
  }
  return out;
}

test('export then import into an empty db reproduces every table', async () => {
  const source = await makeCtx();
  await seed(source);
  const backup = await exportBackup(source);
  assert.equal(backup.format, 'qalb-saleem-backup');
  assert.equal(backup.formatVersion, 1);
  assert.equal(backup.schemaVersion, 1);

  const parsed = parseBackup(JSON.stringify(backup));
  assert.ok(parsed.ok);
  assert.deepEqual(parsed.summary, {
    firstDate: '2026-12-04',
    lastDate: '2026-12-04',
    dayCount: 1,
  });

  const target = await makeCtx();
  await importBackup(target, parsed.backup);
  assert.deepEqual(await dump(target), await dump(source));
});

test('export includes prayer_exemptions', async () => {
  const ctx = await makeCtx();
  await seed(ctx);
  const backup = await exportBackup(ctx);
  assert.equal(backup.tables.prayer_exemptions.length, 1);
  assert.equal(backup.tables.prayer_exemptions[0]?.kind, 'haid');
});

test('parseBackup rejects invalid JSON', () => {
  assert.deepEqual(parseBackup('{not json'), {
    ok: false,
    reason: 'invalid_json',
  });
});

test('parseBackup rejects the wrong format', () => {
  const r = parseBackup(
    JSON.stringify({ format: 'something-else', formatVersion: 1 }),
  );
  assert.deepEqual(r, { ok: false, reason: 'wrong_format' });
});

test('parseBackup rejects schemaVersion 2', async () => {
  const backup = await exportBackup(await makeCtx());
  const r = parseBackup(JSON.stringify({ ...backup, schemaVersion: 2 }));
  assert.deepEqual(r, { ok: false, reason: 'newer_schema' });
});

test('parseBackup rejects missing tables', async () => {
  const backup = await exportBackup(await makeCtx());
  const tables: Record<string, unknown> = { ...backup.tables };
  delete tables.days;
  const r = parseBackup(JSON.stringify({ ...backup, tables }));
  assert.deepEqual(r, { ok: false, reason: 'invalid_shape' });
});

test('import failure mid-way leaves the old data', async () => {
  const ctx = await makeCtx();
  await seed(ctx);
  const before = await dump(ctx);

  const other = await makeCtx();
  await seed(other);
  const backup: Backup = await exportBackup(other);
  // A day_items row pointing at a day that does not exist breaks the foreign key.
  backup.tables.day_items.push({
    ...backup.tables.day_items[0]!,
    id: 'orphan',
    day_id: 'no-such-day',
  });
  await assert.rejects(importBackup(ctx, backup));
  assert.deepEqual(await dump(ctx), before);
});

async function brokenBackup(edit: (b: Backup) => void): Promise<string> {
  const ctx = await makeCtx();
  await seed(ctx);
  const backup = await exportBackup(ctx);
  edit(backup);
  return JSON.stringify(backup);
}

test('parseBackup rejects an outcome that is not JSON', async () => {
  const json = await brokenBackup((b) => {
    b.tables.day_items[0]!.outcome = '{oops';
  });
  assert.deepEqual(parseBackup(json), { ok: false, reason: 'invalid_shape' });
});

test('parseBackup rejects a date the app cannot read', async () => {
  const json = await brokenBackup((b) => {
    b.tables.days[0]!.date = '2026-1-1';
  });
  assert.deepEqual(parseBackup(json), { ok: false, reason: 'invalid_shape' });
});

test('parseBackup rejects an unknown time zone', async () => {
  const json = await brokenBackup((b) => {
    b.tables.profile[0]!.time_zone = 'Mars/Base';
  });
  assert.deepEqual(parseBackup(json), { ok: false, reason: 'invalid_shape' });
});

test('parseBackup rejects two profiles', async () => {
  const json = await brokenBackup((b) => {
    b.tables.profile.push({ ...b.tables.profile[0]!, id: 2 });
  });
  assert.deepEqual(parseBackup(json), { ok: false, reason: 'invalid_shape' });
});
