import {
  colors,
  elevation,
  radius,
  space,
  typeScale,
} from '@good-heart/design-system';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { copy } from '../lib/copy';
import { appFonts } from '../lib/fonts';
import { Icon } from './icons';
import { PrimaryButton, SecondaryButton } from './ui';

/**
 * Consent before OS / browser speech recognition that may send audio off
 * device (plans/09: cloud recognition needs explicit consent).
 */
export function SpeechConsent({
  visible,
  onAccept,
  onDecline,
}: {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDecline}
    >
      <View style={styles.root}>
        <View
          role="alertdialog"
          aria-label={copy.speechConsentTitle}
          style={styles.box}
        >
          <Icon name="shield" size={28} color={colors.accent} strokeWidth={2} />
          <Text style={styles.title}>{copy.speechConsentTitle}</Text>
          <Text style={styles.body}>{copy.speechConsentBody}</Text>
          <View style={styles.btns}>
            <View style={styles.flex}>
              <SecondaryButton label={copy.cancel} onPress={onDecline} />
            </View>
            <View style={styles.flex}>
              <PrimaryButton
                label={copy.speechConsentAccept}
                onPress={onAccept}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'center',
    padding: space.xl,
  },
  box: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    boxShadow: elevation.raised,
    gap: space.md,
    maxWidth: 380,
    padding: space.xl,
    width: '100%',
  },
  title: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    textAlign: 'center',
  },
  body: {
    color: colors.textSecondary,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.6,
    textAlign: 'center',
  },
  btns: { alignSelf: 'stretch', flexDirection: 'row', gap: 10, marginTop: 4 },
  flex: { flex: 1 },
});
