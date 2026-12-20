import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  GARDEN_STAGES,
  computeGarden,
  gardenMoodFromVitality,
  gardenStageFromLifetimeDays,
  gardenVitality,
} from '../src/garden/compute-garden.js';

describe('compute-garden', () => {
  test('nine stages unlock by lifetime active days', () => {
    assert.equal(GARDEN_STAGES.length, 9);
    assert.equal(gardenStageFromLifetimeDays(0).id, 'seed');
    assert.equal(gardenStageFromLifetimeDays(3).id, 'sprout');
    assert.equal(gardenStageFromLifetimeDays(365).id, 'oasis');
  });

  test('mood bands: thriving / calm / wilting', () => {
    assert.equal(gardenMoodFromVitality(70), 'thriving');
    assert.equal(gardenMoodFromVitality(40), 'calm');
    assert.equal(gardenMoodFromVitality(39), 'wilting');
  });

  test('vitality blends display percent and five-prayers', () => {
    assert.equal(gardenVitality(100, true), 100);
    assert.equal(gardenVitality(100, false), 60);
    assert.equal(gardenVitality(0, true), 40);
  });

  test('owner resting forces resting mood without changing stage', () => {
    const garden = computeGarden({
      lifetimeActiveDays: 30,
      avgDisplayPercent7d: 90,
      fivePrayersAlive: true,
      ownerResting: true,
    });
    assert.equal(garden.stageId, 'shrub');
    assert.equal(garden.mood, 'resting');
    assert.equal(garden.prayerPart, 0);
  });

  test('publicView forces prayer part 100 and never resting', () => {
    const garden = computeGarden({
      lifetimeActiveDays: 7,
      avgDisplayPercent7d: 10,
      fivePrayersAlive: false,
      publicView: true,
    });
    assert.equal(garden.prayerPart, 100);
    assert.notEqual(garden.mood, 'resting');
  });
});
