import type { DayItems, DayPatchResult } from '../types';
import type { DayOutboxRepository } from './repository';
import type { OutboxOperation } from './types';

export type FlushPatchFn = (
  dayKey: string,
  items: DayItems,
) => Promise<DayPatchResult>;

export type FlushDayLockedError = {
  kind: 'day_locked';
  status: 423;
  message: string;
};

export type FlushTransportError = {
  kind: 'transport';
  message: string;
};

export type FlushOtherError = {
  kind: 'other';
  status?: number;
  message: string;
};

export type FlushOpError =
  FlushDayLockedError | FlushTransportError | FlushOtherError;

export type FlushResult = {
  synced: OutboxOperation[];
  rejectedLocked: OutboxOperation[];
  failed: OutboxOperation[];
  /** Last successful server result per dayKey (for UI refresh). */
  lastResultByDay: Record<string, DayPatchResult>;
};

export type ClassifyFlushError = (err: unknown) => FlushOpError;

/**
 * Flush pending ops in deterministic order (dayKey, sequence).
 * Stops a day on day_locked (marks remaining for that day rejected).
 * Stops the whole flush on transport errors so order is preserved.
 */
export async function flushOutbox(
  repo: DayOutboxRepository,
  patch: FlushPatchFn,
  classify: ClassifyFlushError,
): Promise<FlushResult> {
  const result: FlushResult = {
    synced: [],
    rejectedLocked: [],
    failed: [],
    lastResultByDay: {},
  };

  const queue = await repo.listFlushable();
  const skippedDays = new Set<string>();

  for (const op of queue) {
    if (skippedDays.has(op.dayKey)) continue;

    await repo.markStatus(op.operationId, 'syncing');
    try {
      const server = await patch(op.dayKey, op.payload);
      await repo.delete(op.operationId);
      result.synced.push({ ...op, status: 'synced' });
      result.lastResultByDay[op.dayKey] = server;
    } catch (err) {
      const classified = classify(err);
      if (classified.kind === 'day_locked') {
        await repo.rejectDayLocked(op.dayKey, classified.message);
        skippedDays.add(op.dayKey);
        result.rejectedLocked.push({
          ...op,
          status: 'rejected_locked',
          lastError: classified.message,
        });
        continue;
      }
      if (classified.kind === 'transport') {
        await repo.markStatus(op.operationId, 'pending', {
          lastError: classified.message,
          bumpRetry: true,
        });
        result.failed.push({
          ...op,
          status: 'pending',
          lastError: classified.message,
        });
        // Preserve order: do not continue past a transport failure.
        break;
      }
      await repo.markStatus(op.operationId, 'failed', {
        lastError: classified.message,
        bumpRetry: true,
      });
      result.failed.push({
        ...op,
        status: 'failed',
        lastError: classified.message,
      });
      // Non-transport API errors: skip remaining for this day so later days
      // can still flush; caller can surface the failed row.
      skippedDays.add(op.dayKey);
    }
  }

  return result;
}

/**
 * Ops that still need to be folded into the local day view after a server
 * refresh (pending / syncing / failed; not yet accepted or locked-rejected).
 */
export function flushablePayloadsForDay(
  ops: readonly OutboxOperation[],
  dayKey: string,
): DayItems[] {
  return ops
    .filter(
      (op) =>
        op.dayKey === dayKey &&
        (op.status === 'pending' ||
          op.status === 'syncing' ||
          op.status === 'failed'),
    )
    .sort((a, b) => a.sequence - b.sequence)
    .map((op) => op.payload);
}
