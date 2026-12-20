import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  candidatesToItems,
  computeScore,
  parseRecap,
  type DayItems,
} from '../src/index.js';

/** Same deep-merge as API `mergeDayItems` / mobile `mergeItems`. */
function mergeItems(base: DayItems, patch: DayItems): DayItems {
  return {
    ...base,
    ...patch,
    fard: { ...base.fard, ...patch.fard },
    sunnah: { ...base.sunnah, ...patch.sunnah },
    postPrayerAdhkar: { ...base.postPrayerAdhkar, ...patch.postPrayerAdhkar },
    adhkar: { ...base.adhkar, ...patch.adhkar },
    night: { ...base.night, ...patch.night },
    quran: { ...base.quran, ...patch.quran },
    misc: { ...base.misc, ...patch.misc },
  };
}

const MOCK_ASR_FIXTURE = 'صليت الظهر جماعة، وصليت السنن، ونسيت الأذكار';
const ctx = { jamaahExpected: true, quranTierPages: 5 } as const;

describe('voice confirm seam (parse → candidates → merge)', () => {
  test('mock fixture yields candidates that fold into a DayItems patch', () => {
    const { items, candidates } = parseRecap(MOCK_ASR_FIXTURE);
    assert.ok(candidates.length >= 2);
    assert.deepEqual(items, candidatesToItems(candidates));
    assert.deepEqual(items.fard, { dhuhr: 'jamaah' });
    assert.deepEqual(items.sunnah, {
      dhuhr_before: true,
      dhuhr_after: true,
    });
  });

  test('confirm merges with manual acts; re-merge does not double-count', () => {
    const manual: DayItems = { fard: { fajr: 'alone' } };
    const { items: voicePatch, candidates } = parseRecap(MOCK_ASR_FIXTURE);
    assert.ok(candidates.every((c) => typeof c.confidence === 'number'));

    const merged = mergeItems(manual, voicePatch);
    assert.deepEqual(merged.fard, { fajr: 'alone', dhuhr: 'jamaah' });
    assert.deepEqual(merged.sunnah, {
      dhuhr_before: true,
      dhuhr_after: true,
    });

    const again = mergeItems(merged, voicePatch);
    assert.deepEqual(again, merged);
    assert.equal(
      computeScore(again, ctx).total,
      computeScore(merged, ctx).total,
    );
  });

  test('excluding a candidate before confirm drops that act only', () => {
    const { candidates } = parseRecap(MOCK_ASR_FIXTURE);
    const kept = candidates.filter((c) => c.act !== 'sunnah.dhuhr_before');
    const patch = candidatesToItems(kept);
    assert.equal(patch.sunnah?.dhuhr_before, undefined);
    assert.equal(patch.sunnah?.dhuhr_after, true);
    assert.deepEqual(patch.fard, { dhuhr: 'jamaah' });
  });
});
