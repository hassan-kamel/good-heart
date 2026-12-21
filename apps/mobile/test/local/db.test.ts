import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migrate } from '../../lib/local/db/migrations';
import { openNodeDb } from '../helpers/node-db';

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

test('overlapping transactions run one after the other', async () => {
  const db = openNodeDb();
  await migrate(db);
  const ins = (id: string) =>
    "INSERT INTO prayer_exemptions (id, kind, start_date, end_date, created_at) VALUES ('" +
    id +
    "', 'haid', '2026-12-01', '2026-12-02', 'x')";
  const failing = db.transaction(async (tx) => {
    await tx.run(ins('a'));
    await tick();
    throw new Error('boom');
  });
  const other = db.transaction(async (tx) => {
    await tx.run(ins('b'));
  });
  await assert.rejects(failing);
  await other;
  const rows = await db.all<{ id: string }>(
    'SELECT id FROM prayer_exemptions ORDER BY id',
  );
  assert.deepEqual(
    rows.map((r) => r.id),
    ['b'],
  );
});

test('a plain write waits for an open transaction instead of joining it', async () => {
  const db = openNodeDb();
  await migrate(db);
  const failing = db.transaction(async (tx) => {
    await tx.run("UPDATE profile SET display_name = 'x'");
    await tick();
    throw new Error('boom');
  });
  await db.run(
    "INSERT INTO prayer_exemptions (id, kind, start_date, end_date, created_at) VALUES ('c', 'haid', '2026-12-01', '2026-12-02', 'x')",
  );
  await assert.rejects(failing);
  assert.equal((await db.all('SELECT id FROM prayer_exemptions')).length, 1);
});

test('foreign keys hold inside transactions', async () => {
  const db = openNodeDb();
  await migrate(db);
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.run(
        "INSERT INTO day_items (id, day_id, act_key, outcome, points, source, created_at, updated_at) VALUES ('i', 'missing', 'quran', '{}', 0, 'MANUAL', 'x', 'x')",
      );
    }),
  );
});
