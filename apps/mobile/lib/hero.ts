import type { TodayStreakStatus } from './types';

/** What the five-prayers flame card says under the streak. */
export type HeroLine =
  | { kind: 'progress'; prayed: number }
  | { kind: 'kept'; day: number }
  | { kind: 'keepGoing'; day: number }
  | { kind: 'rest' }
  | { kind: 'broken' };

export function heroLine(input: {
  prayedToday: number;
  todayStatus: TodayStreakStatus;
  current: number;
}): HeroLine {
  if (input.todayStatus === 'done') return { kind: 'kept', day: input.current };
  // An exempt day neither counts nor breaks: no "N of 5" to chase.
  if (input.todayStatus === 'rest') return { kind: 'rest' };
  // A missed prayer already settled today: "keep it going" would mislead.
  if (input.todayStatus === 'broken') return { kind: 'broken' };
  if (input.current > 0) return { kind: 'keepGoing', day: input.current + 1 };
  return { kind: 'progress', prayed: input.prayedToday };
}

/** True the first time today's five become all prayed; once per local day. */
export function shouldCelebrateFive(input: {
  wasAllPrayed: boolean;
  isAllPrayed: boolean;
  date: string;
  celebratedOn: string | null;
}): boolean {
  return (
    !input.wasAllPrayed &&
    input.isAllPrayed &&
    input.celebratedOn !== input.date
  );
}
