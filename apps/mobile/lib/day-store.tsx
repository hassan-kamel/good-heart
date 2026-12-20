import {
  computeScore,
  dayTier,
  isPerfect,
  type QuranTierPages,
} from '@good-heart/core';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import {
  ApiError,
  fetchDay,
  fetchJourney,
  fetchMe,
  fetchStreaks,
  fetchToday,
  patchDayItems,
} from './api';
import { copy } from './copy';
import { addDaysIso } from './format';
import {
  applyOutboxPatches,
  flushablePayloadsForDay,
  flushOutbox,
  getDayOutbox,
  isOnline,
  isTransportError,
  mergeDayItems,
  subscribeOnline,
  type ClassifyFlushError,
  type DayOutboxRepository,
} from './outbox';
import type {
  DayItems,
  DayPatchResult,
  JourneyData,
  MeData,
  PastDay,
  StreaksData,
  TodayDay,
} from './types';

type DayState = {
  day: TodayDay | null;
  me: MeData | null;
  streaks: StreaksData | null;
  journey: JourneyData | null;
  /** Yesterday's sealed day, for the Today card and "عن أمس". */
  yesterday: PastDay | null;
  loading: boolean;
  error: string | null;
  lastSave: DayPatchResult | null;
  /** Pending / syncing / failed outbox rows waiting for the network. */
  pendingCount: number;
  /** Rows rejected after midnight (423 day_locked) awaiting user dismiss. */
  rejectedCount: number;
};

type DayStore = DayState & {
  refresh: () => Promise<void>;
  /** Clear save celebration after the owner has seen it. */
  clearLastSave: () => void;
  /** PATCH the given items; returns the server result or throws a user-facing Error. */
  save: (items: DayItems) => Promise<DayPatchResult>;
  /** Replay the durable outbox (safe to call often; serialized). */
  flushPending: () => Promise<void>;
  /** Drop rejected_locked rows after the owner acknowledges midnight seal. */
  dismissRejected: () => Promise<void>;
};

const DayContext = createContext<DayStore | null>(null);

const classifyFlushError: ClassifyFlushError = (err) => {
  if (err instanceof ApiError && err.status === 423) {
    return {
      kind: 'day_locked',
      status: 423,
      message: err.code === 'day_locked' ? err.code : copy.dayLocked,
    };
  }
  if (isTransportError(err)) {
    return {
      kind: 'transport',
      message: err instanceof Error ? err.message : copy.offlineQueued,
    };
  }
  if (err instanceof ApiError) {
    return {
      kind: 'other',
      status: err.status,
      message: err.message,
    };
  }
  return {
    kind: 'other',
    message: err instanceof Error ? err.message : copy.saveFailed,
  };
};

function scoreContext(me: MeData | null) {
  return {
    jamaahExpected: me?.jamaahExpected ?? true,
    quranTierPages: (me?.quranTier ?? 1) as QuranTierPages,
  };
}

function optimisticPatchResult(
  date: string,
  previous: TodayDay,
  merged: DayItems,
  me: MeData | null,
): DayPatchResult {
  const score = computeScore(merged, scoreContext(me));
  return {
    date,
    total: score.total,
    percent: score.percent,
    isPerfect: isPerfect(merged, scoreContext(me)),
    tier: dayTier(merged, scoreContext(me)),
    xpEarned: previous.xpEarned,
    lockedAt: null,
    items: merged,
    breakdown: score.parts,
    xpDelta: 0,
    questsCompleted: [],
  };
}

function applyServerDay(result: DayPatchResult): TodayDay {
  return {
    date: result.date,
    total: result.total,
    percent: result.percent,
    isPerfect: result.isPerfect,
    tier: result.tier,
    xpEarned: result.xpEarned,
    lockedAt: result.lockedAt,
    items: result.items,
    ...(result.breakdown ? { breakdown: result.breakdown } : {}),
  };
}

/**
 * One owner for today's day, profile, streaks and journey so every Qalb Saleem
 * screen (and the tab badge) shows the same server state after a save.
 * Offline writes land in the SQLite day outbox and replay in order on reconnect.
 */
export function DayProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DayState>({
    day: null,
    me: null,
    streaks: null,
    journey: null,
    yesterday: null,
    loading: true,
    error: null,
    lastSave: null,
    pendingCount: 0,
    rejectedCount: 0,
  });
  const dayRef = useRef<TodayDay | null>(null);
  const meRef = useRef<MeData | null>(null);
  const refreshInFlight = useRef<Promise<void> | null>(null);
  const flushInFlight = useRef<Promise<void> | null>(null);
  const outboxRef = useRef<DayOutboxRepository | null>(null);

  const refreshOutboxCounts = useCallback(async () => {
    const repo = outboxRef.current ?? (await getDayOutbox());
    outboxRef.current = repo;
    const [pending, syncing, failed, rejected] = await Promise.all([
      repo.countByStatus('pending'),
      repo.countByStatus('syncing'),
      repo.countByStatus('failed'),
      repo.countByStatus('rejected_locked'),
    ]);
    setState((s) => ({
      ...s,
      pendingCount: pending + syncing + failed,
      rejectedCount: rejected,
    }));
  }, []);

  const foldOutboxOntoDay = useCallback(
    async (day: TodayDay, repo: DayOutboxRepository): Promise<TodayDay> => {
      const ops = await repo.listByDay(day.date);
      const patches = flushablePayloadsForDay(ops, day.date);
      if (patches.length === 0) return day;
      const merged = applyOutboxPatches(day.items, patches);
      const score = computeScore(merged, scoreContext(meRef.current));
      return {
        ...day,
        items: merged,
        total: score.total,
        percent: score.percent,
        isPerfect: isPerfect(merged, scoreContext(meRef.current)),
        tier: dayTier(merged, scoreContext(meRef.current)),
        breakdown: score.parts,
      };
    },
    [],
  );

  const refresh = useCallback(async () => {
    if (refreshInFlight.current) return refreshInFlight.current;
    setState((s) => ({ ...s, error: null }));
    const run = (async () => {
      try {
        const repo = outboxRef.current ?? (await getDayOutbox());
        outboxRef.current = repo;
        const [dayRaw, me, streaks, journey] = await Promise.all([
          fetchToday(),
          fetchMe(),
          fetchStreaks(),
          fetchJourney(),
        ]);
        meRef.current = me;
        const day = await foldOutboxOntoDay(dayRaw, repo);
        dayRef.current = day;
        setState((s) => ({
          ...s,
          day,
          me,
          streaks,
          journey,
          loading: false,
        }));
        // Best effort: an older API without GET /days/:date just hides the card.
        const yesterday = await fetchDay(addDaysIso(day.date, -1)).catch(
          () => null,
        );
        setState((s) => ({ ...s, yesterday }));
        await refreshOutboxCounts();
      } catch (err) {
        setState((s) => ({
          ...s,
          loading: false,
          error: err instanceof Error ? err.message : copy.saveFailed,
        }));
      } finally {
        refreshInFlight.current = null;
      }
    })();
    refreshInFlight.current = run;
    return run;
  }, [foldOutboxOntoDay, refreshOutboxCounts]);

  const clearLastSave = useCallback(() => {
    setState((s) => ({ ...s, lastSave: null }));
  }, []);

  const flushPending = useCallback(async () => {
    if (flushInFlight.current) return flushInFlight.current;
    const run = (async () => {
      const online = await isOnline();
      if (!online) return;
      const repo = outboxRef.current ?? (await getDayOutbox());
      outboxRef.current = repo;
      const flushable = await repo.listFlushable();
      if (flushable.length === 0) {
        await refreshOutboxCounts();
        return;
      }
      const result = await flushOutbox(repo, patchDayItems, classifyFlushError);
      for (const [date, server] of Object.entries(result.lastResultByDay)) {
        if (dayRef.current?.date === date) {
          let day = applyServerDay(server);
          day = await foldOutboxOntoDay(day, repo);
          dayRef.current = day;
          setState((s) => ({
            ...s,
            day,
            lastSave: server,
            error: null,
          }));
        }
      }
      if (result.rejectedLocked.length > 0) {
        // Midnight seal: pull server truth so locked UI matches.
        await refresh();
      } else if (result.synced.length > 0) {
        const [streaks, journey] = await Promise.all([
          fetchStreaks().catch(() => null),
          fetchJourney().catch(() => null),
        ]);
        setState((s) => ({
          ...s,
          ...(streaks ? { streaks } : {}),
          ...(journey ? { journey } : {}),
        }));
      }
      await refreshOutboxCounts();
    })().finally(() => {
      flushInFlight.current = null;
    });
    flushInFlight.current = run;
    return run;
  }, [foldOutboxOntoDay, refresh, refreshOutboxCounts]);

  const enqueueOffline = useCallback(
    async (items: DayItems): Promise<DayPatchResult> => {
      const current = dayRef.current;
      if (!current) throw new Error(copy.saveFailed);
      const repo = outboxRef.current ?? (await getDayOutbox());
      outboxRef.current = repo;
      await repo.enqueue({ dayKey: current.date, payload: items });
      const merged = mergeDayItems(current.items, items);
      const result = optimisticPatchResult(
        current.date,
        current,
        merged,
        meRef.current,
      );
      const day = applyServerDay(result);
      dayRef.current = day;
      setState((s) => ({
        ...s,
        day,
        lastSave: result,
        error: null,
      }));
      await refreshOutboxCounts();
      return result;
    },
    [refreshOutboxCounts],
  );

  const save = useCallback(
    async (items: DayItems) => {
      const current = dayRef.current;
      if (!current) throw new Error(copy.saveFailed);

      const online = await isOnline();
      if (!online) {
        return enqueueOffline(items);
      }

      try {
        const result = await patchDayItems(current.date, items);
        const day = applyServerDay(result);
        dayRef.current = day;
        setState((s) => ({ ...s, day, lastSave: result, error: null }));
        const [streaks, journey] = await Promise.all([
          fetchStreaks(),
          fetchJourney(),
        ]);
        setState((s) => ({ ...s, streaks, journey }));
        // Catch up any older queued ops now that the network worked.
        void flushPending();
        return result;
      } catch (err) {
        if (err instanceof ApiError && err.status === 423) {
          await refresh();
          throw new Error(copy.dayLocked);
        }
        if (isTransportError(err)) {
          return enqueueOffline(items);
        }
        throw err instanceof Error ? err : new Error(copy.saveFailed);
      }
    },
    [enqueueOffline, flushPending, refresh],
  );

  const dismissRejected = useCallback(async () => {
    const repo = outboxRef.current ?? (await getDayOutbox());
    outboxRef.current = repo;
    await repo.deleteByStatus('rejected_locked');
    await refreshOutboxCounts();
  }, [refreshOutboxCounts]);

  useEffect(() => {
    void (async () => {
      outboxRef.current = await getDayOutbox();
      await refresh();
      void flushPending();
    })();
  }, [refresh, flushPending]);

  // Foreground: civil-day rollover refresh + outbox flush.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      const cached = dayRef.current;
      const zone = meRef.current?.timeZone;
      if (!cached || !zone) {
        void refresh();
        return;
      }
      if (localCivilDate(zone) !== cached.date) {
        void refresh().then(() => flushPending());
        return;
      }
      void flushPending();
    });
    return () => sub.remove();
  }, [refresh, flushPending]);

  // Reconnect: deterministic replay.
  useEffect(() => {
    return subscribeOnline((online) => {
      if (online) void flushPending();
    });
  }, [flushPending]);

  const value = useMemo<DayStore>(
    () => ({
      ...state,
      refresh,
      save,
      clearLastSave,
      flushPending,
      dismissRejected,
    }),
    [state, refresh, save, clearLastSave, flushPending, dismissRejected],
  );

  return <DayContext.Provider value={value}>{children}</DayContext.Provider>;
}

export function useDay(): DayStore {
  const store = useContext(DayContext);
  if (!store) throw new Error('useDay must be used inside DayProvider');
  return store;
}

/** Civil YYYY-MM-DD in the owner's zone (same idea as API `localDateString`). */
function localCivilDate(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
