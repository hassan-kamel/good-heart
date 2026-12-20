import { colors, space, typeScale } from '@good-heart/design-system';
import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthField, CheckRow } from '../../components/auth-ui';
import { Backdrop } from '../../components/backdrop';
import { Brand } from '../../components/brand';
import { Body, PrimaryButton, Title } from '../../components/ui';
import { authClient } from '../../lib/auth-client';
import { copy } from '../../lib/copy';
import { appFonts } from '../../lib/fonts';
import { rtl } from '../../lib/rtl';

/**
 * Login (handoff board 1). Email and password only: the API has no OTP,
 * magic-link or reset flow yet, so those links stay out until it does.
 */
export default function SignInScreen() {
  const { data: session, isPending } = authClient.useSession();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isPending && session) {
    return <Redirect href="/(app)/today" />;
  }

  async function onSubmit() {
    setError(null);
    setBusy(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe: remember,
      });
      if (result.error) {
        // Better Auth messages are English; keep the Arabic UI on copy.
        setError(copy.signInFailed);
        return;
      }
      router.replace('/(app)/today');
    } catch {
      setError(copy.signInFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Backdrop />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 56,
            paddingBottom: insets.bottom + 28,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Brand />

        <View style={styles.head}>
          <Title>{copy.welcomeBack}</Title>
          <Text style={styles.lead}>{copy.signInLead}</Text>
        </View>

        <View style={styles.form}>
          <AuthField
            icon="mail"
            ltr
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            label={copy.email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            textContentType="emailAddress"
            value={email}
          />
          <AuthField
            icon="lock"
            ltr
            secure
            autoComplete="current-password"
            label={copy.password}
            onChangeText={setPassword}
            placeholder="••••••••"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => {
              if (email.trim() && password.length >= 8 && !busy) {
                void onSubmit();
              }
            }}
            value={password}
          />
          <CheckRow checked={remember} onToggle={() => setRemember(!remember)}>
            {copy.rememberMe}
          </CheckRow>
          {error ? <Body tone="negative">{error}</Body> : null}
          <View style={styles.cta}>
            <PrimaryButton
              busy={busy}
              disabled={!email.trim() || password.length < 8}
              label={copy.signIn}
              onPress={() => {
                void onSubmit();
              }}
            />
          </View>
        </View>

        <View style={styles.foot}>
          <Text style={styles.footText}>{copy.needAccount}</Text>
          <Link href="/(auth)/sign-up" style={styles.link}>
            {copy.createAccount}
          </Link>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, ...rtl },
  content: { flexGrow: 1, paddingHorizontal: space.xl },
  head: { marginBottom: 22, marginTop: space.xxl },
  lead: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.6,
    marginTop: 6,
    textAlign: 'right',
  },
  form: { gap: 14 },
  cta: { marginTop: 6 },
  foot: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
    justifyContent: 'center',
    marginTop: 'auto',
    paddingTop: space.xl,
  },
  footText: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
  },
  link: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
  },
});
