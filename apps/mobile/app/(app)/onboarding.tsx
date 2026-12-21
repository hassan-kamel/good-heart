import { colors, radius, space, typeScale } from '@good-heart/design-system';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand } from '../../components/brand';
import { micGradient } from '../../components/gradient';
import { Icon, type IconName } from '../../components/icons';
import {
  AppScreen,
  Card,
  GhostButton,
  LoadingBlock,
  PrimaryButton,
  Title,
} from '../../components/ui';
import { copy } from '../../lib/copy';
import { useDay } from '../../lib/day-store';
import { updateProfile } from '../../lib/local';
import { appFonts } from '../../lib/fonts';

/** Onboarding (handoff board 3): choose voice or manual, no tab bar. */
export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { me, loading, refresh } = useDay();
  const voiceOn = me?.features?.voice === true;
  const leave = (
    href: '/(app)/record' | '/(app)/manual-check' | '/(app)/today',
  ) => {
    void updateProfile({ onboarded: true })
      .then(() => refresh())
      .finally(() => router.replace(href));
  };
  const goVoice = () => leave('/(app)/record');
  const goManual = () => leave('/(app)/manual-check');
  const goToday = () => leave('/(app)/today');

  if (loading && !me) {
    return <LoadingBlock label={copy.loading} />;
  }

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + space.xl },
        ]}
      >
        <View style={styles.hero}>
          <Brand size={72} wordSize={26} />
          <Title>{copy.onboardingTitle}</Title>
          <Text style={styles.lead}>{copy.onboardingLead}</Text>
        </View>

        <View style={styles.paths}>
          {voiceOn ? (
            <PathCard
              icon="mic"
              gradient
              title={copy.byVoice}
              sub={copy.byVoiceSub}
              onPress={goVoice}
            />
          ) : null}
          <PathCard
            icon="hand"
            title={copy.byHand}
            sub={copy.byHandSub}
            onPress={goManual}
          />
        </View>

        {voiceOn ? (
          <View style={styles.perm}>
            <Icon
              name="shield"
              size={20}
              color={colors.accent}
              strokeWidth={2}
            />
            <Text style={styles.permText}>{copy.micNote}</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          {voiceOn ? (
            <>
              <PrimaryButton label={copy.startVoice} onPress={goVoice} />
              <GhostButton
                block
                label={copy.manualInstead}
                onPress={goManual}
              />
            </>
          ) : (
            <>
              <PrimaryButton label={copy.logManually} onPress={goManual} />
              <GhostButton block label={copy.today} onPress={goToday} />
            </>
          )}
        </View>
        <View style={styles.dots} aria-hidden>
          <View style={[styles.dot, styles.dotOn]} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>
      </ScrollView>
    </AppScreen>
  );
}

function PathCard({
  icon,
  title,
  sub,
  gradient,
  onPress,
}: {
  icon: IconName;
  title: string;
  sub: string;
  gradient?: boolean;
  onPress: () => void;
}) {
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${title}، ${sub}`}
      style={styles.pathCard}
    >
      <View style={[styles.pathIcon, gradient && micGradient]}>
        <Icon
          name={icon}
          size={24}
          color={gradient ? colors.onAccent : colors.accent}
          strokeWidth={2}
        />
      </View>
      <View style={styles.pathText}>
        <Text style={styles.pathTitle}>{title}</Text>
        <Text style={styles.pathSub}>{sub}</Text>
      </View>
      <Icon
        name="chevronStart"
        size={18}
        color={colors.muted}
        strokeWidth={2}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  hero: {
    alignItems: 'flex-start',
    gap: 14,
    paddingBottom: space.sm,
    paddingHorizontal: space.xl,
    paddingTop: 40,
  },
  lead: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    textAlign: 'right',
  },
  paths: { gap: space.md, paddingHorizontal: space.xl, paddingTop: 20 },
  pathCard: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  pathIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.tile,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  pathText: { flex: 1 },
  pathTitle: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: typeScale.body,
    textAlign: 'right',
  },
  pathSub: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  perm: {
    alignItems: 'flex-start',
    backgroundColor: colors.borderSoft,
    borderColor: colors.border,
    borderRadius: radius.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.md,
    marginHorizontal: space.xl,
    marginTop: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
  },
  permText: {
    color: colors.textSecondary,
    flex: 1,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    textAlign: 'right',
  },
  actions: {
    gap: 6,
    marginTop: 'auto',
    paddingBottom: 10,
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    paddingBottom: space.xl,
    paddingTop: space.sm,
  },
  dot: {
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    height: 6,
    width: 6,
  },
  dotOn: { backgroundColor: colors.accent, width: 20 },
});
