import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { LoadingBlock } from '../components/ui';
import { copy } from '../lib/copy';
import { fontAssets } from '../lib/fonts';
import { LocaleProvider, useCopy } from '../lib/i18n/locale-context';
import { getLocale, hydrateLocale } from '../lib/i18n/locale-store';
import { syncNativeDirection } from '../lib/i18n/native-direction';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

hydrateLocale();
// Keep Arabic RTL by default; English may flip after an in-app switch + reopen.
syncNativeDirection(getLocale());

export default function RootLayout() {
  return (
    <LocaleProvider>
      <RootLayoutInner />
    </LocaleProvider>
  );
}

function RootLayoutInner() {
  const copyNow = useCopy();
  const [loaded, error] = useFonts(fontAssets);

  useEffect(() => {
    if (loaded || error) {
      void SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return <LoadingBlock label={copyNow.loading ?? copy.loading} />;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
