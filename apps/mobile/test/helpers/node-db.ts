import { DatabaseSync } from 'node:sqlite';
import type { SqlDb, SqlParam } from '../../lib/local/db/types';

/** In-memory SQLite for tests, behind the same SqlDb interface as the app. */
export function openNodeDb(): SqlDb {
  const raw = new DatabaseSync(':memory:');
  let depth = 0;
  const db: SqlDb = {
    async exec(sql) {
      raw.exec(sql);
    },
    async run(sql, params: SqlParam[] = []) {
      const r = raw.prepare(sql).run(...params);
      return { changes: Number(r.changes) };
    },
    async get<T>(sql: string, params: SqlParam[] = []) {
      return (raw.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async all<T>(sql: string, params: SqlParam[] = []) {
      return raw.prepare(sql).all(...params) as T[];
    },
    async transaction<T>(fn: (tx: SqlDb) => Promise<T>) {
      if (depth > 0) return fn(db);
      depth += 1;
      raw.exec('BEGIN');
      try {
        const out = await fn(db);
        raw.exec('COMMIT');
        return out;
      } catch (err) {
        raw.exec('ROLLBACK');
        throw err;
      } finally {
        depth -= 1;
      }
    },
  };
  return db;
}
