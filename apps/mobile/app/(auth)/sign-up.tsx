import { colors, space, typeScale } from '@good-heart/design-system';
import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AuthField,
  CheckRow,
  StepsBar,
  StrengthMeter,
} from '../../components/auth-ui';
import { Backdrop } from '../../components/backdrop';
import { Brand } from '../../components/brand';
import { Body, IconButton, PrimaryButton, Title } from '../../components/ui';
import { authClient } from '../../lib/auth-client';
import { copy } from '../../lib/copy';
import { appFonts } from '../../lib/fonts';
import { rtl } from '../../lib/rtl';

/** Register (handoff board 2): step 1 of 3, then onboarding. */
export default function SignUpScreen() {
  const { data: session, isPending } = authClient.useSession();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);

  // Wait for the new session before leaving: navigating first races the
  // session store and bounces through sign-in to Today.
  if (!isPending && session) {
    return <Redirect href={created ? '/(app)/onboarding' : '/(app)/today'} />;
  }

  async function onSubmit() {
    setError(null);
    setBusy(true);
    try {
      const result = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: name.trim() || email.trim().split('@')[0] || 'صديق',
      });
      if (result.error) {
        setError(result.error.message ?? copy.signUpFailed);
        setBusy(false);
        return;
      }
      setCreated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.signUpFailed);
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Backdrop />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 28 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.top}>
          <IconButton
            icon="back"
            label={copy.back}
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace('/(auth)/sign-in')
            }
          />
          <Brand size={44} wordSize={20} reverse />
        </View>
        <StepsBar step={1} of={3} />

        <View style={styles.head}>
          <Title>{copy.createYourAccount}</Title>
          <Text style={styles.lead}>{copy.signUpLead}</Text>
        </View>

        <View style={styles.form}>
          <AuthField
            icon="profile"
            autoComplete="name"
            label={copy.name}
            onChangeText={setName}
            placeholder={copy.namePlaceholder}
            textContentType="name"
            value={name}
          />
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
            autoComplete="new-password"
            label={copy.password}
            onChangeText={setPassword}
            placeholder={copy.passwordPlaceholder}
            textContentType="newPassword"
            value={password}
            footer={<StrengthMeter password={password} />}
          />
          <CheckRow checked={terms} onToggle={() => setTerms(!terms)}>
            {copy.terms}
          </CheckRow>
          {error ? <Body tone="negative">{error}</Body> : null}
          <View style={styles.cta}>
            <PrimaryButton
              busy={busy}
              disabled={!terms || !email.trim() || password.length < 8}
              label={copy.signUpCta}
              onPress={() => {
                void onSubmit();
              }}
            />
          </View>
        </View>

        <View style={styles.foot}>
          <Text style={styles.footText}>{copy.haveAccount}</Text>
          <Link href="/(auth)/sign-in" style={styles.link}>
            {copy.signInLink}
          </Link>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, ...rtl },
  content: { flexGrow: 1, paddingHorizontal: space.xl },
  top: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  head: { marginBottom: 18, marginTop: space.xl },
  lead: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.6,
    marginTop: 6,
    textAlign: 'right',
  },
  form: { gap: 14 },
  cta: { marginTop: 4 },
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
