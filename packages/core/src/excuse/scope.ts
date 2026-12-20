import type { ExcuseKind, ScoreCtx } from '../scoring/config.js';

/** Travel/illness excuse non-salah tracks only. */
export function isNonSalahWaived(ctx: ScoreCtx): boolean {
  return ctx.excuseKind === 'travel' || ctx.excuseKind === 'illness';
}

export function excuseWaivesNightPenalty(ctx: ScoreCtx): boolean {
  return isNonSalahWaived(ctx);
}

export function excuseWaivesFastingPenalty(ctx: ScoreCtx): boolean {
  return isNonSalahWaived(ctx);
}

/** Acts not expected on travel/illness days (non-salah). */
export const NON_SALAH_EXCUSED_ACTS = [
  'postPrayerAdhkar',
  'adhkar.waking',
  'adhkar.morning',
  'adhkar.evening',
  'quran.tier',
  'night.planned',
  'sunnah',
  'misc',
  'fasting',
] as const;

export function isExcuseKind(value: unknown): value is ExcuseKind {
  return value === 'travel' || value === 'illness';
}
