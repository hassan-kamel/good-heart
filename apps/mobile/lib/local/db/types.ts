export type SqlParam = string | number | null;

/**
 * The few SQLite calls the local layer needs. expo-sqlite backs it in the
 * app and node:sqlite in tests, so the same SQL runs in both.
 */
export interface SqlDb {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlParam[]): Promise<{ changes: number }>;
  get<T>(sql: string, params?: SqlParam[]): Promise<T | null>;
  all<T>(sql: string, params?: SqlParam[]): Promise<T[]>;
  /** Runs `fn` atomically: any throw rolls every write back. */
  transaction<T>(fn: (tx: SqlDb) => Promise<T>): Promise<T>;
}
