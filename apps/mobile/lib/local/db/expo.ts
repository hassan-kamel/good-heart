import * as SQLite from 'expo-sqlite';
import type { SqlDb, SqlParam } from './types';

function wrap(db: SQLite.SQLiteDatabase, inTransaction = false): SqlDb {
  const self: SqlDb = {
    async exec(sql) {
      await db.execAsync(sql);
    },
    async run(sql, params: SqlParam[] = []) {
      const result = await db.runAsync(sql, params);
      return { changes: result.changes };
    },
    async get<T>(sql: string, params: SqlParam[] = []) {
      return (await db.getFirstAsync<T>(sql, params)) ?? null;
    },
    async all<T>(sql: string, params: SqlParam[] = []) {
      return db.getAllAsync<T>(sql, params);
    },
    async transaction<T>(fn: (tx: SqlDb) => Promise<T>) {
      // Nested calls join the open transaction instead of starting another.
      if (inTransaction) return fn(self);
      let out: T | undefined;
      await db.withExclusiveTransactionAsync(async (txn) => {
        out = await fn(wrap(txn, true));
      });
      return out as T;
    },
  };
  return self;
}

/** Opens (or creates) the app's single local database. */
export async function openExpoDb(name = 'good-heart.db'): Promise<SqlDb> {
  return wrap(await SQLite.openDatabaseAsync(name));
}
