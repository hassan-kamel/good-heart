/**
 * Coalesces backup requests: saves come in bursts (five quick taps), so the
 * folder is written at most once per gap, and right away on `flush` (the
 * app going to the background). A failed run never blocks later ones.
 */
export function createBackupScheduler(
  deps: {
    run: () => Promise<void>;
    now: () => number;
    setTimer: (fn: () => void, ms: number) => unknown;
    clearTimer: (timer: unknown) => void;
  },
  minGapMs = 10_000,
): { request(): void; flush(): Promise<void> } {
  let timer: unknown = null;
  let pending = false;
  let running: Promise<void> | null = null;

  const runNow = async (): Promise<void> => {
    if (timer !== null) {
      deps.clearTimer(timer);
      timer = null;
    }
    if (!pending) return;
    pending = false;
    if (running) await running;
    running = deps
      .run()
      .catch(() => undefined)
      .finally(() => {
        running = null;
      });
    await running;
  };

  return {
    request() {
      pending = true;
      if (timer === null) {
        timer = deps.setTimer(() => {
          timer = null;
          void runNow();
        }, minGapMs);
      }
    },
    flush: runNow,
  };
}
