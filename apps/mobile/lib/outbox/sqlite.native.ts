import * as SQLite from 'expo-sqlite';
import type { DayItems } from '../types';
import type { DayOutboxRepository } from './repository';
import type { EnqueueInput, OutboxOperation, OutboxStatus } from './types';

const DB_NAME = 'sidq-day-outbox.db';

type OutboxRow = {
  operation_id: string;
  day_key: string;
  sequence: number;
  payload_json: string;
  status: string;
  retry_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `op-${Date.now()}-${Math.random()}`
  );
}

function parsePayload(json: string): DayItems {
  return JSON.parse(json) as DayItems;
}

function mapRow(row: OutboxRow): OutboxOperation {
  return {
    operationId: row.operation_id,
    dayKey: row.day_key,
    sequence: row.sequence,
    payload: parsePayload(row.payload_json),
    status: row.status as OutboxStatus,
    retryCount: row.retry_count,
    lastError: row.last_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS day_outbox (
      operation_id TEXT PRIMARY KEY NOT NULL,
      day_key TEXT NOT NULL,
      sequence INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL,
      retry_count INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS day_outbox_day_seq
      ON day_outbox(day_key, sequence);
    CREATE INDEX IF NOT EXISTS day_outbox_status
      ON day_outbox(status);
  `);
}

/**
 * Expo SQLite-backed outbox. Call once at app start; share the repository.
 */
export async function openSqliteOutbox(
  databaseName: string = DB_NAME,
): Promise<DayOutboxRepository> {
  const db = await SQLite.openDatabaseAsync(databaseName);
  await migrate(db);

  return {
    async enqueue(input: EnqueueInput): Promise<OutboxOperation> {
      const now = (input.now ?? new Date()).toISOString();
      const operationId = input.operationId ?? newId();
      const max = await db.getFirstAsync<{ max_seq: number | null }>(
        'SELECT MAX(sequence) AS max_seq FROM day_outbox WHERE day_key = ?',
        [input.dayKey],
      );
      const sequence = (max?.max_seq ?? 0) + 1;
      const payloadJson = JSON.stringify(input.payload);
      await db.runAsync(
        `INSERT INTO day_outbox (
          operation_id, day_key, sequence, payload_json, status,
          retry_count, last_error, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'pending', 0, NULL, ?, ?)`,
        [operationId, input.dayKey, sequence, payloadJson, now, now],
      );
      return {
        operationId,
        dayKey: input.dayKey,
        sequence,
        payload: input.payload,
        status: 'pending',
        retryCount: 0,
        lastError: null,
        createdAt: now,
        updatedAt: now,
      };
    },

    async listFlushable(): Promise<OutboxOperation[]> {
      const rows = await db.getAllAsync<OutboxRow>(
        `SELECT * FROM day_outbox
         WHERE status IN ('pending', 'syncing')
         ORDER BY day_key ASC, sequence ASC`,
      );
      return rows.map(mapRow);
    },

    async listByDay(dayKey: string): Promise<OutboxOperation[]> {
      const rows = await db.getAllAsync<OutboxRow>(
        `SELECT * FROM day_outbox
         WHERE day_key = ?
         ORDER BY sequence ASC`,
        [dayKey],
      );
      return rows.map(mapRow);
    },

    async listByStatus(status: OutboxStatus): Promise<OutboxOperation[]> {
      const rows = await db.getAllAsync<OutboxRow>(
        `SELECT * FROM day_outbox
         WHERE status = ?
         ORDER BY day_key ASC, sequence ASC`,
        [status],
      );
      return rows.map(mapRow);
    },

    async countByStatus(status: OutboxStatus): Promise<number> {
      const row = await db.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM day_outbox WHERE status = ?',
        [status],
      );
      return row?.n ?? 0;
    },

    async markStatus(
      operationId: string,
      status: OutboxStatus,
      extra?: { lastError?: string | null; bumpRetry?: boolean },
    ): Promise<void> {
      const now = new Date().toISOString();
      if (extra?.bumpRetry) {
        if (extra && 'lastError' in extra) {
          await db.runAsync(
            `UPDATE day_outbox
             SET status = ?, last_error = ?, retry_count = retry_count + 1,
                 updated_at = ?
             WHERE operation_id = ?`,
            [status, extra.lastError ?? null, now, operationId],
          );
        } else {
          await db.runAsync(
            `UPDATE day_outbox
             SET status = ?, retry_count = retry_count + 1, updated_at = ?
             WHERE operation_id = ?`,
            [status, now, operationId],
          );
        }
        return;
      }
      if (extra && 'lastError' in extra) {
        await db.runAsync(
          `UPDATE day_outbox
           SET status = ?, last_error = ?, updated_at = ?
           WHERE operation_id = ?`,
          [status, extra.lastError ?? null, now, operationId],
        );
        return;
      }
      await db.runAsync(
        `UPDATE day_outbox SET status = ?, updated_at = ? WHERE operation_id = ?`,
        [status, now, operationId],
      );
    },

    async rejectDayLocked(dayKey: string, lastError: string): Promise<void> {
      const now = new Date().toISOString();
      await db.runAsync(
        `UPDATE day_outbox
         SET status = 'rejected_locked', last_error = ?, updated_at = ?
         WHERE day_key = ?
           AND status IN ('pending', 'syncing', 'failed')`,
        [lastError, now, dayKey],
      );
    },

    async delete(operationId: string): Promise<void> {
      await db.runAsync('DELETE FROM day_outbox WHERE operation_id = ?', [
        operationId,
      ]);
    },

    async deleteByStatus(status: OutboxStatus): Promise<number> {
      const result = await db.runAsync(
        'DELETE FROM day_outbox WHERE status = ?',
        [status],
      );
      return result.changes;
    },
  };
}
