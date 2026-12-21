import * as SQLite from 'expo-sqlite';
import { serialDb } from './serial';
import type { SqlDb, SqlParam } from './types';

/**
 * Opens (or creates) the app's single local database on one connection.
 * expo-sqlite's exclusive transactions open a new connection each time,
 * where foreign keys are off and overlapping writes fail as locked, so the
 * app keeps one connection and queues every call (see serial.ts).
 */
export async function openExpoDb(name = 'good-heart.db'): Promise<SqlDb> {
  const db = await SQLite.openDatabaseAsync(name);
  await db.execAsync('PRAGMA foreign_keys = ON;');
  return serialDb({
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params: SqlParam[]) => ({
      changes: (await db.runAsync(sql, params)).changes,
    }),
    get: async <T>(sql: string, params: SqlParam[]) =>
      (await db.getFirstAsync<T>(sql, params)) ?? null,
    all: <T>(sql: string, params: SqlParam[]) => db.getAllAsync<T>(sql, params),
  });
}
