export type GardenStageId =
  | 'seed'
  | 'sprout'
  | 'seedling'
  | 'young_plant'
  | 'shrub'
  | 'young_tree'
  | 'fruiting_tree'
  | 'orchard'
  | 'oasis';

export type GardenMood = 'thriving' | 'calm' | 'wilting' | 'resting';

export const GARDEN_STAGES: readonly {
  id: GardenStageId;
  nameAr: string;
  minLifetimeDays: number;
}[] = [
  { id: 'seed', nameAr: 'بذرة', minLifetimeDays: 0 },
  { id: 'sprout', nameAr: 'برعم', minLifetimeDays: 3 },
  { id: 'seedling', nameAr: 'شتلة', minLifetimeDays: 7 },
  { id: 'young_plant', nameAr: 'نبتة', minLifetimeDays: 14 },
  { id: 'shrub', nameAr: 'شجيرة', minLifetimeDays: 30 },
  { id: 'young_tree', nameAr: 'شجرة صغيرة', minLifetimeDays: 60 },
  { id: 'fruiting_tree', nameAr: 'شجرة مثمرة', minLifetimeDays: 120 },
  { id: 'orchard', nameAr: 'بستان', minLifetimeDays: 240 },
  { id: 'oasis', nameAr: 'واحة', minLifetimeDays: 365 },
] as const;

/** Flag: wilting allowed (Spec draft). */
export const GARDEN_WILTING_ALLOWED = true as const;

export function gardenStageFromLifetimeDays(
  lifetimeActiveDays: number,
): (typeof GARDEN_STAGES)[number] {
  let stage = GARDEN_STAGES[0]!;
  for (const s of GARDEN_STAGES) {
    if (lifetimeActiveDays >= s.minLifetimeDays) stage = s;
  }
  return stage;
}

/**
 * vitality = 0.6 × 7-day average display percent + 0.4 × (100 if 5-Prayers alive else 0)
 * Mood: thriving ≥ 70, calm 40-69, wilting < 40.
 */
export function gardenVitality(
  avgDisplayPercent7d: number,
  fivePrayersAlive: boolean,
): number {
  return 0.6 * avgDisplayPercent7d + 0.4 * (fivePrayersAlive ? 100 : 0);
}

export function gardenMoodFromVitality(vitality: number): GardenMood {
  if (vitality >= 70) return 'thriving';
  if (vitality >= 40) return 'calm';
  return GARDEN_WILTING_ALLOWED ? 'wilting' : 'resting';
}

export type GardenComputeInput = {
  lifetimeActiveDays: number;
  avgDisplayPercent7d: number;
  fivePrayersAlive: boolean;
  /** Owner-only: exempt or excused → resting. */
  ownerResting?: boolean;
  /** Public path: force prayer part to 100 and normal mood. */
  publicView?: boolean;
};

export type GardenState = {
  stageId: GardenStageId;
  stageNameAr: string;
  vitality: number;
  mood: GardenMood;
  prayerPart: number;
};

export function computeGarden(input: GardenComputeInput): GardenState {
  const stage = gardenStageFromLifetimeDays(input.lifetimeActiveDays);

  if (input.publicView) {
    const vitality = gardenVitality(
      input.avgDisplayPercent7d,
      true, // prayer treated as alive / 100%
    );
    return {
      stageId: stage.id,
      stageNameAr: stage.nameAr,
      vitality,
      mood: gardenMoodFromVitality(vitality),
      prayerPart: 100,
    };
  }

  if (input.ownerResting) {
    return {
      stageId: stage.id,
      stageNameAr: stage.nameAr,
      vitality: gardenVitality(
        input.avgDisplayPercent7d,
        input.fivePrayersAlive,
      ),
      mood: 'resting',
      prayerPart: 0,
    };
  }

  const vitality = gardenVitality(
    input.avgDisplayPercent7d,
    input.fivePrayersAlive,
  );
  return {
    stageId: stage.id,
    stageNameAr: stage.nameAr,
    vitality,
    mood: gardenMoodFromVitality(vitality),
    prayerPart: input.fivePrayersAlive ? 100 : 0,
  };
}
