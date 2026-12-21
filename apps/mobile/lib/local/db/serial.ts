import type { SqlDb, SqlParam } from './types';

/** The four raw calls of one SQLite connection. */
export type RawDb = {
  exec(sql: string): Promise<void>;
  run(sql: string, params: SqlParam[]): Promise<{ changes: number }>;
  get<T>(sql: string, params: SqlParam[]): Promise<T | null>;
  all<T>(sql: string, params: SqlParam[]): Promise<T[]>;
};

/**
 * One connection, one queue. Every call waits its turn, and a transaction
 * holds the queue from BEGIN to COMMIT, so two saves never interleave or
 * fail with "database is locked". Inside a transaction, use only `tx`: a
 * call on the outer db waits for the transaction and would never run.
 */
export function serialDb(raw: RawDb): SqlDb {
  let tail: Promise<unknown> = Promise.resolve();
  const queued = <T>(work: () => Promise<T>): Promise<T> => {
    const next = tail.then(work, work);
    tail = next.catch(() => undefined);
    return next;
  };

  const direct = (): SqlDb => {
    const tx: SqlDb = {
      exec: (sql) => raw.exec(sql),
      run: (sql, params = []) => raw.run(sql, params),
      get: <T>(sql: string, params: SqlParam[] = []) => raw.get<T>(sql, params),
      all: <T>(sql: string, params: SqlParam[] = []) => raw.all<T>(sql, params),
      // A nested transaction joins the one already open.
      transaction: (fn) => fn(tx),
    };
    return tx;
  };

  return {
    exec: (sql) => queued(() => raw.exec(sql)),
    run: (sql, params = []) => queued(() => raw.run(sql, params)),
    get: <T>(sql: string, params: SqlParam[] = []) =>
      queued(() => raw.get<T>(sql, params)),
    all: <T>(sql: string, params: SqlParam[] = []) =>
      queued(() => raw.all<T>(sql, params)),
    transaction: <T>(fn: (tx: SqlDb) => Promise<T>) =>
      queued(async () => {
        await raw.exec('BEGIN IMMEDIATE');
        try {
          const out = await fn(direct());
          await raw.exec('COMMIT');
          return out;
        } catch (err) {
          await raw.exec('ROLLBACK');
          throw err;
        }
      }),
  };
}
