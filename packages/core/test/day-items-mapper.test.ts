import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  flattenDayItems,
  mergeDayItems,
  unflattenDayItems,
  type DayItems,
} from '../src/index.js';

test('flatten then unflatten round-trips a full day', () => {
  const items: DayItems = {
    logged: true,
    fard: { fajr: 'jamaah', asr: 'missed' },
    sunnah: { fajr: true },
    postPrayerAdhkar: { fajr: true },
    adhkar: { morning: true },
    night: { witr: 'done' },
    quran: { pages: 7, kahf: true },
    fasting: 'done',
    qadaBacklog: 3,
  } as DayItems;
  const rows = flattenDayItems(items);
  assert.ok(rows.some((r) => r.actKey === 'fard.asr'));
  const back = unflattenDayItems(rows);
  assert.equal(back.fard?.asr, 'missed');
  assert.equal(back.quran?.pages, 7);
  assert.equal(back.qadaBacklog, 3);
  assert.equal(back.night?.witr, 'done');
});

test('merge keeps earlier fard and adds the patch', () => {
  const merged = mergeDayItems(
    { fard: { fajr: 'jamaah' } } as DayItems,
    { fard: { asr: 'missed' } } as DayItems,
  );
  assert.equal(merged.fard?.fajr, 'jamaah');
  assert.equal(merged.fard?.asr, 'missed');
});
