import { SCHEMA_V1 } from './schema-v1';
import type { SqlDb } from './types';

export const SCHEMA_VERSION = 1;

export type V1TableName =
  | 'profile'
  | 'days'
  | 'day_items'
  | 'transcripts'
  | 'journey_progress'
  | 'xp_ledger'
  | 'excused_days'
  | 'streak_freezes'
  | 'user_quests'
  | 'user_badges'
  | 'prayer_exemptions';

/** Every v1 table, parents before children (backup restore order). */
export const V1_TABLES: readonly V1TableName[] = [
  'profile',
  'days',
  'day_items',
  'transcripts',
  'journey_progress',
  'xp_ledger',
  'excused_days',
  'streak_freezes',
  'user_quests',
  'user_badges',
  'prayer_exemptions',
];

/**
 * Brings the database up to SCHEMA_VERSION; safe to call on every open.
 *
 * Migrations only add: new tables, new columns with defaults, new indexes.
 * Never drop, rename or rewrite rows. An update must keep every prayer,
 * score, streak and badge the person has; test/local/update-safety.test.ts
 * holds that line.
 */
export async function migrate(db: SqlDb): Promise<void> {
  await db.exec('PRAGMA foreign_keys = ON');
  const row = await db.get<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error(
      `database schema ${current} is newer than this app (${SCHEMA_VERSION})`,
    );
  }
  if (current < 1) {
    await db.transaction(async (tx) => {
      await tx.exec(SCHEMA_V1);
      await tx.exec('PRAGMA user_version = 1');
    });
  }
}
