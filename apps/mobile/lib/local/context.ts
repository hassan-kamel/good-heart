import type { SqlDb } from './db/types';

/** Everything a local rule needs: the database and an injectable clock. */
export type LocalContext = {
  db: SqlDb;
  now: () => Date;
  /** The phone's current IANA time zone. */
  deviceTimeZone: () => string;
};

/** Same `status` and `code` the server's errors carried, so screens keep working. */
export class LocalError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message?: string) {
    super(message ?? code);
    this.name = 'LocalError';
    this.status = status;
    this.code = code;
  }
}
