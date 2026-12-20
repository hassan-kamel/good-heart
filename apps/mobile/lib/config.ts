import Constants from 'expo-constants';

const fromExtra = (
  Constants.expoConfig?.extra as { apiUrl?: string } | undefined
)?.apiUrl;

/**
 * Nest API origin (no trailing slash). Prefer EXPO_PUBLIC_API_URL; fall back to
 * app.json extra.apiUrl (Render production) for release builds.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ??
  fromExtra ??
  'https://sidq-api-at5o.onrender.com'
).replace(/\/$/, '');
