import { computeScore } from '../scoring/compute-score.js';
import type { DayItems, ScoreCtx } from '../scoring/config.js';

/** All five fard prayed on time in jamaah: full fard points, Perfect-eligible. */
const ON_TIME_FARD = {
  fajr: 'jamaah',
  dhuhr: 'jamaah',
  asr: 'jamaah',
  maghrib: 'jamaah',
  isha: 'jamaah',
} as const satisfies NonNullable<DayItems['fard']>;

/**
 * The public twin of an exempt (haid/nifas) day: the same logged acts, with
 * all five fard prayed on time. Non-owner reads must score exempt days as this
 * twin, so no public number dips across an exemption window.
 */
export function publicTwinItems(items: DayItems): DayItems {
  return { ...items, fard: { ...ON_TIME_FARD } };
}

/**
 * Display percent for an exempt day on non-owner reads. The owner path skips
 * fard on exempt days, so the stored percent is lower than the twin's.
 * `ctx` is the owner's context for that day; exemption is dropped here.
 */
export function publicTwinDisplayPercent(
  items: DayItems,
  ctx: ScoreCtx,
): number {
  return computeScore(publicTwinItems(items), {
    ...ctx,
    exemptionActive: false,
  }).percent;
}
