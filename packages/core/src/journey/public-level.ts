import { levelFor, stageFor, type JourneyStage } from './level-curve.js';

/**
 * Egyptian week starts Saturday local.
 * `weekStartIso` is the Saturday YYYY-MM-DD of the week containing `asOf`.
 */
export function egyptianWeekStart(asOf: string): string {
  const [y, m, d] = asOf.split('-').map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d!));
  // JS: 0=Sun … 6=Sat. Days since Saturday:
  const day = date.getUTCDay();
  const sinceSaturday = (day + 1) % 7; // Sat→0, Sun→1, … Fri→6
  date.setUTCDate(date.getUTCDate() - sinceSaturday);
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export type WeeklyLevelSnapshot = {
  weekStart: string;
  level: number;
  stageId: JourneyStage['id'];
  stageNameAr: string;
  /** XP frozen at week boundary for the public view. */
  snapshotXp: number;
};

/**
 * Public level/stage: weekly refresh only.
 * Mid-week XP changes do not alter the public snapshot until the next Saturday.
 */
export function publicLevelSnapshot(
  snapshotXpAtWeekStart: number,
  asOf: string,
): WeeklyLevelSnapshot {
  const weekStart = egyptianWeekStart(asOf);
  const level = levelFor(snapshotXpAtWeekStart);
  const stage = stageFor(level);
  return {
    weekStart,
    level,
    stageId: stage.id,
    stageNameAr: stage.nameAr,
    snapshotXp: snapshotXpAtWeekStart,
  };
}

/**
 * Whether `asOf` is in the same Egyptian week as `weekStart`.
 * Changing XP mid-week must not change an existing public snapshot.
 */
export function isSamePublicWeek(weekStart: string, asOf: string): boolean {
  return egyptianWeekStart(asOf) === weekStart;
}
