// Design v2 roles. Loading the font assets is a consumer responsibility.
export const fonts = {
  ui: 'IBM Plex Sans Arabic',
  display: 'Beiruti',
} as const;

export const typeScale = {
  micro: 12,
  caption: 14,
  body: 16,
  control: 14,
  primaryAction: 16,
  section: 18,
  stat: 22,
  title: 26,
  display: 32,
  hero: 52,
} as const;

export const lineHeight = {
  caption: 1.5,
  body: 1.65,
  heading: 1.3,
} as const;
