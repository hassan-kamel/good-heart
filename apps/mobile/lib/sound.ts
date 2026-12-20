import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import { useSyncExternalStore } from 'react';
import {
  cuePlan,
  getSoundMode,
  setSoundMode,
  subscribeSoundMode,
  type NatureCue,
  type SoundEvent,
  type SoundMode,
  type VoiceCue,
} from './sound-mode';

/**
 * Plays reward sounds. Players load lazily on the first cue and are reused.
 * Sounds mix with other apps and respect the ringer switch: a phone on
 * silent stays silent. A failed play never breaks a celebration.
 */
const SOURCES: Readonly<Record<NatureCue | VoiceCue, number>> = {
  /* eslint-disable @typescript-eslint/no-require-imports */
  unlock: require('../assets/sounds/unlock.mp3'),
  turn: require('../assets/sounds/turn.mp3'),
  noor: require('../assets/sounds/noor.mp3'),
  level: require('../assets/sounds/level.mp3'),
  streak: require('../assets/sounds/streak.mp3'),
  soft: require('../assets/sounds/soft.mp3'),
  mashallah: require('../assets/sounds/mashallah.mp3'),
  alhamdulillah: require('../assets/sounds/alhamdulillah.mp3'),
  /* eslint-enable @typescript-eslint/no-require-imports */
};

const VOLUME: Readonly<Partial<Record<NatureCue | VoiceCue, number>>> = {
  mashallah: 0.9,
  alhamdulillah: 0.9,
};

const players = new Map<NatureCue | VoiceCue, AudioPlayer>();
let configured = false;
const pending = new Set<ReturnType<typeof setTimeout>>();

function configure(): void {
  if (configured) return;
  configured = true;
  void setAudioModeAsync({
    playsInSilentMode: false,
    interruptionMode: 'mixWithOthers',
  }).catch(() => undefined);
}

function play(key: NatureCue | VoiceCue): void {
  try {
    let player = players.get(key);
    if (!player) {
      player = createAudioPlayer(SOURCES[key]);
      player.volume = VOLUME[key] ?? 1;
      players.set(key, player);
    }
    void Promise.resolve(player.seekTo(0))
      .catch(() => undefined)
      .then(() => player.play());
  } catch {
    // Sound is decoration; ignore failures.
  }
}

function at(ms: number, fn: () => void): void {
  const id = setTimeout(() => {
    pending.delete(id);
    fn();
  }, ms);
  pending.add(id);
}

/** Plays the cue for a reward moment in the user's chosen mode. */
export function playReward(event: SoundEvent): void {
  const plan = cuePlan(event, getSoundMode());
  if (!plan) return;
  configure();
  for (const id of pending) clearTimeout(id);
  pending.clear();
  at(plan.natureAt, () => play(plan.nature));
  const { voice, voiceAt } = plan;
  if (voice && voiceAt !== undefined) at(voiceAt, () => play(voice));
}

/** Short sample for the settings picker. */
export function previewSound(mode: SoundMode): void {
  if (mode === 'off') return;
  configure();
  for (const id of pending) clearTimeout(id);
  pending.clear();
  play('unlock');
  if (mode === 'dhikr') at(380, () => play('mashallah'));
}

export function useSoundMode(): [SoundMode, (next: SoundMode) => void] {
  const mode = useSyncExternalStore(
    subscribeSoundMode,
    getSoundMode,
    getSoundMode,
  );
  return [mode, setSoundMode];
}
