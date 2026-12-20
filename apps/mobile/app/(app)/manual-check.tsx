import {
  colors,
  elevation,
  radius,
  space,
  typeScale,
} from '@good-heart/design-system';
import {
  DAILY_CEILING,
  FARD_KEYS,
  MISC_ADHKAR_KEYS,
  computeScore,
  type DayItems,
  type QuranTierPages,
} from '@good-heart/core';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/icons';
import {
  AppScreen,
  Banner,
  Card,
  CheckBox,
  CheckChip,
  LoadingBlock,
  Meta,
  PointsChip,
  PrimaryButton,
  ProgressBar,
  ScreenHeader,
  SectionHead,
  Segmented,
  Stepper,
} from '../../components/ui';
import { copy } from '../../lib/copy';
import {
  fardOptions,
  MISC_LABELS,
  NIGHT_ACTS,
  PLANNED_OPTIONS,
  QURAN_PAGES_SCORED,
  actCount,
  loggedPrayerCount,
  miscCount,
  nightDoneCount,
  plannedPoints,
  possibleActCount,
  prayerView,
  quranPages,
  setFard,
  setHifz,
  setKahf,
  setMisc,
  setNight,
  setQuranPages,
} from '../../lib/day-model';
import { useDay } from '../../lib/day-store';
import { appFonts } from '../../lib/fonts';
import { formatPoints, longDateAr } from '../../lib/format';

const QADA_MAX = 5;

export default function ManualCheckScreen() {
  const { day, me, loading, save, pendingCount, rejectedCount } = useDay();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<DayItems>(day?.items ?? {});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Follow the server copy until the user starts editing.
  useEffect(() => {
    if (day && !dirty) setDraft(day.items);
  }, [day, dirty]);

  const jamaahExpected = me?.jamaahExpected ?? true;
  const preview = useMemo(
    () =>
      computeScore(draft, {
        jamaahExpected,
        quranTierPages: (me?.quranTier ?? 1) as QuranTierPages,
      }),
    [draft, jamaahExpected, me?.quranTier],
  );

  if (loading && !day) return <LoadingBlock label={copy.loading} />;
  if (!day) {
    return (
      <AppScreen>
        <View style={styles.failed}>
          <Banner tone="negative">{copy.loadFailed}</Banner>
        </View>
      </AppScreen>
    );
  }

  const locked = Boolean(day.lockedAt);
  const pages = quranPages(draft);
  const isFriday = new Date(`${day.date}T00:00:00Z`).getUTCDay() === 5;

  function edit(next: DayItems) {
    setDraft(next);
    setDirty(true);
    setError(null);
  }

  async function onSave() {
    setSaving(true);
    setError(null);
    try {
      await save(draft);
      setDirty(false);
      router.push('/(app)/scorecard');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  const viewScorecard = () => router.push('/(app)/scorecard');
  const footer = (
    <View
      style={[styles.summary, { paddingBottom: Math.max(insets.bottom, 22) }]}
    >
      <View>
        <Text
          style={[styles.tot, preview.total < 0 && styles.neg]}
          accessibilityLiveRegion="polite"
        >
          {preview.total}
        </Text>
        <Meta>{dirty ? copy.unsaved : copy.ofPoints(DAILY_CEILING)}</Meta>
      </View>
      <View style={styles.summaryCta}>
        {locked || !dirty ? (
          <PrimaryButton label={copy.scorecard} onPress={viewScorecard} />
        ) : (
          <PrimaryButton
            label={copy.saveDay}
            busy={saving}
            onPress={() => {
              void onSave();
            }}
          />
        )}
      </View>
    </View>
  );

  return (
    <AppScreen footer={footer}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={copy.manualCheck}
          subtitle={longDateAr(day.date)}
          onBack={() =>
            router.canGoBack() ? router.back() : router.navigate('/(app)/today')
          }
          backLabel={copy.back}
        />

        <View style={styles.pad}>
          {locked ? <Banner icon="lock">{copy.dayLocked}</Banner> : null}
          {rejectedCount > 0 ? (
            <Banner tone="negative" icon="lock">
              {copy.dayLockedRejected}
            </Banner>
          ) : null}
          {pendingCount > 0 && rejectedCount === 0 ? (
            <Banner tone="accent" icon="clock">
              {copy.offlinePending(pendingCount)}
            </Banner>
          ) : null}
          {error ? <Banner tone="negative">{error}</Banner> : null}

          <Card style={styles.progress}>
            <View style={styles.between}>
              <Meta>{copy.dayCompletion}</Meta>
              <Text style={styles.percent}>{preview.percent}%</Text>
            </View>
            <ProgressBar
              percent={preview.percent}
              height={8}
              tone="gradient"
              label={copy.dayCompletion}
            />
            <Text style={styles.progressText}>
              {copy.actsLogged(
                actCount(draft),
                possibleActCount(isFriday),
                preview.total,
                DAILY_CEILING,
              )}
            </Text>
          </Card>

          {/* الصلوات الخمس */}
          <View style={styles.section}>
            <SectionHead
              title={copy.fivePrayers}
              pill={`${loggedPrayerCount(draft)} من 5 صلوات`}
            />
            <View style={styles.stack}>
              {FARD_KEYS.map((key) => {
                const view = prayerView(draft, key, jamaahExpected);
                return (
                  <Card key={key} style={styles.prayerCard}>
                    <View style={styles.between}>
                      <View style={styles.prayerName}>
                        <View
                          style={[
                            styles.dot,
                            !view.status
                              ? styles.dotPending
                              : view.status === 'missed'
                                ? styles.dotMissed
                                : styles.dotDone,
                          ]}
                        />
                        <Text style={styles.prayerTitle}>{view.name}</Text>
                      </View>
                      {view.status ? (
                        <PointsChip points={view.totalPoints} size="sm" />
                      ) : null}
                    </View>
                    <Segmented
                      label={`حالة صلاة ${view.name}`}
                      options={fardOptions()}
                      value={view.status}
                      onChange={(status) => edit(setFard(draft, key, status))}
                      disabled={locked}
                    />
                    <View style={styles.chips}>
                      {view.extras.map(({ extra, done }) => (
                        <CheckChip
                          key={extra.id}
                          label={extra.label}
                          points={extra.points}
                          checked={done}
                          // Extras count only when the prayer was not missed.
                          disabled={locked || view.status === 'missed'}
                          onToggle={() => edit(extra.write(draft, !done))}
                        />
                      ))}
                    </View>
                  </Card>
                );
              })}

              <Card style={styles.rowCard}>
                <View style={styles.rowText}>
                  <Text style={styles.cardTitle}>{copy.qadaSection}</Text>
                  <Meta>{copy.qadaHint} · كل صلاة +3</Meta>
                </View>
                <Stepper
                  value={draft.qadaBacklog ?? 0}
                  max={QADA_MAX}
                  disabled={locked}
                  onChange={(n) => edit({ ...draft, qadaBacklog: n })}
                  increaseLabel={copy.addQada}
                  decreaseLabel={copy.removeQada}
                />
              </Card>
            </View>
          </View>

          {/* قيام الليل والوتر */}
          <View style={styles.section}>
            <SectionHead
              title={copy.nightSection}
              pill={`${nightDoneCount(draft)} من 3`}
            />
            <Card style={styles.stackCard}>
              {NIGHT_ACTS.map(({ key, label }, index) => {
                const status = draft.night?.[key] ?? null;
                return (
                  <View
                    key={key}
                    style={[styles.nightRow, index > 0 && styles.divider]}
                  >
                    <View style={styles.between}>
                      <Text style={styles.cardTitle}>{label}</Text>
                      {status ? (
                        <PointsChip points={plannedPoints(status)} size="sm" />
                      ) : null}
                    </View>
                    <Segmented
                      label={label}
                      options={PLANNED_OPTIONS}
                      value={status}
                      onChange={(next) => edit(setNight(draft, key, next))}
                      disabled={locked}
                    />
                  </View>
                );
              })}
              <Meta center>{copy.nightNote}</Meta>
            </Card>
          </View>

          {/* القرآن والصيام */}
          <View style={styles.section}>
            <SectionHead title={copy.quranSection} />
            <Card style={styles.stackCard}>
              <View style={styles.between}>
                <View style={styles.rowText}>
                  <Text style={styles.cardTitle}>{copy.quranToday}</Text>
                  <Meta>{copy.quranRule}</Meta>
                </View>
                <Stepper
                  value={pages}
                  disabled={locked}
                  onChange={(n) => edit(setQuranPages(draft, n))}
                  increaseLabel={copy.addPage}
                  decreaseLabel={copy.removePage}
                />
              </View>
              <View style={styles.pagesBar}>
                <Meta tone="strong">{copy.quranRule}</Meta>
                <Text style={styles.pagesPoints}>
                  {formatPoints(Math.min(pages, QURAN_PAGES_SCORED))}
                </Text>
              </View>
              <View style={styles.chips}>
                <CheckChip
                  label={copy.hifz}
                  points={5}
                  checked={(draft.quran?.hifzHalfPages ?? 0) > 0}
                  disabled={locked}
                  onToggle={() =>
                    edit(
                      setHifz(draft, !((draft.quran?.hifzHalfPages ?? 0) > 0)),
                    )
                  }
                />
                {isFriday ? (
                  <CheckChip
                    label={copy.kahf}
                    checked={draft.quran?.kahf === true}
                    disabled={locked}
                    onToggle={() =>
                      edit(setKahf(draft, draft.quran?.kahf !== true))
                    }
                  />
                ) : null}
              </View>
              <View style={[styles.nightRow, styles.divider]}>
                <View style={styles.between}>
                  <View style={styles.rowText}>
                    <Text style={styles.cardTitle}>{copy.fasting}</Text>
                    <Meta>{copy.fastingHint}</Meta>
                  </View>
                  {draft.fasting ? (
                    <PointsChip
                      points={plannedPoints(draft.fasting)}
                      size="sm"
                    />
                  ) : null}
                </View>
                <Segmented
                  label={copy.fasting}
                  options={PLANNED_OPTIONS}
                  value={draft.fasting ?? null}
                  onChange={(next) => edit({ ...draft, fasting: next })}
                  disabled={locked}
                />
              </View>
            </Card>
          </View>

          {/* أذكار متنوعة */}
          <View style={styles.section}>
            <SectionHead
              title={copy.miscSection}
              pill={`${miscCount(draft)} من 9 · كل ذكر +1`}
            />
            <View style={styles.miscGrid}>
              {MISC_ADHKAR_KEYS.map((key) => {
                const on = draft.misc?.[key] === true;
                return (
                  <Pressable
                    key={key}
                    role="checkbox"
                    aria-checked={on}
                    accessibilityState={{ checked: on, disabled: locked }}
                    disabled={locked}
                    onPress={() => edit(setMisc(draft, key, !on))}
                    style={({ pressed }) => [
                      styles.miscItem,
                      on && styles.miscItemOn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <CheckBox checked={on} />
                    <Text style={styles.miscLabel}>{MISC_LABELS[key]}</Text>
                    <Text style={styles.miscPoints}>+1</Text>
                  </Pressable>
                );
              })}
            </View>
            <Meta center>{copy.perItem}</Meta>
          </View>

          <View style={styles.note}>
            <Icon name="info" size={18} color={colors.accent} />
            <Text style={styles.noteText}>{copy.manualNote}</Text>
          </View>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingBottom: space.xl, paddingTop: space.xs },
  pad: { gap: space.md, paddingHorizontal: 18 },
  failed: { padding: space.xl },
  section: { gap: space.xs, marginTop: space.md },
  stack: { gap: 10 },
  between: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  progress: { gap: 10 },
  percent: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.stat,
    fontVariant: ['tabular-nums'],
  },
  progressText: {
    color: colors.textSecondary,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    fontVariant: ['tabular-nums'],
  },
  prayerCard: { gap: space.md, padding: 14 },
  prayerName: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  prayerTitle: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
  },
  dot: { borderRadius: radius.pill, height: 9, width: 9 },
  dotDone: { backgroundColor: colors.accentBright },
  dotMissed: { backgroundColor: colors.negative },
  dotPending: { backgroundColor: colors.border },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  rowCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    padding: 14,
  },
  rowText: { flex: 1, gap: 2, minWidth: 140 },
  stackCard: { gap: space.md, padding: 14 },
  nightRow: { gap: space.sm },
  divider: {
    borderColor: colors.borderSoft,
    borderTopWidth: 1,
    paddingTop: space.md,
  },
  pagesBar: {
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.control,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingVertical: 10,
  },
  pagesPoints: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr',
  },
  miscGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  miscItem: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.control,
    borderWidth: 1,
    flexBasis: '30%',
    flexGrow: 1,
    gap: 6,
    minHeight: 92,
    padding: 10,
  },
  miscItemOn: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  miscLabel: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
    textAlign: 'center',
  },
  miscPoints: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.micro,
  },
  pressed: { opacity: 0.85 },
  note: {
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginTop: space.lg,
    padding: 14,
  },
  noteText: {
    color: colors.textSecondary,
    flex: 1,
    fontFamily: appFonts.ui,
    fontSize: 13,
    lineHeight: 13 * 1.7,
    textAlign: 'right',
  },
  neg: { color: colors.negative },
  summary: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderTopWidth: 1,
    boxShadow: elevation.bottomBar,
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  summaryCta: { flex: 1 },
  tot: {
    color: colors.accent,
    fontFamily: appFonts.display,
    fontSize: typeScale.display,
    fontVariant: ['tabular-nums'],
    lineHeight: typeScale.display * 1.05,
    textAlign: 'right',
  },
});
