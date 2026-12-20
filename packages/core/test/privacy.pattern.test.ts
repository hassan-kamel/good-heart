import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { toPublicProjection, type PublicDayInput } from '../src/index.js';

/**
 * AC-P9: 12× monthly 7-day exemptions vs control.
 * Public streak/presence/mood/level series must not show a 25-35 day lag peak
 * vs control (autocorrelation / lag difference helper + golden series).
 */

function iso(dayIndex: number): string {
  const d = new Date(Date.UTC(2026, 0, 1 + dayIndex));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Simple lag autocorrelation of a 0/1 or numeric series. */
export function lagAutocorr(series: number[], lag: number): number {
  if (lag <= 0 || lag >= series.length) return 0;
  const n = series.length - lag;
  const mean = series.reduce((a, b) => a + b, 0) / series.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < series.length; i++) {
    const d = series[i]! - mean;
    den += d * d;
  }
  for (let i = 0; i < n; i++) {
    num += (series[i]! - mean) * (series[i + lag]! - mean);
  }
  return den === 0 ? 0 : num / den;
}

function buildYear(exempt: boolean): PublicDayInput[] {
  const days: PublicDayInput[] = [];
  for (let i = 0; i < 365; i++) {
    // 7-day exemption starting day 10 of each 30-day month block
    const monthPos = i % 30;
    const inExemptWindow = exempt && monthPos >= 10 && monthPos < 17;
    days.push({
      date: iso(i),
      exemptionActive: inExemptWindow,
      present: true,
      fiveQualifiesOwner: !inExemptWindow,
      perfectQualifiesOwner: false,
    });
  }
  return days;
}

function publicSeries(days: PublicDayInput[]): {
  streak: number[];
  present: number[];
  level: number[];
  mood: number[];
} {
  const streak: number[] = [];
  const present: number[] = [];
  const level: number[] = [];
  const mood: number[] = [];

  for (let i = 0; i < days.length; i++) {
    const slice = days.slice(0, i + 1);
    const asOf = days[i]!.date;
    // Weekly snapshot XP grows steadily for both - same input
    const weeklySnapshotXp = Math.floor(i / 7) * 60;
    const pub = toPublicProjection({
      days: slice,
      weeklySnapshotXp,
      asOf,
      consistencyOverall: 0.8,
      lifetimeActiveDays: i + 1,
      avgDisplayPercent7d: 80,
      lastActiveDate: asOf,
    });
    streak.push(pub.fivePrayersStreak.current);
    present.push(pub.present ? 1 : 0);
    level.push(pub.level);
    mood.push(
      pub.gardenMood === 'thriving' ? 2 : pub.gardenMood === 'calm' ? 1 : 0,
    );
  }
  return { streak, present, level, mood };
}

describe('AC-P9 pattern leakage', () => {
  test('no 25-35 day lag peak vs control on public series', () => {
    const exemptDays = buildYear(true);
    const controlDays = buildYear(false);

    const a = publicSeries(exemptDays);
    const b = publicSeries(controlDays);

    // Public streak series should be identical (exempt looks like five on time)
    assert.deepEqual(a.streak, b.streak);
    assert.deepEqual(a.present, b.present);
    assert.deepEqual(a.level, b.level);
    assert.deepEqual(a.mood, b.mood);

    // Difference series is all zeros → autocorr at 25-35 is 0 (no peak)
    const diff = a.streak.map((v, i) => v - b.streak[i]!);
    for (let lag = 25; lag <= 35; lag++) {
      const ac = lagAutocorr(diff, lag);
      assert.ok(
        Math.abs(ac) < 0.01,
        `lag ${lag} autocorr of diff should be ~0, got ${ac}`,
      );
    }
  });
});
