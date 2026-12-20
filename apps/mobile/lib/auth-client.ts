import { acceptLanguageHeader } from '@good-heart/core';
import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import { Platform } from 'react-native';
import { API_URL } from './config';
import { getLocale } from './i18n/locale-store';
import { authStorage } from './storage';

export const authClient = createAuthClient({
  baseURL: API_URL,
  // Expo web talks to the API cross-origin; browser must send session cookies.
  fetchOptions: {
    credentials: Platform.OS === 'web' ? 'include' : 'omit',
    headers: {
      'accept-language': acceptLanguageHeader(getLocale()),
    },
  },
  plugins: [
    expoClient({
      scheme: 'sidq',
      storagePrefix: 'sidq',
      storage: authStorage,
    }),
  ],
});

export type SidqSession = typeof authClient.$Infer.Session;
