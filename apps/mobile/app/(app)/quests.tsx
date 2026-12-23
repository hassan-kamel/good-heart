import { colors, radius, space, typeScale } from '@good-heart/design-system';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brandCardGradient } from '../../components/gradient';
import { Icon, type IconName } from '../../components/icons';
import { Enter } from '../../components/motion';
import { TAB_BAR_CLEARANCE } from '../../components/tab-bar';
import {
  AppScreen,
  Banner,
  Card,
  Chip,
  LoadingBlock,
  PrimaryButton,
  ScreenHeader,
  SecondaryButton,
} from '../../components/ui';
import { LocalError, fetchQuests, pickQuest } from '../../lib/local';
import { copy } from '../../lib/copy';
import { requestBackup, useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import type { QuestCard } from '../../lib/types';
import { textStart } from '../../lib/rtl';

function titleFor(card: QuestCard): string {
  return copy.questTitles[card.titleKey] ?? card.titleKey;
}

export default function QuestsScreen() {
  const { me, refresh: refreshDay } = useDay();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [offers, setOffers] = useState<QuestCard[]>([]);
  const [active, setActive] = useState<QuestCard[]>([]);
  const [completed, setCompleted] = useState<QuestCard[]>([]);

  const questsOn = me?.features?.quests === true;

  const load = useCallback(async () => {
    if (!questsOn) {
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const data = await fetchQuests();
      setOffers(data.offers);
      setActive(data.active);
      setCompleted(data.completed);
    } catch (err) {
      if (err instanceof LocalError && err.code === 'feature_disabled') {
        setOffers([]);
        setActive([]);
        setCompleted([]);
      } else {
        setError(err instanceof Error ? err.message : copy.questLoadFailed);
      }
    } finally {
      setLoading(false);
    }
  }, [questsOn]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onPick(templateKey: string) {
    setBusyKey(templateKey);
    setError(null);
    try {
      await pickQuest(templateKey);
      requestBackup();
      await load();
      await refreshDay();
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.questLoadFailed);
    } finally {
      setBusyKey(null);
    }
  }

  if (!questsOn) {
    return (
      <AppScreen>
        <View style={styles.failed}>
          <Banner tone="muted">{copy.questLoadFailed}</Banner>
          <PrimaryButton
            label={copy.backToToday}
            onPress={() => router.replace('/(app)/today')}
          />
        </View>
      </AppScreen>
    );
  }

  if (loading && offers.length + active.length + completed.length === 0) {
    return <LoadingBlock label={copy.loading} />;
  }

  return (
    <AppScreen>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: TAB_BAR_CLEARANCE + insets.bottom + space.xxl },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load().finally(() => setRefreshing(false));
            }}
            tintColor={colors.accent}
          />
        }
      >
        <ScreenHeader
          title={copy.quests}
          subtitle={copy.questsSubtitle}
          onBack={() => router.back()}
        />

        <View style={styles.pad}>
          {error ? <Banner tone="negative">{error}</Banner> : null}

          <Text role="heading" aria-level={2} style={styles.h2}>
            {copy.questOffers}
          </Text>
          {offers.length === 0 ? (
            <Text style={styles.meta}>{copy.questEmptyOffers}</Text>
          ) : (
            offers.map((card, i) => (
              <QuestRow
                key={`${card.templateKey}:${card.periodStart}`}
                card={card}
                index={i}
                recommended={i === 0}
                actionLabel={copy.questPick}
                busy={busyKey === card.templateKey}
                onAction={() => {
                  void onPick(card.templateKey);
                }}
              />
            ))
          )}

          <Text role="heading" aria-level={2} style={styles.h2}>
            {copy.questActive}
          </Text>
          {active.length === 0 ? (
            <Text style={styles.meta}>{copy.questEmptyActive}</Text>
          ) : (
            active.map((card) => (
              <QuestRow
                key={`${card.templateKey}:${card.periodStart}`}
                card={card}
                actionLabel={copy.questPicked}
              />
            ))
          )}

          {completed.length > 0 ? (
            <>
              <Text role="heading" aria-level={2} style={styles.h2}>
                {copy.questCompleted}
              </Text>
              {completed.map((card) => (
                <QuestRow
                  key={`${card.templateKey}:${card.periodStart}`}
                  card={card}
                  actionLabel={copy.questDone}
                  done
                />
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const QUEST_ICONS: Record<string, IconName> = {
  'd.fajr_jamaah': 'mosque',
  'd.five_on_time': 'clock',
  'd.one_on_time': 'clock',
  'd.morning_evening': 'sparkle',
  'd.after_prayer_all': 'sparkle',
  'd.quran_5': 'book',
  'd.witr': 'moon',
  'w.kahf': 'book',
  'w.fast_mon_thu': 'moon',
  'w.qada_5': 'check',
};

function QuestRow({
  card,
  actionLabel,
  onAction,
  busy,
  done,
  index = 0,
  recommended,
}: {
  card: QuestCard;
  actionLabel: string;
  onAction?: () => void;
  busy?: boolean;
  done?: boolean;
  index?: number;
  /** One highlighted offer; the rest step back to outline buttons. */
  recommended?: boolean;
}) {
  return (
    <Enter index={index}>
      <Card
        style={[styles.row, recommended && brandCardGradient]}
        accessibilityLabel={`${titleFor(card)}${copy.comma}${actionLabel}`}
      >
        <View style={[styles.qIcon, done && styles.qIconDone]}>
          <Icon
            name={done ? 'check' : (QUEST_ICONS[card.templateKey] ?? 'star')}
            size={20}
            color={done ? colors.onAccent : colors.accent}
            strokeWidth={2}
          />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title}>{titleFor(card)}</Text>
          <View style={styles.chips}>
            <Chip tone="mute">
              {card.cadence === 'weekly' ? copy.questWeekly : copy.questDaily}
            </Chip>
            <Chip tone={done ? 'positive' : 'warn'}>
              {done && card.xpAwarded > 0
                ? copy.questXp(card.xpAwarded)
                : copy.questXp(card.xp)}
            </Chip>
          </View>
        </View>
        {onAction ? (
          recommended ? (
            <PrimaryButton
              label={actionLabel}
              onPress={onAction}
              busy={Boolean(busy)}
              disabled={Boolean(busy)}
            />
          ) : (
            <SecondaryButton
              label={actionLabel}
              onPress={onAction}
              disabled={Boolean(busy)}
            />
          )
        ) : (
          <Chip tone={done ? 'positive' : 'mute'}>{actionLabel}</Chip>
        )}
      </Card>
    </Enter>
  );
}

const styles = StyleSheet.create({
  qIcon: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  qIconDone: { backgroundColor: colors.accent },
  scroll: { flex: 1 },
  content: { gap: space.md },
  pad: { paddingHorizontal: space.lg, gap: space.md },
  lead: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.body,
    color: colors.muted,
    ...textStart,
  },
  h2: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    color: colors.text,
    ...textStart,
    marginTop: space.sm,
  },
  meta: {
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    color: colors.muted,
    ...textStart,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.card,
    padding: space.md,
  },
  flex: { flex: 1, gap: space.xs },
  title: {
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    color: colors.text,
    ...textStart,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  failed: {
    flex: 1,
    justifyContent: 'center',
    padding: space.lg,
    gap: space.md,
  },
});
