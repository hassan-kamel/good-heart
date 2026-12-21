/** What the five-prayers flame card says under the streak. */
export type HeroLine =
  | { kind: 'progress'; prayed: number }
  | { kind: 'kept'; day: number }
  | { kind: 'keepGoing'; day: number };

export function heroLine(input: {
  prayedToday: number;
  keptToday: boolean;
  current: number;
}): HeroLine {
  if (input.keptToday) return { kind: 'kept', day: input.current };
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
