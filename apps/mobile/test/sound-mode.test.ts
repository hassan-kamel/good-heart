import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SOUND_MODE,
  cuePlan,
  getSoundMode,
  isSoundMode,
  setSoundMode,
  subscribeSoundMode,
  type SoundEvent,
} from '../lib/sound-mode';

const EVENTS: SoundEvent[] = [
  'badge',
  'badgeTurn',
  'badgeNoor',
  'level',
  'perfect',
  'quest',
  'comeback',
];

describe('reward sound plan', () => {
  it('is silent when sound is off', () => {
    for (const e of EVENTS) assert.equal(cuePlan(e, 'off'), null);
  });

  it('plays nature cues only in nature mode', () => {
    for (const e of EVENTS) {
      const plan = cuePlan(e, 'nature');
      assert.ok(plan);
      assert.equal(plan.voice, undefined);
    }
  });

  it('adds a spoken dhikr after the nature cue in dhikr mode', () => {
    for (const e of EVENTS) {
      const plan = cuePlan(e, 'dhikr');
      assert.ok(plan?.voice);
      assert.ok((plan.voiceAt ?? 0) > plan.natureAt);
    }
    assert.equal(cuePlan('badge', 'dhikr')?.voice, 'mashallah');
    assert.equal(cuePlan('perfect', 'dhikr')?.voice, 'alhamdulillah');
  });

  it('lands the dhikr after the seal turns over', () => {
    assert.ok((cuePlan('badgeTurn', 'dhikr')?.voiceAt ?? 0) >= 1350);
  });
});

describe('sound mode preference', () => {
  it('defaults to dhikr and notifies on change', () => {
    assert.equal(getSoundMode(), DEFAULT_SOUND_MODE);
    let calls = 0;
    const stop = subscribeSoundMode(() => {
      calls += 1;
    });
    setSoundMode('nature');
    assert.equal(getSoundMode(), 'nature');
    stop();
    setSoundMode('off');
    assert.equal(calls, 1);
  });

  it('rejects unknown values', () => {
    assert.equal(isSoundMode('music'), false);
    assert.equal(isSoundMode('off'), true);
  });
});
