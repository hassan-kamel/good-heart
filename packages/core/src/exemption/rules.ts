import type { ScoreCtx } from '../scoring/config.js';

/** Fard obligation is lifted on haid/nifas (owner path). */
export function isFardApplicable(ctx: ScoreCtx): boolean {
  return !ctx.exemptionActive;
}

/** Owner 5-Prayers: no count added, no break (pass over). */
export function ownerFivePrayersPassOver(ctx: ScoreCtx): boolean {
  return !!ctx.exemptionActive;
}

/** Present / lifetime active: exempt days count. */
export function countsAsActiveDay(ctx: ScoreCtx, isPresent: boolean): boolean {
  return isPresent || !!ctx.exemptionActive;
}

/**
 * Prayer ledger on an exempt day uses baseline XP only (caller supplies amount).
 * source_key is always `prayer:baseline`.
 */
export function prayerLedgerOnExemptDay(amount: number): {
  track: 'prayer';
  sourceKey: 'prayer:baseline';
  amount: number;
} {
  return {
    track: 'prayer',
    sourceKey: 'prayer:baseline',
    amount: Math.max(0, amount),
  };
}

/** Owner garden mood on exempt days: neutral resting. */
export function ownerGardenMoodOnExempt(): 'resting' {
  return 'resting';
}

/** Discreet owner label - never appear in public DTOs. */
export const OWNER_EXEMPTION_LABEL = 'إعفاء شرعي' as const;

export function ownerExemptionMarker(ctx: ScoreCtx): string | null {
  return ctx.exemptionActive ? OWNER_EXEMPTION_LABEL : null;
}

/** Whether day items should skip fard scoring entirely. */
export function shouldSkipFardScoring(ctx: ScoreCtx): boolean {
  return !isFardApplicable(ctx);
}
