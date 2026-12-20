import { colors, radius, space, typeScale } from '@good-heart/design-system';
import { MUSHAF_PAGES, QURAN_TIER_PAGES } from '@good-heart/core';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeDetailSheet,
  BadgeNearRow,
  BadgeStarShelf,
  earnedBadges,
  nearestBadges,
} from '../../components/badges';
import {
  MilestoneProgress,
  StreakCard,
  type StreakOption,
} from '../../components/gamification';
import { Icon } from '../../components/icons';
import { TAB_BAR_CLEARANCE } from '../../components/tab-bar';
import {
  AppScreen,
  Avatar,
  Banner,
  Card,
  Chip,
  Field,
  GhostButton,
  IconButton,
  LoadingBlock,
  Meta,
  PillToggle,
  PrimaryButton,
  SecondaryButton,
  Title,
} from '../../components/ui';
import {
  claimKhatm,
  eraseAccount,
  fetchAccountExport,
  fetchBadges,
  fetchKhatmClaims,
  fetchQuranMilestones,
  markBadgesSeen,
} from '../../lib/api';
import { authClient } from '../../lib/auth-client';
import { copy } from '../../lib/copy';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import { monthYearAr, pagesAr } from '../../lib/format';
import { useLocale } from '../../lib/i18n/locale-context';
import { previewSound, useSoundMode } from '../../lib/sound';
import { SOUND_MODES } from '../../lib/sound-mode';
import { useRemote } from '../../lib/use-remote';
import { weekFrom } from '../../lib/streaks';
import type { BadgeListItem, KhatmClaimsData } from '../../lib/types';

const RUNGS: Record<(typeof QURAN_TIER_PAGES)[number], string> = {
  1: 'صفحة كل يوم',
  2: 'صفحتان كل يوم',
  5: '5 صفحات كل يوم',
  10: '10 صفحات كل يوم',
  20: 'جزء كل يوم',
};
const JUZ_PAGES = 20;
const KHATM_LADDER = [
  {
    key: 'juz1' as const,
    target: JUZ_PAGES,
    title: copy.juz1Title,
    description: copy.juz1Desc,
    icon: 'book' as const,
  },
  {
    key: 'khatm1' as const,
    target: MUSHAF_PAGES,
    title: copy.khatm1Title,
    description: copy.khatm1Desc,
    icon: 'star' as const,
  },
  {
    key: 'khatm2' as const,
    target: MUSHAF_PAGES * 2,
    title: copy.khatm2Title,
    description: copy.khatm2Desc,
    icon: 'book' as const,
  },
];

/** Profile (handoff board 10). */
export default function ProfileScreen() {
  const { day, me, streaks, journey, loading, error, refresh } = useDay();
  // Tab screens stay mounted, so focus drives the badge list: reload when
  // the user comes back (a save may have earned one), and clear the «جديد»
  // tags on the server when they leave.
  const badges = useRemote(fetchBadges, []);
  const [openBadge, setOpenBadge] = useState<BadgeListItem | null>(null);
  const newBadgeKeys = useRef<string[]>([]);
  const reloadBadges = useRef(badges.reload);
  reloadBadges.current = badges.reload;
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedOnce.current) void reloadBadges.current();
      focusedOnce.current = true;
      return () => {
        const keys = newBadgeKeys.current;
        newBadgeKeys.current = [];
        void markBadgesSeen(keys).catch(() => undefined);
      };
    }, []),
  );
  const { locale, setLocale } = useLocale();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [localeNote, setLocaleNote] = useState<string | null>(null);
  const milestones = useRemote(fetchQuranMilestones, []);
  const goalsOn = me?.features?.circleGoals === true;
  const khatm = useRemote(goalsOn ? fetchKhatmClaims : async () => null, [
    goalsOn,
  ]);

  if (loading && !me) return <LoadingBlock label={copy.loading} />;

  const tierPages = me?.quranTier ?? 1;
  const tierIndex = Math.max(
    0,
    QURAN_TIER_PAGES.indexOf(tierPages as (typeof QURAN_TIER_PAGES)[number]),
  );
  const pagesToday = day?.items.quran?.pages ?? 0;
  const lifetimePages =
    milestones.data?.lifetimePages ?? journey?.lifetimeQuranPages ?? 0;
  const name = me?.displayName ?? '';

  const options: StreakOption[] = [
    {
      key: 'perfect',
      label: copy.perfectDay,
      current: streaks?.perfectDay.current ?? 0,
      unit: copy.streakUnits.perfect,
      longest: streaks?.perfectDay.longest ?? 0,
      total: streaks?.perfectDay.total ?? 0,
      totalLabel: copy.streakTotals.perfect,
      days: weekFrom(streaks?.perfectDay),
    },
    {
      key: 'five',
      label: copy.fivePrayers,
      current: streaks?.fivePrayers.current ?? 0,
      unit: copy.streakUnits.five,
      longest: streaks?.fivePrayers.longest ?? 0,
      total: streaks?.fivePrayers.total ?? 0,
      totalLabel: copy.streakTotals.five,
      days: weekFrom(streaks?.fivePrayers),
    },
    {
      key: 'quran',
      label: copy.quran,
      current: streaks?.quranTier.current ?? 0,
      unit: copy.streakUnits.quran(tierIndex + 1),
      longest: streaks?.quranTier.longest ?? 0,
      total: streaks?.quranTier.total ?? 0,
      totalLabel: copy.streakTotals.quran,
      days: weekFrom(streaks?.quranTier),
    },
  ];

  const reached = (key: string) =>
    milestones.data?.milestones.find((m) => m.key === key)?.achievedOn ?? null;
  let openRungAssigned = false;
  const khatmRungs = KHATM_LADDER.map((rung) => {
    const on = reached(rung.key);
    const done = Boolean(on) || lifetimePages >= rung.target;
    const current = Math.min(lifetimePages, rung.target);
    let state: 'done' | 'cur' | 'locked' = 'locked';
    if (done) {
      state = 'done';
    } else if (!openRungAssigned) {
      state = 'cur';
      openRungAssigned = true;
    }
    return {
      ...rung,
      achievedOn: on,
      state,
      current,
    };
  });
  const badgeList = badges.data?.badges ?? [];
  const earned = earnedBadges(badgeList);
  const nearest = nearestBadges(badgeList, 3);
  newBadgeKeys.current = earned.filter((b) => b.isNew).map((b) => b.key);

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
              void Promise.all([
                refresh(),
                milestones.reload(),
                badges.reload(),
                goalsOn ? khatm.reload() : Promise.resolve(),
              ]).finally(() => setRefreshing(false));
            }}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.who}>
            <Avatar initial={name.trim().charAt(0)} size={48} tone="gradient" />
            <View style={styles.flex}>
              <Title>{copy.profile}</Title>
              <Meta>
                {[
                  name,
                  me?.memberSince
                    ? copy.memberSince(monthYearAr(me.memberSince))
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Meta>
            </View>
          </View>
          <IconButton
            icon="trophy"
            label={copy.leaderboard}
            onPress={() => router.push('/(app)/leaderboard')}
          />
        </View>

        <View style={styles.pad}>
          {error ? <Banner tone="negative">{error}</Banner> : null}

          <StreakCard streaks={options} />

          {goalsOn && khatm.data ? (
            <KhatmClaimCard
              data={khatm.data}
              onClaimed={() => void khatm.reload()}
            />
          ) : null}

          <Card>
            <View style={styles.between}>
              <Text role="heading" aria-level={2} style={styles.h2}>
                {copy.quranLadder}
              </Text>
              <Chip>
                {copy.level} {tierIndex + 1}
              </Chip>
            </View>
            <View style={styles.ladder}>
              <View style={styles.ladderLine} aria-hidden />
              {QURAN_TIER_PAGES.map((pages, index) => {
                const state =
                  index < tierIndex
                    ? 'done'
                    : index === tierIndex
                      ? 'cur'
                      : index === tierIndex + 1
                        ? 'next'
                        : 'locked';
                const status =
                  state === 'done'
                    ? copy.done
                    : state === 'cur'
                      ? pagesToday >= pages
                        ? `أتممت ${pagesAr(pagesToday)} اليوم`
                        : `اليوم: ${pagesToday} من ${pages}`
                      : state === 'next'
                        ? copy.nextLevel
                        : copy.locked;
                return (
                  <View key={pages} style={styles.rung}>
                    <View
                      style={[
                        styles.lv,
                        state === 'done' && styles.lvDone,
                        state === 'cur' && styles.lvCur,
                      ]}
                    >
                      <Text
                        style={[
                          styles.lvText,
                          state === 'done' && styles.lvTextDone,
                          state === 'cur' && styles.lvTextCur,
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.rungLabel,
                        state === 'cur' && styles.rungCur,
                      ]}
                    >
                      {RUNGS[pages]}
                    </Text>
                    <Text
                      style={[
                        styles.rungStatus,
                        state === 'cur' && styles.accent,
                      ]}
                    >
                      {status}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>

          <Card>
            <View style={styles.between}>
              <Text role="heading" aria-level={2} style={styles.h2}>
                {copy.quranKhatmLadder}
              </Text>
              <Chip tone="mute">{pagesAr(lifetimePages)}</Chip>
            </View>
            <Meta>{copy.quranKhatmLadderSub}</Meta>
            <View style={styles.khatmTrack}>
              <View
                style={[
                  styles.khatmFill,
                  {
                    width: `${Math.min(
                      100,
                      Math.round((lifetimePages / (MUSHAF_PAGES * 2)) * 100),
                    )}%`,
                  },
                ]}
              />
            </View>
            <View style={styles.ladder}>
              <View style={styles.ladderLine} aria-hidden />
              {khatmRungs.map((rung, index) => {
                const status =
                  rung.state === 'done'
                    ? rung.achievedOn
                      ? monthYearAr(rung.achievedOn)
                      : copy.done
                    : rung.state === 'cur'
                      ? copy.pagesRemaining(
                          pagesAr(Math.max(0, rung.target - lifetimePages)),
                        )
                      : copy.locked;
                return (
                  <View key={rung.key} style={styles.khatmRung}>
                    <View style={styles.rung}>
                      <View
                        style={[
                          styles.lv,
                          rung.state === 'done' && styles.lvDone,
                          rung.state === 'cur' && styles.lvCur,
                        ]}
                      >
                        {rung.state === 'done' ? (
                          <Icon
                            name="check"
                            size={14}
                            color={colors.onAccent}
                            strokeWidth={3}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.lvText,
                              rung.state === 'cur' && styles.lvTextCur,
                            ]}
                          >
                            {index + 1}
                          </Text>
                        )}
                      </View>
                      <View style={styles.flex}>
                        <Text
                          style={[
                            styles.rungLabel,
                            rung.state === 'cur' && styles.rungCur,
                          ]}
                        >
                          {rung.title}
                        </Text>
                        <Text
                          style={[
                            styles.rungStatus,
                            rung.state === 'cur' && styles.accent,
                          ]}
                        >
                          {status}
                        </Text>
                      </View>
                    </View>
                    {rung.state === 'cur' ? (
                      <View style={styles.khatmBar}>
                        <MilestoneProgress
                          current={rung.current}
                          target={rung.target}
                          label={copy.progress}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </Card>

          <Card>
            <View style={styles.between}>
              <Text style={styles.cardTitle}>{copy.achievements}</Text>
              {badges.data ? (
                <Chip tone="mute">
                  {copy.earnedCount(badges.data.earnedCount, badges.data.total)}
                </Chip>
              ) : null}
            </View>
            {badges.data ? (
              <>
                <View style={styles.msHead}>
                  <Text style={styles.msCount}>{badges.data.earnedCount}</Text>
                  <Meta>
                    {copy.badgesOpen(
                      badges.data.earnedCount,
                      badges.data.total,
                    )}
                  </Meta>
                </View>
                {earned.length > 0 ? (
                  <View style={styles.hlBadges}>
                    <BadgeStarShelf badges={earned} onPress={setOpenBadge} />
                  </View>
                ) : null}
                {nearest.length > 0 ? (
                  <>
                    <Text role="heading" aria-level={3} style={styles.h3}>
                      {copy.badgesNearest}
                    </Text>
                    {nearest.map((b) => (
                      <BadgeNearRow
                        key={b.key}
                        badge={b}
                        onPress={setOpenBadge}
                      />
                    ))}
                  </>
                ) : null}
              </>
            ) : badges.error ? (
              <Banner tone="negative">{badges.error}</Banner>
            ) : (
              <Meta>{copy.loading}</Meta>
            )}
            <SecondaryButton
              label={copy.badgesSeeAll}
              onPress={() => router.push('/(app)/badges')}
            />
          </Card>

          <View style={styles.kpis}>
            <Card style={styles.kpi}>
              <Text style={styles.kpiNum}>
                {streaks?.lifetimeActiveDays ?? 0}
              </Text>
              <Meta>{copy.loggedDays}</Meta>
            </Card>
            <Card style={styles.kpi}>
              <Text style={styles.kpiNum}>{lifetimePages}</Text>
              <Meta>{copy.quranPagesKpi}</Meta>
            </Card>
          </View>

          {journey ? (
            <Card
              style={styles.rowCard}
              onPress={() => router.push('/(app)/journey')}
              accessibilityLabel={`${copy.journey}، ${copy.level} ${journey.level}`}
            >
              <Icon name="sparkle" size={20} color={colors.accent} />
              <View style={styles.flex}>
                <Text style={styles.bold}>{copy.journey}</Text>
                <Meta>
                  {copy.level} {journey.level} · {journey.stageNameAr}
                </Meta>
              </View>
              <Icon name="chevronStart" size={16} color={colors.muted} />
            </Card>
          ) : null}

          <Card style={styles.langCard}>
            <Text style={styles.cardTitle}>{copy.language}</Text>
            <Meta>{copy.languageHint}</Meta>
            <View style={styles.langRow}>
              <GhostButton
                label={copy.languageAr}
                onPress={() => {
                  const { needsRestart } = setLocale('ar');
                  setLocaleNote(needsRestart ? copy.languageRestart : null);
                }}
                {...(locale === 'ar' ? { icon: 'check' as const } : {})}
              />
              <GhostButton
                label={copy.languageEn}
                onPress={() => {
                  const { needsRestart } = setLocale('en');
                  setLocaleNote(needsRestart ? copy.languageRestart : null);
                }}
                {...(locale === 'en' ? { icon: 'check' as const } : {})}
              />
            </View>
            {localeNote ? <Meta tone="accent">{localeNote}</Meta> : null}
          </Card>

          <SoundCard />

          <AccountDataCard />

          <Meta>{copy.streakRule}</Meta>
          <GhostButton
            icon="signOut"
            label={copy.signOut}
            onPress={() => {
              void authClient.signOut().then(() => {
                router.replace('/(auth)/sign-in');
              });
            }}
          />
        </View>
      </ScrollView>
      <BadgeDetailSheet badge={openBadge} onClose={() => setOpenBadge(null)} />
    </AppScreen>
  );
}

async function deliverExportJson(payload: unknown): Promise<void> {
  const json = JSON.stringify(payload, null, 2);
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `sidq-export-${stamp}.json`;
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ message: json, title: filename });
}

function AccountDataCard() {
  const [exportBusy, setExportBusy] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [eraseBusy, setEraseBusy] = useState(false);
  const [eraseError, setEraseError] = useState<string | null>(null);

  async function onExport() {
    setExportBusy(true);
    setExportNote(null);
    try {
      const payload = await fetchAccountExport();
      await deliverExportJson(payload);
      setExportNote(copy.exportDataDone);
    } catch {
      setExportNote(copy.exportDataFailed);
    } finally {
      setExportBusy(false);
    }
  }

  async function onErase() {
    setEraseBusy(true);
    setEraseError(null);
    try {
      await eraseAccount(confirm.trim());
      await authClient.signOut();
      router.replace('/(auth)/sign-in');
    } catch {
      setEraseError(copy.eraseAccountFailed);
    } finally {
      setEraseBusy(false);
    }
  }

  const confirmOk = confirm.trim() === copy.eraseAccountConfirmToken;

  return (
    <Card>
      <View style={styles.between}>
        <Text role="heading" aria-level={2} style={styles.h2}>
          {copy.accountData}
        </Text>
        <Icon name="shield" size={18} color={colors.accent} />
      </View>
      <Meta>{copy.accountDataHint}</Meta>
      <GhostButton
        icon="checklist"
        label={exportBusy ? copy.exportDataBusy : copy.exportData}
        onPress={() => void onExport()}
      />
      {exportNote ? (
        <Meta tone={exportNote === copy.exportDataDone ? 'accent' : 'negative'}>
          {exportNote}
        </Meta>
      ) : null}

      {!eraseOpen ? (
        <GhostButton
          icon="lock"
          label={copy.eraseAccount}
          onPress={() => setEraseOpen(true)}
        />
      ) : (
        <View style={styles.eraseBox}>
          <Meta tone="negative">{copy.eraseAccountHint}</Meta>
          <Field
            label={copy.eraseAccountConfirmLabel}
            value={confirm}
            onChangeText={setConfirm}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!eraseBusy}
          />
          {eraseError ? <Banner tone="negative">{eraseError}</Banner> : null}
          <PrimaryButton
            label={eraseBusy ? copy.eraseAccountBusy : copy.eraseAccountCta}
            busy={eraseBusy}
            disabled={!confirmOk}
            onPress={() => void onErase()}
          />
          <SecondaryButton
            label={copy.eraseAccountCancel}
            disabled={eraseBusy}
            onPress={() => {
              setEraseOpen(false);
              setConfirm('');
              setEraseError(null);
            }}
          />
        </View>
      )}
    </Card>
  );
}

function KhatmClaimCard({
  data,
  onClaimed,
}: {
  data: KhatmClaimsData;
  onClaimed: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = data.claimable[0] ?? null;

  async function claim(index: number) {
    setBusy(true);
    setError(null);
    try {
      await claimKhatm(index);
      onClaimed();
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.khatmClaimFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={styles.between}>
        <Text role="heading" aria-level={2} style={styles.h2}>
          {copy.khatmClaims}
        </Text>
        <Chip tone="mute">{copy.khatmXp(data.xpPerKhatm)}</Chip>
      </View>
      <Meta>{copy.khatmClaimsSub}</Meta>
      {data.claimed.length > 0 ? (
        <Meta>
          {data.claimed.map((c) => copy.khatmClaimed(c.khatmIndex)).join(' · ')}
        </Meta>
      ) : null}
      {error ? <Banner tone="negative">{error}</Banner> : null}
      {next != null ? (
        <PrimaryButton
          label={copy.khatmClaimCta(next)}
          busy={busy}
          onPress={() => void claim(next)}
        />
      ) : (
        <Meta>
          {pagesAr(data.lifetimePages)} · {data.earned} ختمة
        </Meta>
      )}
    </Card>
  );
}

/** Celebration sound mode: dhikr, nature or off, with a short preview. */
function SoundCard() {
  const [mode, setMode] = useSoundMode();
  return (
    <Card style={styles.langCard}>
      <Text style={styles.cardTitle}>{copy.soundTitle}</Text>
      <Meta>{copy.soundHint}</Meta>
      <PillToggle
        label={copy.soundTitle}
        value={mode}
        options={SOUND_MODES.map((m) => ({
          value: m,
          label: copy.soundModes[m],
        }))}
        onChange={(next) => {
          setMode(next);
          previewSound(next);
        }}
      />
      <Meta>{copy.soundModeHints[mode]}</Meta>
      <GhostButton
        label={copy.soundCredits}
        onPress={() => router.push('/(app)/credits')}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: space.xs },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    justifyContent: 'space-between',
    paddingBottom: space.sm,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  who: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 10 },
  pad: { gap: space.md, paddingHorizontal: 20 },
  flex: { flex: 1, minWidth: 0 },
  between: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  h2: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    textAlign: 'right',
  },
  h3: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.body,
    marginBottom: 4,
    textAlign: 'right',
  },
  cardTitle: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: 13,
    textAlign: 'right',
  },
  langCard: { gap: space.sm },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  eraseBox: { gap: space.sm, marginTop: space.sm },
  bold: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  accent: { color: colors.accent },
  ladder: { position: 'relative' },
  ladderLine: {
    backgroundColor: colors.border,
    bottom: 18,
    position: 'absolute',
    // Physical side: react-native-web maps `start` to left even under dir=rtl.
    right: 14,
    top: 18,
    width: 2,
  },
  khatmTrack: {
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    height: 8,
    marginBottom: space.sm,
    marginTop: space.sm,
    overflow: 'hidden',
  },
  khatmFill: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    height: '100%',
  },
  khatmRung: { gap: 4, paddingBottom: 4 },
  khatmBar: { paddingRight: 44 },
  rung: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    paddingVertical: 9,
  },
  lv: {
    alignItems: 'center',
    backgroundColor: colors.borderSoft,
    borderRadius: radius.pill,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  lvDone: { backgroundColor: colors.accent },
  lvCur: {
    backgroundColor: colors.surface,
    boxShadow: `0 0 0 2px ${colors.accent}, 0 0 0 6px ${colors.focus}`,
  },
  lvText: {
    color: colors.muted,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
  },
  lvTextDone: { color: colors.onAccent },
  lvTextCur: { color: colors.accent },
  rungLabel: {
    color: colors.text,
    flex: 1,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  rungCur: { fontFamily: appFonts.uiBold },
  rungStatus: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.micro,
  },
  msHead: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: space.sm,
    marginBottom: 14,
    marginTop: 10,
  },
  msCount: {
    color: colors.text,
    fontFamily: appFonts.display,
    fontSize: typeScale.display,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.display,
  },
  hlBadges: { flexDirection: 'row', gap: 10, marginBottom: space.lg },
  kpis: { flexDirection: 'row', gap: 10 },
  kpi: { flex: 1 },
  kpiNum: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.stat,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  rowCard: { alignItems: 'center', flexDirection: 'row', gap: space.md },
});
