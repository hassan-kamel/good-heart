import type { DayOutboxRepository } from './repository';
import type { EnqueueInput, OutboxOperation, OutboxStatus } from './types';

function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `op-${Date.now()}-${Math.random()}`
  );
}

function sortOps(a: OutboxOperation, b: OutboxOperation): number {
  if (a.dayKey !== b.dayKey) return a.dayKey.localeCompare(b.dayKey);
  return a.sequence - b.sequence;
}

/** In-memory outbox for tests and SQLite-open fallback. */
export function createMemoryOutbox(): DayOutboxRepository {
  const rows = new Map<string, OutboxOperation>();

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
    },

    async delete(operationId: string): Promise<void> {
      rows.delete(operationId);
    },

    async deleteByStatus(status: OutboxStatus): Promise<number> {
      let n = 0;
      for (const [id, row] of rows) {
        if (row.status === status) {
          rows.delete(id);
          n += 1;
        }
      }
      return n;
    },
  };
}
