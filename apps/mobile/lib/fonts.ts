import {
  Beiruti_400Regular,
  Beiruti_700Bold,
} from '@expo-google-fonts/beiruti';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';

export const fontAssets = {
  Beiruti_400Regular,
  Beiruti_700Bold,
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_700Bold,
};

/** Map Design v2 font roles onto loaded Expo faces. */
export const appFonts = {
  display: 'Beiruti_700Bold',
  displayRegular: 'Beiruti_400Regular',
  ui: 'IBMPlexSansArabic_400Regular',
  uiBold: 'IBMPlexSansArabic_700Bold',
} as const;
