import {
  colors,
  elevation,
  radius,
  size,
  space,
  typeScale,
} from '@good-heart/design-system';
import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { copy } from '../lib/copy';
import { appFonts } from '../lib/fonts';
import { Icon, type IconName } from './icons';

/** Auth input from the handoff: icon, 52px min height, 14px radius, focus ring. */
export function AuthField({
  label,
  icon,
  secure,
  ltr,
  footer,
  ...props
}: TextInputProps & {
  label: string;
  icon: IconName;
  secure?: boolean;
  /** Email and password are typed left-to-right but stay right-aligned. */
  ltr?: boolean;
  footer?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.input, focused && styles.inputFocused]}>
        <Icon name={icon} size={20} color={colors.muted} />
        <TextInput
          {...props}
          accessibilityLabel={label}
          secureTextEntry={secure ? !shown : false}
          placeholderTextColor={colors.placeholder}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[styles.text, ltr && styles.ltr]}
          textAlign="right"
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? copy.hidePassword : copy.showPassword}
            aria-pressed={shown}
            accessibilityState={{ selected: shown }}
            onPress={() => setShown(!shown)}
            style={styles.eye}
            hitSlop={8}
          >
            <Icon
              name={shown ? 'eye' : 'eyeOff'}
              size={20}
              color={colors.muted}
            />
          </Pressable>
        ) : null}
      </View>
      {footer}
    </View>
  );
}

/** Checkbox row (`.chk`) with the label beside it. */
export function CheckRow({
  checked,
  onToggle,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={styles.chk}
    >
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? (
          <Icon
            name="check"
            size={13}
            color={colors.onAccent}
            strokeWidth={3}
          />
        ) : null}
      </View>
      <Text style={styles.chkText}>{children}</Text>
    </Pressable>
  );
}

/** "أو" divider. */
export function OrDivider() {
  return (
    <View style={styles.or} aria-hidden>
      <View style={styles.orLine} />
      <Text style={styles.orText}>أو</Text>
      <View style={styles.orLine} />
    </View>
  );
}

/** Three-step progress bar for sign-up and onboarding. */
export function StepsBar({ step, of }: { step: number; of: number }) {
  return (
    <View
      style={styles.steps}
      accessible
      accessibilityLabel={copy.stepOf(step, of)}
    >
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={[styles.stepBar, i < step && styles.stepOn]} />
      ))}
    </View>
  );
}

/**
 * Guidance only: four segments from length and character mix. The hard rule
 * is Better Auth's minimum of 8 characters (plans/08-auth-and-security.md
 * sets no stricter policy).
 */
export function passwordScore(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[0-9]/.test(pw) && /[^\w]|[A-Z]/.test(pw)) s += 1;
  if (/[a-zA-Z؀-ۿ]/.test(pw) && /[0-9]/.test(pw)) s += 1;
  return Math.max(1, Math.min(4, s)) as 1 | 2 | 3 | 4;
}

export function StrengthMeter({ password }: { password: string }) {
  const score = passwordScore(password);
  const tone = [
    colors.borderSoft,
    colors.negative,
    colors.amber,
    colors.leafBright,
    colors.accent,
  ][score];
  return (
    <View style={styles.strength} accessibilityLiveRegion="polite">
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((n) => (
          <View
            key={n}
            style={[
              styles.bar,
              score >= n && { backgroundColor: tone ?? colors.borderSoft },
            ]}
          />
        ))}
      </View>
      <Text style={styles.strengthText}>
        {copy.passwordStrength}{' '}
        <Text style={styles.strengthValue}>{copy.strengthLabels[score]}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  input: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.input,
    borderWidth: 1,
    boxShadow: elevation.input,
    flexDirection: 'row',
    gap: 10,
    minHeight: size.input,
    paddingHorizontal: 14,
  },
  inputFocused: {
    borderColor: colors.gold,
    boxShadow: elevation.focusRing,
  },
  text: {
    color: colors.text,
    flex: 1,
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    minWidth: 0,
    paddingVertical: 14,
    writingDirection: 'rtl',
    // The wrapper draws the focus ring; drop the browser's inner outline.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  ltr: { textAlign: 'right', writingDirection: 'ltr' },
  eye: {
    alignItems: 'center',
    borderRadius: 8,
    justifyContent: 'center',
    marginLeft: -6,
    minHeight: 36,
    minWidth: 36,
  },
  chk: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    minHeight: 24,
  },
  box: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 6,
    borderWidth: 1.5,
    height: 20,
    justifyContent: 'center',
    marginTop: 1,
    width: 20,
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chkText: {
    color: colors.textSecondary,
    flexShrink: 1,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    textAlign: 'right',
  },
  or: { alignItems: 'center', flexDirection: 'row', gap: space.md },
  orLine: { backgroundColor: colors.border, flex: 1, height: 1 },
  orText: { color: colors.muted, fontFamily: appFonts.ui, fontSize: 13 },
  steps: { flexDirection: 'row', gap: 6, marginTop: space.lg },
  stepBar: {
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    flex: 1,
    height: 4,
  },
  stepOn: { backgroundColor: colors.accent },
  strength: { gap: 6, marginTop: 2 },
  bars: { flexDirection: 'row', gap: 4 },
  bar: {
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    flex: 1,
    height: 5,
  },
  strengthText: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    textAlign: 'right',
  },
  strengthValue: { fontFamily: appFonts.uiBold },
});
