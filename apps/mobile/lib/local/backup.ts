import { isValidCivilDate, localDateString } from '@good-heart/core';
import type { LocalContext } from './context';
import { SCHEMA_VERSION, V1_TABLES, type V1TableName } from './db/migrations';
import type { SqlDb, SqlParam } from './db/types';

export const BACKUP_FORMAT = 'qalb-saleem-backup';

export type BackupRow = Record<string, SqlParam>;

export type Backup = {
  format: typeof BACKUP_FORMAT;
  formatVersion: 1;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<V1TableName, BackupRow[]>;
};

export type BackupSummary = {
  firstDate: string | null;
  lastDate: string | null;
  dayCount: number;
};

export type ParsedBackup =
  | { ok: true; backup: Backup; summary: BackupSummary }
  | {
      ok: false;
      reason:
        'invalid_json' | 'wrong_format' | 'newer_schema' | 'invalid_shape';
    };

/** `qalb-saleem-backup-YYYY-MM-DD.json`, dated in Latin digits. */
export function backupFileName(now: Date, timeZone: string): string {
  return `${BACKUP_FORMAT}-${localDateString(now, timeZone)}.json`;
}

/**
 * Nothing logged yet: no act, no points, no badge. Opening Today creates an
 * empty day row, so day rows alone don't count. A reinstall looks like this.
 */
export async function isEmptyInstall(ctx: LocalContext): Promise<boolean> {
  const row = await ctx.db.get<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM day_items) + (SELECT COUNT(*) FROM xp_ledger)
      + (SELECT COUNT(*) FROM user_badges) AS n`,
  );
  return (row?.n ?? 0) === 0;
}

/** Every row of every table, exemptions included. */
export async function exportBackup(ctx: LocalContext): Promise<Backup> {
  const tables = {} as Record<V1TableName, BackupRow[]>;
  for (const table of V1_TABLES) {
    tables[table] = await ctx.db.all<BackupRow>(`SELECT * FROM ${table}`);
  }
  return {
    format: BACKUP_FORMAT,
    formatVersion: 1,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: ctx.now().toISOString(),
    tables,
  };
}

function isRow(value: unknown): value is BackupRow {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false;
  return Object.values(value).every(
    (v) =>
      v === null ||
      typeof v === 'string' ||
      (typeof v === 'number' && Number.isFinite(v)),
  );
}

/** Columns holding a YYYY-MM-DD civil date the app reads back. */
const DATE_COLUMNS = new Set([
  'date',
  'start_date',
  'end_date',
  'last_active_date',
  'last_used_on',
  'period_start',
  'award_date',
  'earned_on',
]);

function validTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function validJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Values SQLite would accept but the app would choke on once the import has
 * replaced everything: bad dates, outcomes that are not JSON, unknown time
 * zones. Checked before the old data is touched.
 */
function rowValuesReadable(row: BackupRow): boolean {
  return Object.entries(row).every(([col, v]) => {
    if (v === null) return true;
    if (DATE_COLUMNS.has(col))
      return typeof v === 'string' && isValidCivilDate(v);
    if (col === 'outcome') return typeof v === 'string' && validJson(v);
    if (col === 'time_zone') return typeof v === 'string' && validTimeZone(v);
    return true;
  });
}

/** Checks a file before anything is touched, and says what it holds. */
export function parseBackup(json: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
  if (typeof raw !== 'object' || raw === null)
    return { ok: false, reason: 'wrong_format' };
  const file = raw as Record<string, unknown>;
  if (file.format !== BACKUP_FORMAT || file.formatVersion !== 1) {
    return { ok: false, reason: 'wrong_format' };
  }
  if (
    typeof file.schemaVersion !== 'number' ||
    !Number.isInteger(file.schemaVersion)
  ) {
    return { ok: false, reason: 'invalid_shape' };
  }
  if (file.schemaVersion > SCHEMA_VERSION)
    return { ok: false, reason: 'newer_schema' };
  if (file.schemaVersion < 1) return { ok: false, reason: 'invalid_shape' };
  const tables = file.tables as Record<string, unknown> | undefined;
  if (typeof tables !== 'object' || tables === null)
    return { ok: false, reason: 'invalid_shape' };
  for (const table of V1_TABLES) {
    const rows = tables[table];
    if (
      !Array.isArray(rows) ||
      !rows.every(isRow) ||
      !rows.every(rowValuesReadable)
    ) {
      return { ok: false, reason: 'invalid_shape' };
    }
  }
  if ((tables.profile as unknown[]).length > 1)
    return { ok: false, reason: 'invalid_shape' };
  const backup = file as unknown as Backup;
  const dates = backup.tables.days
    .map((d) => d.date)
    .filter((d): d is string => typeof d === 'string')
    .sort();
  return {
    ok: true,
    backup,
    summary: {
      firstDate: dates[0] ?? null,
      lastDate: dates[dates.length - 1] ?? null,
      dayCount: dates.length,
    },
  };
}

async function columnsOf(db: SqlDb, table: V1TableName): Promise<Set<string>> {
  const cols = await db.all<{ name: string }>(`PRAGMA table_info(${table})`);
  return new Set(cols.map((c) => c.name));
}

/**
 * Replaces everything on this phone with the backup, in one transaction:
 * any bad row rolls the whole import back and the old data stays.
 */
export async function importBackup(
  ctx: LocalContext,
  backup: Backup,
): Promise<void> {
  await ctx.db.transaction(async (tx) => {
    for (const table of [...V1_TABLES].reverse()) {
      await tx.run(`DELETE FROM ${table}`);
    }
    for (const table of V1_TABLES) {
      const known = await columnsOf(tx, table);
      for (const row of backup.tables[table]) {
        const cols = Object.keys(row);
        const unknown = cols.find((c) => !known.has(c));
        if (unknown)
          throw new Error(`backup_unknown_column:${table}.${unknown}`);
        await tx.run(
          `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
          cols.map((c) => row[c] ?? null),
        );
      }
    }
  });
}

/** Backup files an earlier share left in the cache; never the one in use. */
export function staleCacheBackups(names: string[], keep: string): string[] {
  return names.filter(
    (name) => name !== keep && /^qalb-saleem-backup-.*\.json$/.test(name),
  );
}
