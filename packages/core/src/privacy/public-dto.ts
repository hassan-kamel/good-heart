import { z } from 'zod';

/**
 * Public payload schemas - AC-P2: no field matching
 * /exemption|excuse|jamaahExpected|gender/i
 */
export const publicStreakSchema = z.object({
  current: z.number().int().nonnegative(),
  longest: z.number().int().nonnegative(),
});

export const publicGardenMoodSchema = z.enum([
  'thriving',
  'calm',
  'wilting',
  'resting',
]);

export const publicProjectionSchema = z.object({
  level: z.number().int().positive(),
  stageId: z.string(),
  stageNameAr: z.string(),
  consistencyPercent: z.number().int().min(0).max(100),
  activeThisWeek: z.boolean(),
  fivePrayersStreak: publicStreakSchema,
  perfectDayStreak: publicStreakSchema,
  present: z.boolean(),
  tier: z.enum(['none', 'present', 'five', 'perfect']),
  gardenMood: publicGardenMoodSchema,
  gardenPrayerPart: z.literal(100),
  feedEvents: z.array(z.string()).max(0),
});

export type PublicProjectionDto = z.infer<typeof publicProjectionSchema>;

/** Forbidden public field name pattern (AC-P2). */
export const FORBIDDEN_PUBLIC_FIELD = /exemption|excuse|jamaahExpected|gender/i;

export function assertNoForbiddenPublicFields(
  schemaKeys: readonly string[],
): void {
  for (const key of schemaKeys) {
    if (FORBIDDEN_PUBLIC_FIELD.test(key)) {
      throw new Error(`Forbidden public field: ${key}`);
    }
  }
}

export const PUBLIC_PROJECTION_KEYS = [
  'level',
  'stageId',
  'stageNameAr',
  'consistencyPercent',
  'activeThisWeek',
  'fivePrayersStreak',
  'perfectDayStreak',
  'present',
  'tier',
  'gardenMood',
  'gardenPrayerPart',
  'feedEvents',
] as const;
