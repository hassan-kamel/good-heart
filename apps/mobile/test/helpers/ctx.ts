import type { LocalContext } from '../../lib/local/context';
import { migrate } from '../../lib/local/db/migrations';
import { openNodeDb } from './node-db';

export type TestCtx = LocalContext & {
  setNow(iso: string): void;
  setTimeZone(tz: string): void;
};

/** A migrated in-memory database with a clock and time zone tests can move. */
export async function makeCtx(
  nowIso = '2026-12-04T10:00:00Z',
  timeZone = 'Africa/Cairo',
): Promise<TestCtx> {
  const db = openNodeDb();
  await migrate(db);
  let now = new Date(nowIso);
  let tz = timeZone;
  return {
    db,
    now: () => now,
    deviceTimeZone: () => tz,
    setNow(iso) {
      now = new Date(iso);
    },
    setTimeZone(next) {
      tz = next;
    },
  };
}
