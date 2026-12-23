import {
  colors,
  lineHeight,
  space,
  typeScale,
} from '@good-heart/design-system';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Brand } from '../../components/brand';
import { Icon } from '../../components/icons';
import { AppScreen, Card, Meta, ScreenHeader } from '../../components/ui';
import { ABOUT_LINKS } from '../../lib/about-links';
import { copy } from '../../lib/copy';
import { appFonts } from '../../lib/fonts';

/** «عن التطبيق»: version, what stays on the phone, the project and licence. */
export default function AboutScreen() {
  // Stamped from the release tag by scripts/set-app-version.mjs.
  const version = Constants.expoConfig?.version;
  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={copy.about}
          onBack={() => router.navigate('/(app)/profile')}
          backLabel={copy.back}
        />
        <View style={styles.pad}>
          <Card style={styles.brandCard}>
            <Brand />
            {version ? <Meta>{copy.aboutVersion(version)}</Meta> : null}
            <Text style={styles.body}>{copy.aboutBody}</Text>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>{copy.aboutPrivacyTitle}</Text>
            <Text style={styles.body}>{copy.aboutPrivacyBody}</Text>
          </Card>
          <Card>
            <Text style={styles.cardTitle}>{copy.aboutOpenTitle}</Text>
            <Text style={styles.body}>{copy.aboutOpenBody}</Text>
            <View>
              {ABOUT_LINKS.map(({ key, url }) => (
                <Pressable
                  key={key}
                  onPress={() => void Linking.openURL(url).catch(() => {})}
                  accessibilityRole="link"
                  style={styles.link}
                >
                  <Text style={styles.linkText}>{copy.aboutLinks[key]}</Text>
                  <Icon name="link" size={16} color={colors.accent} />
                </Pressable>
              ))}
            </View>
            <Meta>{copy.aboutLinksHint}</Meta>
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
  brandCard: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
  },
  cardTitle: {
    fontFamily: appFonts.display,
    fontSize: typeScale.section,
    color: colors.text,
  },
  body: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    lineHeight: typeScale.body * lineHeight.body,
    color: colors.text,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  linkText: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    color: colors.accent,
  },
});
