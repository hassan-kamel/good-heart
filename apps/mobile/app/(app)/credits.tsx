import { colors, space, typeScale } from '@good-heart/design-system';
import { router } from 'expo-router';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Icon } from '../../components/icons';
import { AppScreen, Card, Meta, ScreenHeader } from '../../components/ui';
import { copy } from '../../lib/copy';
import { appFonts } from '../../lib/fonts';
import { SOUND_CREDITS } from '../../lib/sound-credits';

/** «مصادر الأصوات»: who recorded the dhikr voices, and their licences. */
export default function CreditsScreen() {
  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={copy.soundCredits}
          subtitle={copy.creditsSub}
          onBack={() =>
            router.canGoBack()
              ? router.back()
              : router.navigate('/(app)/profile')
          }
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          <Card>
            <Text style={styles.cardTitle}>{copy.creditsDhikr}</Text>
            {SOUND_CREDITS.map((c) => (
              <View key={c.key} style={styles.row}>
                <Text style={styles.phrase}>«{c.phrase}»</Text>
                <Meta>{copy.creditsSpeaker(c.speaker)}</Meta>
                <Meta>{copy.creditsLicense(c.license)}</Meta>
                <Pressable
                  onPress={() => void Linking.openURL(c.url)}
                  accessibilityRole="link"
                  style={styles.link}
                >
                  <Text style={styles.linkText}>
                    {copy.creditsSource}: Wikimedia Commons
                  </Text>
                  <Icon name="link" size={14} color={colors.accent} />
                </Pressable>
              </View>
            ))}
            <Meta>{copy.creditsEdited}</Meta>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>{copy.creditsNature}</Text>
            <Meta>{copy.creditsNatureBody}</Meta>
          </Card>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: space.xxl, paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 18 },
  cardTitle: {
    fontFamily: appFonts.display,
    fontSize: typeScale.section,
    color: colors.text,
  },
  row: {
    gap: 2,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  phrase: {
    fontFamily: appFonts.display,
    fontSize: typeScale.stat,
    color: colors.text,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 32,
  },
  linkText: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    color: colors.accent,
  },
});
