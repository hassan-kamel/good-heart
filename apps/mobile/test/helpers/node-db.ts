import { DatabaseSync } from 'node:sqlite';
import { serialDb } from '../../lib/local/db/serial';
import type { SqlDb, SqlParam } from '../../lib/local/db/types';

/**
 * In-memory SQLite for tests, behind the same queue as the app. Foreign keys
 * start off, as on a fresh expo-sqlite connection: only `migrate` turns them on.
 */
export function openNodeDb(): SqlDb {
  const raw = new DatabaseSync(':memory:', {
    enableForeignKeyConstraints: false,
  });
  return serialDb({
    exec: async (sql) => {
      raw.exec(sql);
    },
    run: async (sql, params: SqlParam[]) => ({
      changes: Number(raw.prepare(sql).run(...params).changes),
    }),
    get: async <T>(sql: string, params: SqlParam[]) =>
      (raw.prepare(sql).get(...params) as T | undefined) ?? null,
    all: async <T>(sql: string, params: SqlParam[]) =>
      raw.prepare(sql).all(...params) as T[],
  });
}
