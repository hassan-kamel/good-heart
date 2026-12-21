import {
  colors,
  elevation,
  lineHeight,
  radius,
  space,
  typeScale,
} from '@good-heart/design-system';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appFonts } from '../lib/fonts';
import { formatPoints } from '../lib/format';
import { directionStyle, rtl } from '../lib/rtl';
import { Backdrop } from './backdrop';
import { Brand } from './brand';
import { gradient, micGradient, recordGradient } from './gradient';
import { Icon, type IconName } from './icons';
import { PressableScale, enter, popIn } from './motion';
import Animated from 'react-native-reanimated';
import { haptic } from '../lib/haptics';

export function Screen({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

/** Qalb Saleem page: grid + leaves behind content, safe-area aware, RTL-aware. */
export function AppScreen({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, directionStyle(), { paddingTop: insets.top }]}>
      <Backdrop />
      <View style={styles.screenBody}>{children}</View>
      {footer}
    </View>
  );
}

export function BrandMark({ size = 56 }: { size?: number }) {
  return <Brand size={size} wordSize={size >= 56 ? 24 : 20} />;
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Text role="heading" aria-level={1} style={styles.title}>
      {children}
    </Text>
  );
}

export function Body({
  children,
  tone = 'default',
}: {
  children: ReactNode;
  tone?: 'default' | 'muted' | 'negative' | 'accent';
}) {
  return (
    <Text
      style={[
        styles.body,
        tone === 'muted' && styles.muted,
        tone === 'negative' && styles.negative,
        tone === 'accent' && styles.accent,
      ]}
    >
      {children}
    </Text>
  );
}

export function Meta({
  children,
  tone = 'muted',
  center,
}: {
  children: ReactNode;
  tone?: 'muted' | 'negative' | 'accent' | 'strong';
  center?: boolean;
}) {
  return (
    <Text
      style={[
        styles.meta,
        tone === 'negative' && styles.negative,
        tone === 'accent' && styles.accent,
        tone === 'strong' && styles.metaStrong,
        center && styles.center,
      ]}
    >
      {children}
    </Text>
  );
}

/** Screen header: optional back button, greeting line, title, trailing slot. */
export function ScreenHeader({
  title,
  eyebrow,
  subtitle,
  onBack,
  backLabel = 'رجوع',
  trailing,
}: {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <IconButton icon="back" label={backLabel} onPress={onBack} />
      ) : null}
      <View style={styles.headerTitles}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Title>{title}</Title>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      to={0.92}
      style={styles.iconButton}
    >
      <Icon name={icon} size={19} color={colors.text} strokeWidth={1.7} />
    </PressableScale>
  );
}

export type CardTone = 'plain' | 'gold' | 'teal' | 'negative' | 'accent';

export function Card({
  children,
  tone = 'plain',
  style,
  onPress,
  accessibilityLabel,
  expanded,
}: {
  children: ReactNode;
  tone?: CardTone;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  expanded?: boolean;
}) {
  const toneStyle = cardTones[tone];
  if (onPress) {
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={expanded === undefined ? undefined : { expanded }}
        onPress={onPress}
        to={0.98}
        style={[styles.card, toneStyle, style]}
      >
        {children}
      </PressableScale>
    );
  }
  return <View style={[styles.card, toneStyle, style]}>{children}</View>;
}

export function SectionHead({
  title,
  trailing,
  pill,
}: {
  title: string;
  trailing?: string;
  pill?: string;
}) {
  return (
    <View style={styles.sectionHead}>
      <Text role="heading" aria-level={2} style={styles.sectionTitle}>
        {title}
      </Text>
      {pill ? (
        <Text style={styles.countPill}>{pill}</Text>
      ) : trailing ? (
        <Meta>{trailing}</Meta>
      ) : null}
    </View>
  );
}

export function PointsChip({
  points,
  size = 'md',
}: {
  points: number;
  size?: 'sm' | 'md';
}) {
  const negative = points < 0;
  return (
    <Text
      style={[
        styles.pointsChip,
        size === 'sm' && styles.pointsChipSm,
        negative ? styles.pointsChipNeg : styles.pointsChipPos,
      ]}
    >
      {formatPoints(points)}
    </Text>
  );
}

export function DetailChip({
  label,
  points,
}: {
  label: string;
  points: number;
}) {
  return (
    <View style={styles.detailChip}>
      <Text style={styles.detailChipLabel}>{label}</Text>
      <Text style={[styles.detailChipPoints, points < 0 && styles.negative]}>
        {formatPoints(points)}
      </Text>
    </View>
  );
}

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  /** Small second line, e.g. the points this option is worth. */
  hint?: string;
  tone?: 'positive' | 'negative';
};

/** Single-choice control. Tapping the selected option again clears it. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  disabled,
  label,
  allowClear = true,
}: {
  options: readonly SegmentOption<T>[];
  value: T | null | undefined;
  onChange: (next: T | null) => void;
  disabled?: boolean;
  label: string;
  allowClear?: boolean;
}) {
  return (
    <View role="radiogroup" aria-label={label} style={styles.seg}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={selected}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => {
              haptic.select();
              onChange(selected && allowClear ? null : option.value);
            }}
            style={({ pressed }) => [
              styles.segItem,
              selected && styles.segItemOn,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.segLabel,
                selected &&
                  (option.tone === 'negative'
                    ? styles.negative
                    : styles.segLabelOn),
              ]}
            >
              {option.label}
            </Text>
            {option.hint ? (
              <Text
                style={[
                  styles.segHint,
                  option.tone === 'negative' && styles.negative,
                ]}
              >
                {option.hint}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function CheckChip({
  label,
  points,
  checked,
  onToggle,
  disabled,
}: {
  label: string;
  points?: number;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <PressableScale
      role="checkbox"
      aria-checked={checked}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onToggle();
      }}
      to={0.95}
      style={[styles.checkChip, checked && styles.checkChipOn]}
    >
      <CheckBox checked={checked} />
      <Text style={styles.checkLabel}>{label}</Text>
      {points !== undefined ? (
        <Text style={[styles.checkPoints, points < 0 && styles.negative]}>
          {formatPoints(points)}
        </Text>
      ) : null}
    </PressableScale>
  );
}

export function CheckBox({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.box, checked && styles.boxOn]}>
      {checked ? (
        <Animated.View {...enter(popIn)}>
          <Icon
            name="check"
            size={14}
            color={colors.onAccent}
            strokeWidth={2.6}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

export function Stepper({
  value,
  min = 0,
  max,
  onChange,
  disabled,
  decreaseLabel,
  increaseLabel,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  decreaseLabel: string;
  increaseLabel: string;
}) {
  const canDec = !disabled && value > min;
  const canInc = !disabled && (max === undefined || value < max);
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={decreaseLabel}
        disabled={!canDec}
        onPress={() => onChange(value - 1)}
        style={({ pressed }) => [
          styles.stepBtn,
          !canDec && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.stepSign}>−</Text>
      </Pressable>
      <Text style={styles.stepValue} accessibilityLiveRegion="polite">
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={increaseLabel}
        disabled={!canInc}
        onPress={() => onChange(value + 1)}
        style={({ pressed }) => [
          styles.stepBtn,
          !canInc && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.stepSign}>+</Text>
      </Pressable>
    </View>
  );
}

/**
 * Progress track. The fill never renders below 3% wide (handoff §1), so an
 * early step still shows; the accessible value stays exact.
 */
export function ProgressBar({
  percent,
  height = 10,
  tone = 'solid',
  label,
}: {
  percent: number;
  height?: number;
  tone?: 'solid' | 'gradient';
  label?: string;
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <View
      style={[styles.track, { height }]}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <Animated.View
        style={[
          styles.fill,
          tone === 'gradient' && micGradient,
          {
            width: `${Math.max(3, value)}%`,
            transitionProperty: 'width',
            transitionDuration: 600,
            transitionTimingFunction: 'ease-out',
          },
        ]}
      />
    </View>
  );
}

/** Grey rounded note box (`.note`). */
export function Note({ children }: { children: ReactNode }) {
  return <Text style={styles.note}>{children}</Text>;
}

/** Pill toggle (`.toggle`): one choice from a few, e.g. ranges. */
export function PillToggle<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <View role="tablist" aria-label={label} style={styles.toggle}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="tab"
            aria-selected={on}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option.value)}
            style={[styles.toggleItem, on && styles.toggleItemOn]}
          >
            <Text style={[styles.toggleLabel, on && styles.toggleLabelOn]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Soft chip (`.d-chip`): neutral, positive or negative. */
export function Chip({
  children,
  tone = 'positive',
}: {
  children: ReactNode;
  tone?: 'positive' | 'negative' | 'mute' | 'warn';
}) {
  return (
    <Text
      style={[
        styles.chip,
        tone === 'negative' && styles.chipNeg,
        tone === 'mute' && styles.chipMute,
        tone === 'warn' && styles.chipWarn,
      ]}
    >
      {children}
    </Text>
  );
}

/** Text with highlighted spans (`.hl`), for transcripts. */
export function HighlightedText({
  text,
  highlights,
  style,
}: {
  text: string;
  highlights: readonly {
    start: number;
    end: number;
    tone: 'positive' | 'negative';
  }[];
  style?: StyleProp<TextStyle>;
}) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  highlights.forEach((h, index) => {
    if (h.start > cursor) parts.push(text.slice(cursor, h.start));
    parts.push(
      <Text
        key={index}
        style={[styles.hl, h.tone === 'negative' && styles.hlNeg]}
      >
        {text.slice(h.start, h.end)}
      </Text>,
    );
    cursor = h.end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <Text style={[styles.transcript, style]}>{parts}</Text>;
}

/** Round initial avatar: soft by default, gradient for "me" / first place. */
export function Avatar({
  initial,
  size = 36,
  tone = 'soft',
}: {
  initial: string;
  size?: number;
  tone?: 'soft' | 'accent' | 'gradient' | 'brand';
}) {
  return (
    <View
      aria-hidden
      style={[
        styles.avatar,
        { width: size, height: size },
        tone === 'accent' && styles.avatarAccent,
        tone === 'brand' && styles.avatarBrand,
        tone === 'gradient' && micGradient,
      ]}
    >
      <Text
        style={[
          styles.avatarText,
          { fontSize: Math.round(size * 0.42) },
          tone === 'brand' && styles.accent,
          (tone === 'accent' || tone === 'gradient') && styles.onAccent,
        ]}
      >
        {initial}
      </Text>
    </View>
  );
}

/** Gradient mic button; red while recording. */
export function MicButton({
  size,
  recording,
  onPress,
  label,
  disabled,
}: {
  size: number;
  recording?: boolean;
  onPress: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(recording), disabled }}
      aria-pressed={Boolean(recording)}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.mic,
        { width: size, height: size },
        recording ? styles.micRec : styles.micIdle,
        recording ? recordGradient : micGradient,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon
        name="mic"
        size={Math.round(size * 0.38)}
        color={colors.onAccent}
        strokeWidth={2}
      />
    </Pressable>
  );
}

export function Banner({
  children,
  tone = 'muted',
  icon = 'info',
  onDismiss,
  dismissLabel,
}: {
  children: ReactNode;
  tone?: 'muted' | 'negative' | 'accent';
  icon?: IconName;
  /** Shows a close button; the banner's owner hides it. */
  onDismiss?: () => void;
  dismissLabel?: string;
}) {
  const color =
    tone === 'negative'
      ? colors.negative
      : tone === 'accent'
        ? colors.accent
        : colors.muted;
  return (
    <View
      style={[
        styles.banner,
        tone === 'negative' && styles.bannerNegative,
        tone === 'accent' && styles.bannerAccent,
      ]}
      accessibilityLiveRegion="polite"
    >
      <Icon name={icon} size={18} color={color} />
      <Text style={[styles.bannerText, { color }]}>{children}</Text>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={dismissLabel}
          hitSlop={12}
        >
          <Icon name="x" size={16} color={color} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={colors.muted}
        style={[styles.input, props.style]}
        textAlign="right"
      />
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      haptics
      style={[styles.primary, (disabled || busy) && styles.primaryDisabled]}
    >
      {busy ? (
        <ActivityIndicator color={colors.onAccent} />
      ) : (
        <Text style={styles.primaryLabel}>{label}</Text>
      )}
    </PressableScale>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.secondary, disabled && styles.primaryDisabled]}
    >
      <Text style={styles.secondaryLabel}>{label}</Text>
    </PressableScale>
  );
}

export function GhostButton({
  label,
  onPress,
  icon,
  block,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  block?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.ghost, block && styles.ghostBlock]}
    >
      {icon ? <Icon name={icon} size={16} color={colors.accent} /> : null}
      <Text style={styles.ghostLabel}>{label}</Text>
    </PressableScale>
  );
}

const pulse = {
  animationName: {
    '0%': { opacity: 0.55 },
    '50%': { opacity: 1 },
    '100%': { opacity: 0.55 },
  },
  animationDuration: '1.4s',
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
} as const;

function Bone({ style }: { style: StyleProp<ViewStyle> }) {
  return <Animated.View style={[styles.bone, pulse, style]} />;
}

/**
 * Skeleton screen shaped like a typical page (header, hero card, rows)
 * instead of a bare spinner. The label stays for screen readers.
 */
export function LoadingBlock({ label }: { label: string }) {
  return (
    <View
      style={styles.loading}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <View style={styles.skHeader}>
        <Bone style={styles.skEyebrow} />
        <Bone style={styles.skTitle} />
      </View>
      <Bone style={styles.skHero} />
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.skRow}>
          <Bone style={styles.skDot} />
          <View style={styles.skLines}>
            <Bone style={styles.skLine} />
            <Bone style={styles.skLineShort} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Sticky bottom bar used by manual check: a total and a primary action. */
export function TotalBar({
  label,
  detail,
  points,
  action,
}: {
  label: string;
  detail: string;
  points: number;
  action: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.totalBar,
        { paddingBottom: Math.max(insets.bottom, space.md) },
      ]}
    >
      <View style={styles.totalRow}>
        <View style={styles.totalText}>
          <Text style={styles.totalLabel}>{label}</Text>
          <Meta>{detail}</Meta>
        </View>
        <Text
          style={[styles.totalPoints, points < 0 && styles.negative]}
          accessibilityLiveRegion="polite"
        >
          {formatPoints(points)}
        </Text>
      </View>
      {action}
    </View>
  );
}

const cardTones = StyleSheet.create({
  plain: {},
  gold: {
    borderColor: colors.goldBorder,
    ...gradient(`linear-gradient(150deg, ${colors.goldSoft}, transparent 55%)`),
  },
  teal: {
    borderColor: colors.accentBorder,
    ...gradient(
      `linear-gradient(150deg, ${colors.accentSoft}, transparent 60%)`,
    ),
  },
  accent: {
    borderColor: colors.accentBorder,
  },
  negative: {
    borderColor: colors.negativeBorder,
    ...gradient(
      `linear-gradient(0deg, ${colors.negativeSoft}, ${colors.negativeSoft})`,
    ),
  },
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    ...rtl,
  },
  screenBody: { flex: 1 },
  title: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: typeScale.title,
    lineHeight: typeScale.title * lineHeight.heading,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  body: {
    color: colors.textSecondary,
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    lineHeight: typeScale.body * lineHeight.body,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  meta: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    lineHeight: typeScale.micro * lineHeight.caption,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  metaStrong: { color: colors.textSecondary, fontFamily: appFonts.uiBold },
  center: { textAlign: 'center' },
  muted: { color: colors.muted },
  negative: { color: colors.negative },
  accent: { color: colors.accent },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.4 },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    paddingBottom: space.md,
    paddingHorizontal: 18,
    paddingTop: space.sm,
  },
  headerTitles: { flex: 1, gap: 2 },
  eyebrow: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
    textAlign: 'right',
  },
  subtitle: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.6,
    textAlign: 'right',
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    boxShadow: elevation.card,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.card,
    borderWidth: 1,
    boxShadow: elevation.card,
    padding: space.lg,
  },
  sectionHead: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'space-between',
    marginBottom: space.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    lineHeight: typeScale.section * lineHeight.heading,
    textAlign: 'right',
  },
  countPill: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
    borderRadius: radius.pill,
    borderWidth: 1,
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pointsChip: {
    borderRadius: radius.pill,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  pointsChipSm: { fontSize: typeScale.micro, paddingHorizontal: space.sm },
  pointsChipPos: { backgroundColor: colors.accentSoft, color: colors.accent },
  pointsChipNeg: {
    backgroundColor: colors.negativeSoft,
    color: colors.negative,
  },
  detailChip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: space.xs,
  },
  detailChipLabel: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
  },
  detailChipPoints: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  seg: {
    backgroundColor: colors.borderSoft,
    borderRadius: 14,
    flexDirection: 'row',
    gap: space.xs,
    padding: space.xs,
  },
  segItem: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: space.sm,
  },
  segItemOn: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    boxShadow: elevation.card,
  },
  segLabel: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.control,
    textAlign: 'center',
  },
  segLabelOn: { color: colors.accent },
  segHint: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  checkChip: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.sm,
    minHeight: 44,
    paddingHorizontal: space.md,
  },
  checkChipOn: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  checkLabel: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.control,
  },
  checkPoints: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  box: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 5,
    borderWidth: 1.5,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  stepper: {
    alignItems: 'center',
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space.xs,
    padding: space.xs,
  },
  stepBtn: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  stepSign: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    lineHeight: typeScale.section * 1.2,
  },
  stepValue: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    fontVariant: ['tabular-nums'],
    minWidth: 32,
    textAlign: 'center',
  },
  track: {
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    height: 10,
    overflow: 'hidden',
  },
  fill: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    height: '100%',
  },
  banner: {
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.sm,
    padding: space.md,
  },
  bannerNegative: {
    backgroundColor: colors.negativeSoft,
    borderColor: colors.negativeBorder,
  },
  bannerAccent: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  bannerText: {
    flex: 1,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * lineHeight.caption,
    textAlign: 'right',
  },
  field: { gap: space.sm },
  label: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.control,
    borderWidth: 1,
    color: colors.text,
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    writingDirection: 'rtl',
  },
  primary: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.input,
    boxShadow: elevation.primary,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: space.md,
  },
  secondary: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.input,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
  },
  secondaryLabel: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.primaryAction,
  },
  primaryDisabled: { opacity: 0.45 },
  primaryPressed: { backgroundColor: colors.accentHover },
  primaryLabel: {
    color: colors.onAccent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.primaryAction,
  },
  ghost: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: space.xs,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: space.sm,
  },
  ghostBlock: { alignSelf: 'stretch', minHeight: 52 },
  ghostLabel: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.control,
    textAlign: 'center',
  },
  loading: {
    backgroundColor: colors.background,
    flex: 1,
    gap: space.md,
    paddingHorizontal: 20,
    paddingTop: 72,
  },
  bone: { backgroundColor: colors.borderSoft, borderRadius: 10 },
  skHeader: { alignItems: 'flex-start', gap: space.sm, marginBottom: space.sm },
  skEyebrow: { height: 12, width: 140 },
  skTitle: { height: 28, width: 110 },
  skHero: { borderRadius: radius.card, height: 150 },
  skRow: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    flexDirection: 'row',
    gap: space.md,
    padding: space.lg,
  },
  skDot: { borderRadius: 12, height: 36, width: 36 },
  skLines: { flex: 1, gap: 8 },
  skLine: { height: 14, width: '55%' },
  skLineShort: { height: 10, width: '35%' },
  totalBar: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderTopWidth: 1,
    boxShadow: elevation.navigation,
    gap: space.md,
    paddingHorizontal: 18,
    paddingTop: space.md,
  },
  totalRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    justifyContent: 'space-between',
  },
  totalText: { flex: 1, gap: 2 },
  totalLabel: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  totalPoints: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.display,
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  onAccent: { color: colors.onAccent },
  note: {
    backgroundColor: colors.borderSoft,
    borderRadius: 12,
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.6,
    paddingHorizontal: 14,
    paddingVertical: space.md,
    textAlign: 'right',
  },
  toggle: {
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space.xs,
    padding: space.xs,
  },
  toggleItem: {
    alignItems: 'center',
    borderRadius: radius.pill,
    flex: 1,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 10,
  },
  toggleItemOn: { backgroundColor: colors.surface, boxShadow: elevation.card },
  toggleLabel: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'center',
  },
  toggleLabelOn: { color: colors.accent },
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  chipNeg: { backgroundColor: colors.negativeSoft, color: colors.negative },
  chipMute: { backgroundColor: colors.borderSoft, color: colors.muted },
  chipWarn: { backgroundColor: colors.warnSoft, color: colors.warn },
  transcript: {
    color: colors.textSecondary,
    fontFamily: appFonts.ui,
    fontSize: 15,
    lineHeight: 15 * 1.8,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  hl: {
    backgroundColor: colors.accentSoft,
    borderRadius: 4,
    color: colors.accent,
    fontFamily: appFonts.uiBold,
  },
  hlNeg: { backgroundColor: colors.negativeSoft, color: colors.negative },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  avatarAccent: { backgroundColor: colors.accent },
  avatarBrand: { backgroundColor: colors.accentSoft },
  avatarText: {
    color: colors.textSecondary,
    fontFamily: appFonts.display,
  },
  mic: {
    alignItems: 'center',
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  micIdle: {
    backgroundColor: colors.accentBright,
    boxShadow: elevation.micStrong,
  },
  micRec: { backgroundColor: colors.negative, boxShadow: elevation.record },
});
