/**
 * Coalesces backup requests: saves come in bursts (five quick taps), so the
 * folder is written at most once per gap, right away on `flush` (the app
 * going to the background), and at once on `runNow` (a folder just chosen).
 * Runs never overlap: each waits for the one before. A failed run never
 * blocks later ones.
 */
export function createBackupScheduler(
  deps: {
    run: () => Promise<void>;
    now: () => number;
    setTimer: (fn: () => void, ms: number) => unknown;
    clearTimer: (timer: unknown) => void;
  },
  minGapMs = 10_000,
): { request(): void; flush(): Promise<void>; runNow(): Promise<void> } {
  let timer: unknown = null;
  let pending = false;
  let chain: Promise<void> = Promise.resolve();

  const enqueue = (): Promise<void> => {
    chain = chain.then(() => deps.run().catch(() => undefined));
    return chain;
  };

  const flush = (): Promise<void> => {
    if (timer !== null) {
      deps.clearTimer(timer);
      timer = null;
    }
    if (!pending) return chain;
    pending = false;
    return enqueue();
  };

  return {
    request() {
      pending = true;
      if (timer === null) {
        timer = deps.setTimer(() => {
          timer = null;
          void flush();
        }, minGapMs);
      }
    },
    flush,
    runNow() {
      if (timer !== null) {
        deps.clearTimer(timer);
        timer = null;
      }
      pending = false;
      return enqueue();
    },
  };
}
