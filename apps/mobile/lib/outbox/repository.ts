import type { EnqueueInput, OutboxOperation, OutboxStatus } from './types';

/**
 * Durable outbox storage. SQLite is the production backend; memory is for
 * unit tests and as a last-resort fallback when SQLite cannot open.
 */
export type DayOutboxRepository = {
  enqueue(input: EnqueueInput): Promise<OutboxOperation>;
  /** Pending (and optionally syncing) ops, ordered by dayKey then sequence. */
  listFlushable(): Promise<OutboxOperation[]>;
  listByDay(dayKey: string): Promise<OutboxOperation[]>;
  listByStatus(status: OutboxStatus): Promise<OutboxOperation[]>;
  countByStatus(status: OutboxStatus): Promise<number>;
  markStatus(
    operationId: string,
    status: OutboxStatus,
    extra?: { lastError?: string | null; bumpRetry?: boolean },
  ): Promise<void>;
  /** Mark every flushable op for a day as rejected_locked (day sealed). */
  rejectDayLocked(dayKey: string, lastError: string): Promise<void>;
  delete(operationId: string): Promise<void>;
  deleteByStatus(status: OutboxStatus): Promise<number>;
};
