import type { DayOutboxRepository } from './repository';
import type { EnqueueInput, OutboxOperation, OutboxStatus } from './types';

const STORAGE_KEY = 'sidq.day-outbox.v1';

/**
 * Web static export cannot reliably load expo-sqlite's WASM through Metro.
 * Persist the same outbox shape in localStorage so reconnect replay still
 * survives a refresh on the web tester; native keeps Expo SQLite.
 */
function readRows(): OutboxOperation[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OutboxOperation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRows(rows: OutboxOperation[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

function sortOps(a: OutboxOperation, b: OutboxOperation): number {
  if (a.dayKey !== b.dayKey) return a.dayKey.localeCompare(b.dayKey);
  return a.sequence - b.sequence;
}

function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `op-${Date.now()}-${Math.random()}`
  );
}

export async function openSqliteOutbox(): Promise<DayOutboxRepository> {
  const rows = new Map<string, OutboxOperation>(
    readRows().map((row) => [row.operationId, row]),
  );
  const persist = () => writeRows([...rows.values()].sort(sortOps));

  return {
    async enqueue(input: EnqueueInput): Promise<OutboxOperation> {
      const now = (input.now ?? new Date()).toISOString();
      let maxSeq = 0;
      for (const row of rows.values()) {
        if (row.dayKey === input.dayKey && row.sequence > maxSeq) {
          maxSeq = row.sequence;
        }
      }
      const op: OutboxOperation = {
        operationId: input.operationId ?? newId(),
        dayKey: input.dayKey,
        sequence: maxSeq + 1,
        payload: input.payload,
        status: 'pending',
        retryCount: 0,
        lastError: null,
        createdAt: now,
        updatedAt: now,
      };
      rows.set(op.operationId, op);
      persist();
      return op;
    },

    async listFlushable(): Promise<OutboxOperation[]> {
      return [...rows.values()]
        .filter((r) => r.status === 'pending' || r.status === 'syncing')
        .sort(sortOps);
    },

    async listByDay(dayKey: string): Promise<OutboxOperation[]> {
      return [...rows.values()]
        .filter((r) => r.dayKey === dayKey)
        .sort(sortOps);
    },

    async listByStatus(status: OutboxStatus): Promise<OutboxOperation[]> {
      return [...rows.values()]
        .filter((r) => r.status === status)
        .sort(sortOps);
    },

    async countByStatus(status: OutboxStatus): Promise<number> {
      let n = 0;
      for (const row of rows.values()) {
        if (row.status === status) n += 1;
      }
      return n;
    },

    async markStatus(
      operationId: string,
      status: OutboxStatus,
      extra?: { lastError?: string | null; bumpRetry?: boolean },
    ): Promise<void> {
      const row = rows.get(operationId);
      if (!row) return;
      rows.set(operationId, {
        ...row,
        status,
        lastError:
          extra && 'lastError' in extra
            ? (extra.lastError ?? null)
            : row.lastError,
        retryCount: extra?.bumpRetry ? row.retryCount + 1 : row.retryCount,
        updatedAt: new Date().toISOString(),
      });
      persist();
    },

    async rejectDayLocked(dayKey: string, lastError: string): Promise<void> {
      const now = new Date().toISOString();
      for (const [id, row] of rows) {
        if (
          row.dayKey === dayKey &&
          (row.status === 'pending' ||
            row.status === 'syncing' ||
            row.status === 'failed')
        ) {
          rows.set(id, {
            ...row,
            status: 'rejected_locked',
            lastError,
            updatedAt: now,
          });
        }
      }
      persist();
    },

    async delete(operationId: string): Promise<void> {
      rows.delete(operationId);
      persist();
    },

    async deleteByStatus(status: OutboxStatus): Promise<number> {
      let n = 0;
      for (const [id, row] of rows) {
        if (row.status === status) {
          rows.delete(id);
          n += 1;
        }
      }
      persist();
      return n;
    },
  };
}
