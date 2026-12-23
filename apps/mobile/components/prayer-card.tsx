import { colors, space, typeScale } from '@good-heart/design-system';
import type { FardStatus } from '@good-heart/core';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { copy, fardStatusLabels } from '../lib/copy';
import { fardOptions, type PrayerView } from '../lib/day-model';
import { appFonts } from '../lib/fonts';
import { formatPoints } from '../lib/format';
import { Icon } from './icons';
import { FloatUp, PressableScale, enter, exit, popIn } from './motion';
import { Card, Chip, GhostButton, Meta, Segmented } from './ui';
import { textStart } from '../lib/rtl';

/** Today's prayer card: single-open accordion (handoff board 4). */
export function PrayerCard({
  prayer,
  open,
  onToggle,
  onQuickSet,
  onEdit,
  onVoice,
  busy,
  locked,
}: {
  prayer: PrayerView;
  open: boolean;
  onToggle: () => void;
  onQuickSet: (status: FardStatus | null) => void;
  onEdit: () => void;
  /** Omitted when FEATURE_VOICE is off (manual-only Today). */
  onVoice?: () => void;
  busy: boolean;
  locked: boolean;
}) {
  const { status } = prayer;
  const missed = status === 'missed' || status === 'qada';
  const extrasDone = prayer.extras.filter((e) => e.done).length;
  // A count, not names: names truncated mid-word on small phones.
  const line = status
    ? extrasDone > 0
      ? `${fardStatusLabels[status]} · ${copy.extrasDone(extrasDone)}`
      : fardStatusLabels[status]
    : copy.notLoggedYet;
  const gained = status && prayer.totalPoints > 0 ? prayer.totalPoints : null;

  return (
    <Card style={styles.card}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${prayer.name}${copy.comma}${line}`}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={onToggle}
        to={0.985}
        style={styles.row}
      >
        <View
          style={[
            styles.dot,
            !status && styles.dotPending,
            missed && styles.dotNeg,
          ]}
        >
          <Animated.View
            key={status ?? 'none'}
            {...(status ? enter(popIn) : {})}
          >
            <Icon
              name={!status ? 'clock' : missed ? 'x' : 'check'}
              size={18}
              color={
                !status
                  ? colors.muted
                  : missed
                    ? colors.negative
                    : colors.accent
              }
              strokeWidth={2.2}
            />
          </Animated.View>
        </View>
        <View style={styles.text}>
          <Text style={styles.name}>{prayer.name}</Text>
          <Text style={styles.time} numberOfLines={1}>
            {line}
          </Text>
        </View>
        {busy ? (
          <ActivityIndicator color={colors.accent} size="small" />
        ) : status ? (
          <View>
            <Chip tone={prayer.totalPoints < 0 ? 'negative' : 'positive'}>
              {formatPoints(prayer.totalPoints)}
            </Chip>
            <FloatUp
              text={formatPoints(gained ?? 0)}
              trigger={gained}
              style={styles.float}
            />
          </View>
        ) : null}
        <Animated.View
          style={{
            transform: [{ rotate: open ? '180deg' : '0deg' }],
            transitionDuration: 180,
            transitionProperty: 'transform',
            transitionTimingFunction: 'ease-out',
          }}
        >
          <Icon
            name="chevronDown"
            size={18}
            color={colors.muted}
            strokeWidth={2}
          />
        </Animated.View>
      </PressableScale>

      {open ? (
        <Animated.View
          {...enter(FadeIn.duration(180))}
          {...exit(FadeOut.duration(110))}
          style={styles.body}
        >
          {status ? (
            <>
              <View style={styles.chips}>
                <Chip tone={prayer.fardPoints < 0 ? 'negative' : 'positive'}>
                  {status === 'missed'
                    ? copy.prayerResults.missed
                    : fardStatusLabels[status]}{' '}
                  {formatPoints(prayer.fardPoints)}
                </Chip>
                {prayer.extras
                  .filter((e) => e.done)
                  .map(({ extra }) => (
                    <Chip key={extra.id}>
                      {extra.label} {formatPoints(extra.points)}
                    </Chip>
                  ))}
              </View>
              {!locked ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={onEdit}
                  style={styles.edit}
                >
                  <Text style={styles.editText}>{copy.editEntry}</Text>
                </Pressable>
              ) : null}
            </>
          ) : locked ? (
            <Meta>{copy.dayLocked}</Meta>
          ) : (
            <>
              <Segmented
                label={copy.prayerStatusLabel(prayer.name)}
                options={fardOptions()}
                value={status}
                onChange={onQuickSet}
                disabled={busy}
              />
              <Meta>{copy.quickSetHint}</Meta>
              <View style={styles.actions}>
                {onVoice ? (
                  <GhostButton
                    icon="mic"
                    label={copy.logByVoice}
                    onPress={onVoice}
                  />
                ) : null}
                <GhostButton
                  icon="hand"
                  label={copy.logManually}
                  onPress={onEdit}
                />
              </View>
            </>
          )}
        </Animated.View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', padding: 0 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    minHeight: 44,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
  },
  dot: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  dotNeg: { backgroundColor: colors.negativeSoft },
  dotPending: { backgroundColor: colors.borderSoft },
  text: { flex: 1, minWidth: 0 },
  name: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    lineHeight: typeScale.section * 1.3,
    ...textStart,
  },
  time: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    lineHeight: typeScale.caption * 1.5,
    ...textStart,
  },
  float: { top: -18 },
  body: {
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    gap: space.sm,
    paddingBottom: 14,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  edit: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  editText: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
