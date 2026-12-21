/**
 * Reward sound preference and the cue plan for each moment. Pure and free of
 * Expo imports so tests can run it; lib/sound.ts does the playing.
 *
 * - `dhikr`: nature cues plus a spoken «ما شاء الله» or «الحمد لله».
 * - `nature`: water drops, leaves and wind only. No musical tones.
 * - `off`: silent (haptics still fire).
 */
export const SOUND_MODES = ['dhikr', 'nature', 'off'] as const;
export type SoundMode = (typeof SOUND_MODES)[number];
export const DEFAULT_SOUND_MODE: SoundMode = 'dhikr';

export type NatureCue =
  'unlock' | 'turn' | 'noor' | 'level' | 'streak' | 'soft';
export type VoiceCue = 'mashallah' | 'alhamdulillah';

/** A reward moment that can make a sound. */
export type SoundEvent =
  | 'badge'
  | 'badgeTurn'
  | 'badgeNoor'
  | 'level'
  | 'perfect'
  | 'quest'
  | 'comeback';

export type CuePlan = {
  nature: NatureCue;
  /** Delay before the nature cue, ms. */
  natureAt: number;
  voice: VoiceCue;
  /** Delay before the spoken dhikr, ms; timed to land on the reveal. */
  voiceAt: number;
};

const PLANS: Readonly<Record<SoundEvent, CuePlan>> = {
  badge: { nature: 'unlock', natureAt: 0, voice: 'mashallah', voiceAt: 380 },
  // The seal turns over at ~1000 ms and lands at ~1350 ms.
  badgeTurn: {
    nature: 'turn',
    natureAt: 450,
    voice: 'mashallah',
    voiceAt: 1400,
  },
  badgeNoor: {
    nature: 'noor',
    natureAt: 450,
    voice: 'mashallah',
    voiceAt: 1500,
  },
  level: { nature: 'level', natureAt: 0, voice: 'mashallah', voiceAt: 520 },
  perfect: {
    nature: 'streak',
    natureAt: 0,
    voice: 'alhamdulillah',
    voiceAt: 380,
  },
  quest: { nature: 'soft', natureAt: 0, voice: 'alhamdulillah', voiceAt: 900 },
  comeback: {
    nature: 'soft',
    natureAt: 0,
    voice: 'alhamdulillah',
    voiceAt: 900,
  },
};

/** What to play for `event` in `mode`; null when silent. */
export function cuePlan(
  event: SoundEvent,
  mode: SoundMode,
): {
  nature: NatureCue;
  natureAt: number;
  voice?: VoiceCue;
  voiceAt?: number;
} | null {
  if (mode === 'off') return null;
  const plan = PLANS[event];
  if (mode === 'nature')
    return { nature: plan.nature, natureAt: plan.natureAt };
  return plan;
}

export function isSoundMode(value: unknown): value is SoundMode {
  return (
    typeof value === 'string' &&
    (SOUND_MODES as readonly string[]).includes(value)
  );
}

const STORAGE_KEY = 'goodheart.sound.v1';

type SyncStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

/** localStorage on web; SecureStore's synchronous API on native. */
function preferenceStore(): SyncStore | null {
  if (typeof localStorage !== 'undefined') return localStorage;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const secure = require('expo-secure-store') as SyncStore;
    return typeof secure.getItem === 'function' ? secure : null;
  } catch {
    return null;
  }
}

let mode: SoundMode | null = null;
const listeners = new Set<() => void>();

export function getSoundMode(): SoundMode {
  if (mode === null) {
    let stored: string | null = null;
    try {
      stored = preferenceStore()?.getItem(STORAGE_KEY) ?? null;
    } catch {
      stored = null;
    }
    mode = isSoundMode(stored) ? stored : DEFAULT_SOUND_MODE;
  }
  return mode;
}

export function setSoundMode(next: SoundMode): void {
  mode = next;
  try {
    preferenceStore()?.setItem(STORAGE_KEY, next);
  } catch {
    // Best-effort, like the locale preference.
  }
  for (const l of listeners) l();
}

export function subscribeSoundMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
