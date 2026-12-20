import type { DayItems } from '../types';

/**
 * Durable day-write queue statuses.
 * `rejected_locked` is set when the server returns 423 / day_locked on flush
 * (receipt time after midnight), even if the edit was created earlier offline.
 */
export type OutboxStatus =
  'pending' | 'syncing' | 'synced' | 'rejected_locked' | 'failed';

export type OutboxOperation = {
  operationId: string;
  dayKey: string;
  /** Monotonic per dayKey; flush refuses to skip or reorder. */
  sequence: number;
  payload: DayItems;
  status: OutboxStatus;
  retryCount: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EnqueueInput = {
  dayKey: string;
  payload: DayItems;
  operationId?: string;
  now?: Date;
};

/** Assumption: one active device per account (see plans/06-mobile.md). */
export const OUTBOX_ASSUMPTION = 'one_device_per_account' as const;
