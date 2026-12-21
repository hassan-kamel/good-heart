import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { migrate, V1_TABLES } from '../../lib/local/db/migrations';
import { SCHEMA_V1 } from '../../lib/local/db/schema-v1';
import type { SqlDb } from '../../lib/local/db/types';
import { openNodeDb } from '../helpers/node-db';

const FIXTURE = readFileSync(
  new URL('../fixtures/v1-full.sql', import.meta.url),
  'utf8',
);

/** A phone that already runs v1 and holds a row in every table. */
async function v1Phone(): Promise<SqlDb> {
  const db = openNodeDb();
  await db.exec(SCHEMA_V1);
  await db.exec(FIXTURE);
  await db.exec('PRAGMA user_version = 1');
  return db;
}

async function snapshot(db: SqlDb) {
  const all: Record<string, unknown[]> = {};
  for (const table of V1_TABLES)
    all[table] = await db.all(`SELECT * FROM ${table} ORDER BY rowid`);
  return all;
}

test('the fixture covers every v1 table', async () => {
  const before = await snapshot(await v1Phone());
  for (const table of V1_TABLES)
    assert.ok((before[table]?.length ?? 0) > 0, `${table} has no row`);
});

test('migrate keeps every row of a v1 database', async () => {
  const db = await v1Phone();
  const before = await snapshot(db);
  await migrate(db);
  assert.deepEqual(await snapshot(db), before);
});
