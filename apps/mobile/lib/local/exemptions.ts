import { addDays } from '@good-heart/core';
import type { SqlDb } from './db/types';

/** Every civil date covered by a prayer exemption (owner-only data). */
export async function exemptDateSet(db: SqlDb): Promise<Set<string>> {
  const rows = await db.all<{ start_date: string; end_date: string }>(
    'SELECT start_date, end_date FROM prayer_exemptions',
  );
  const set = new Set<string>();
  for (const row of rows) {
    for (let d = row.start_date; d <= row.end_date; d = addDays(d, 1))
      set.add(d);
  }
  return set;
}
