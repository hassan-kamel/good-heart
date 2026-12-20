// Shared geometry from the Design v2 finish layer and its responsive web pass.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const grid = { size: 36 } as const;

export const radius = {
  card: 16,
  control: 11,
  input: 14,
  tile: 14,
  navigation: 22,
  sheet: 28,
  pill: 999,
} as const;

/** Minimum sizes: touch targets and the auth input from the handoff. */
export const size = {
  touch: 44,
  input: 52,
} as const;

// CSS shadows are web-only. Native consumers can derive platform elevation separately.
export const elevation = {
  card: '0 1px 2px rgba(16, 24, 40, 0.04), 0 8px 20px -12px rgba(16, 24, 40, 0.18)',
  navigation: '0 8px 22px -12px rgba(17, 24, 39, 0.30)',
  raised: '0 12px 32px -8px rgba(16, 24, 40, 0.18)',
  mic: '0 8px 18px -6px rgba(22, 163, 74, 0.55)',
  micStrong: '0 10px 24px -8px rgba(22, 163, 74, 0.6)',
  record: '0 10px 24px -8px rgba(185, 28, 28, 0.6)',
  primary: '0 8px 18px -10px rgba(20, 83, 45, 0.7)',
  brand: '0 12px 26px -14px rgba(22, 163, 74, 0.55)',
  input: '0 1px 2px rgba(16, 24, 40, 0.04)',
  focusRing: '0 0 0 4px rgba(22, 163, 74, 0.24)',
  bottomBar: '0 -8px 24px -16px rgba(16, 24, 40, 0.25)',
} as const;

export const motion = {
  feedback: 180,
  emphasis: 320,
  easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
} as const;
