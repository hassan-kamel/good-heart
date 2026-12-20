import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { DayItems, DayPatchResult } from '../lib/types';
import {
  flushOutbox,
  flushablePayloadsForDay,
  type ClassifyFlushError,
} from '../lib/outbox/flush';
import { applyOutboxPatches, mergeDayItems } from '../lib/outbox/merge';
import { createMemoryOutbox } from '../lib/outbox/memory';

const dayKey = '2026-12-03';

function patchResult(items: DayItems): DayPatchResult {
  return {
    date: dayKey,
    total: 10,
    percent: 10,
    isPerfect: false,
    tier: null,
    xpEarned: 0,
    lockedAt: null,
    items,
    xpDelta: 0,
    questsCompleted: [],
  };
}

describe('outbox merge', () => {
  test('mergeDayItems deep-merges fard without dropping siblings', () => {
    const base: DayItems = { fard: { fajr: 'jamaah', dhuhr: 'alone' } };
    const patch: DayItems = { fard: { asr: 'missed' } };
    assert.deepEqual(mergeDayItems(base, patch).fard, {
      fajr: 'jamaah',
      dhuhr: 'alone',
      asr: 'missed',
    });
  });

  test('applyOutboxPatches is left-to-right deterministic', () => {
    const merged = applyOutboxPatches({}, [
      { fard: { fajr: 'alone' } },
      { fard: { fajr: 'jamaah', dhuhr: 'alone' } },
      { sunnah: { fajr: true } },
    ]);
    assert.deepEqual(merged.fard, { fajr: 'jamaah', dhuhr: 'alone' });
    assert.equal(merged.sunnah?.fajr, true);
  });
});

describe('memory outbox enqueue order', () => {
  test('sequences are monotonic per day and independent across days', async () => {
    const repo = createMemoryOutbox();
    const a = await repo.enqueue({
      dayKey,
      payload: { fard: { fajr: 'jamaah' } },
      operationId: 'a',
    });
    const b = await repo.enqueue({
      dayKey,
      payload: { fard: { dhuhr: 'alone' } },
      operationId: 'b',
    });
    const other = await repo.enqueue({
      dayKey: '2026-12-04',
      payload: { fard: { fajr: 'missed' } },
      operationId: 'c',
    });
    assert.equal(a.sequence, 1);
    assert.equal(b.sequence, 2);
    assert.equal(other.sequence, 1);
    const flushable = await repo.listFlushable();
    assert.deepEqual(
      flushable.map((op) => op.operationId),
      ['a', 'b', 'c'],
    );
  });
});

describe('flushOutbox', () => {
  const classify: ClassifyFlushError = (err) => {
    const e = err as { kind?: string; message?: string; status?: number };
    if (e.kind === 'day_locked') {
      return { kind: 'day_locked', status: 423, message: 'day_locked' };
    }
    if (e.kind === 'transport') {
      return { kind: 'transport', message: e.message ?? 'offline' };
    }
    if (typeof e.status === 'number') {
      return { kind: 'other', message: e.message ?? 'fail', status: e.status };
    }
    return { kind: 'other', message: e.message ?? 'fail' };
  };

  test('replays pending ops in sequence and deletes synced rows', async () => {
    const repo = createMemoryOutbox();
    await repo.enqueue({
      dayKey,
      payload: { fard: { fajr: 'jamaah' } },
      operationId: '1',
    });
    await repo.enqueue({
      dayKey,
      payload: { fard: { dhuhr: 'alone' } },
      operationId: '2',
    });
    const seen: string[] = [];
    const result = await flushOutbox(
      repo,
      async (_date, items) => {
        seen.push(JSON.stringify(items.fard));
        return patchResult(items);
      },
      classify,
    );
    assert.deepEqual(seen, [
      JSON.stringify({ fajr: 'jamaah' }),
      JSON.stringify({ dhuhr: 'alone' }),
    ]);
    assert.equal(result.synced.length, 2);
    assert.equal((await repo.listFlushable()).length, 0);
  });

  test('day_locked marks the day rejected and skips later ops for that day', async () => {
    const repo = createMemoryOutbox();
    await repo.enqueue({
      dayKey,
      payload: { fard: { fajr: 'jamaah' } },
      operationId: '1',
    });
    await repo.enqueue({
      dayKey,
      payload: { fard: { dhuhr: 'alone' } },
      operationId: '2',
    });
    await repo.enqueue({
      dayKey: '2026-12-04',
      payload: { fard: { asr: 'jamaah' } },
      operationId: '3',
    });
    let calls = 0;
    const result = await flushOutbox(
      repo,
      async (date) => {
        calls += 1;
        if (date === dayKey) {
          throw { kind: 'day_locked', status: 423, message: 'day_locked' };
        }
        return patchResult({ fard: { asr: 'jamaah' } });
      },
      classify,
    );
    assert.equal(calls, 2); // one fail for dayKey, one success for next day
    assert.equal(result.rejectedLocked.length, 1);
    assert.equal(result.synced.length, 1);
    const rejected = await repo.listByStatus('rejected_locked');
    assert.equal(rejected.length, 2); // both ops for sealed day
    assert.ok(rejected.every((op) => op.dayKey === dayKey));
  });

  test('transport error stops flush to preserve order', async () => {
    const repo = createMemoryOutbox();
    await repo.enqueue({
      dayKey,
      payload: { fard: { fajr: 'jamaah' } },
      operationId: '1',
    });
    await repo.enqueue({
      dayKey,
      payload: { fard: { dhuhr: 'alone' } },
      operationId: '2',
    });
    const result = await flushOutbox(
      repo,
      async () => {
        throw { kind: 'transport', message: 'offline' };
      },
      classify,
    );
    assert.equal(result.failed.length, 1);
    const pending = await repo.listFlushable();
    assert.equal(pending.length, 2);
    assert.equal(pending[0]?.status, 'pending');
    assert.equal(pending[0]?.retryCount, 1);
  });
});

describe('flushablePayloadsForDay', () => {
  test('returns ordered payloads for optimistic fold', async () => {
    const repo = createMemoryOutbox();
    await repo.enqueue({
      dayKey,
      payload: { fard: { fajr: 'alone' } },
    });
    await repo.enqueue({
      dayKey,
      payload: { fard: { fajr: 'jamaah' } },
    });
    const ops = await repo.listByDay(dayKey);
    const patches = flushablePayloadsForDay(ops, dayKey);
    assert.deepEqual(applyOutboxPatches({}, patches).fard, {
      fajr: 'jamaah',
    });
  });
});
