import { createMemoryOutbox } from './memory';
import type { DayOutboxRepository } from './repository';

export { mergeDayItems, applyOutboxPatches } from './merge';
export {
  flushOutbox,
  flushablePayloadsForDay,
  type ClassifyFlushError,
  type FlushPatchFn,
  type FlushResult,
} from './flush';
export { isOnline, isTransportError, subscribeOnline } from './network';
export type { DayOutboxRepository } from './repository';
export {
  OUTBOX_ASSUMPTION,
  type EnqueueInput,
  type OutboxOperation,
  type OutboxStatus,
} from './types';
export { createMemoryOutbox } from './memory';

let singleton: Promise<DayOutboxRepository> | null = null;

/**
 * Shared outbox repository. Prefers Expo SQLite; falls back to memory if the
 * native/WASM module cannot open (e.g. some web static shells / Node tests).
 */
export function getDayOutbox(): Promise<DayOutboxRepository> {
  if (!singleton) {
    // Platform files: sqlite.native.ts (Expo SQLite) / sqlite.web.ts (localStorage).
    singleton = import('./sqlite')
      .then((mod) => mod.openSqliteOutbox())
      .catch(() => createMemoryOutbox());
  }
  return singleton;
}

/** Test helper: reset the singleton between cases. */
export function resetDayOutboxForTests(repo?: DayOutboxRepository): void {
  singleton = repo ? Promise.resolve(repo) : null;
}
