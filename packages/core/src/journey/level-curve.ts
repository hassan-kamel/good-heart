/** XP to reach level n: T(n) = 25 × (n − 1)² */
export function xpForLevel(n: number): number {
  if (n <= 1) return 0;
  return 25 * (n - 1) ** 2;
}

/** level(xp) = ⌊1 + √(xp / 25)⌋ */
export function levelFor(xp: number): number {
  if (xp <= 0) return 1;
  return Math.floor(1 + Math.sqrt(xp / 25));
}

/** Track sub-levels: T_track(n) = 10 × (n − 1)² */
export function trackXpForLevel(n: number): number {
  if (n <= 1) return 0;
  return 10 * (n - 1) ** 2;
}

export function trackLevelFor(xp: number): number {
  if (xp <= 0) return 1;
  return Math.floor(1 + Math.sqrt(xp / 10));
}

export type JourneyStageId =
  | 'setting_out'
  | 'the_walk'
  | 'the_oasis'
  | 'green_valley'
  | 'high_plateau'
  | 'the_horizon';

export type JourneyStage = {
  id: JourneyStageId;
  nameAr: string;
  levels: readonly [number, number | null];
};

export const JOURNEY_STAGES: readonly JourneyStage[] = [
  {
    id: 'setting_out',
    nameAr: 'الانطلاقة',
    levels: [1, 4],
  },
  {
    id: 'the_walk',
    nameAr: 'المسير',
    levels: [5, 8],
  },
  {
    id: 'the_oasis',
    nameAr: 'الواحة',
    levels: [9, 12],
  },
  {
    id: 'green_valley',
    nameAr: 'الوادي الأخضر',
    levels: [13, 16],
  },
  {
    id: 'high_plateau',
    nameAr: 'الهضبة',
    levels: [17, 20],
  },
  {
    id: 'the_horizon',
    nameAr: 'الأفق',
    levels: [21, null],
  },
] as const;

export function stageFor(level: number): JourneyStage {
  for (const stage of JOURNEY_STAGES) {
    const [lo, hi] = stage.levels;
    if (level >= lo && (hi === null || level <= hi)) return stage;
  }
  return JOURNEY_STAGES[JOURNEY_STAGES.length - 1]!;
}

/** Displayed level never drops below a previously celebrated max. */
export function displayedLevel(totalXp: number, maxLevel: number): number {
  return Math.max(maxLevel, levelFor(totalXp));
}

export function xpToNextLevel(totalXp: number): {
  level: number;
  currentThreshold: number;
  nextThreshold: number;
  remaining: number;
} {
  const level = levelFor(totalXp);
  const currentThreshold = xpForLevel(level);
  const nextThreshold = xpForLevel(level + 1);
  return {
    level,
    currentThreshold,
    nextThreshold,
    remaining: Math.max(0, nextThreshold - totalXp),
  };
}
