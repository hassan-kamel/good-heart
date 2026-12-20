import {
  FARD_KEYS,
  MISC_ADHKAR_KEYS,
  fardScorePoints,
  plannedActScore,
  type DayItems,
  type FardKey,
  type FardStatus,
  type MiscAdhkarKey,
  type PlannedStatus,
} from '@good-heart/core';
import { copy, fardLabels, fardStatusLabels } from './copy';
import { formatPoints } from './format';

/**
 * View model over `DayItems` for Qalb Saleem screens. Point values mirror
 * `computeScore` in @good-heart/core; the server total stays the source of truth.
 */
export type PrayerExtra = {
  id: string;
  label: string;
  points: number;
  read: (items: DayItems) => boolean;
  write: (items: DayItems, on: boolean) => DayItems;
};

const sunnah = (
  key: keyof NonNullable<DayItems['sunnah']>,
  labelKey: 'extraSunnahBefore' | 'extraSunnahAfter' | 'extraDuha',
): PrayerExtra => ({
  id: `sunnah.${key}`,
  get label() {
    return copy[labelKey];
  },
  points: 3,
  read: (items) => items.sunnah?.[key] === true,
  write: (items, on) => ({ ...items, sunnah: { ...items.sunnah, [key]: on } }),
});

const postAdhkar = (key: FardKey): PrayerExtra => ({
  id: `post.${key}`,
  get label() {
    return copy.extraPostAdhkar;
  },
  points: 2,
  read: (items) => items.postPrayerAdhkar?.[key] === true,
  write: (items, on) => ({
    ...items,
    postPrayerAdhkar: { ...items.postPrayerAdhkar, [key]: on },
  }),
});

const dailyAdhkar = (
  slot: 'waking' | 'morning' | 'evening',
  labelKey: 'extraWaking' | 'extraMorning' | 'extraEvening',
): PrayerExtra => ({
  id: `adhkar.${slot}`,
  get label() {
    return copy[labelKey];
  },
  points: 2,
  read: (items) => items.adhkar?.[slot] === true,
  write: (items, on) => ({ ...items, adhkar: { ...items.adhkar, [slot]: on } }),
});

/** Extras grouped under the prayer they are usually done with. */
export const PRAYER_EXTRAS: Record<FardKey, PrayerExtra[]> = {
  fajr: [
    sunnah('fajr', 'extraSunnahBefore'),
    postAdhkar('fajr'),
    dailyAdhkar('waking', 'extraWaking'),
    dailyAdhkar('morning', 'extraMorning'),
    sunnah('duha', 'extraDuha'),
  ],
  dhuhr: [
    sunnah('dhuhr_before', 'extraSunnahBefore'),
    sunnah('dhuhr_after', 'extraSunnahAfter'),
    postAdhkar('dhuhr'),
  ],
  asr: [postAdhkar('asr'), dailyAdhkar('evening', 'extraEvening')],
  maghrib: [sunnah('maghrib', 'extraSunnahAfter'), postAdhkar('maghrib')],
  isha: [sunnah('isha', 'extraSunnahAfter'), postAdhkar('isha')],
};

/** Status options in the order the mockups show them (RTL: right to left). */
export function fardOptions(): readonly {
  value: FardStatus;
  label: string;
  tone?: 'negative';
}[] {
  return [
    { value: 'missed', label: fardStatusLabels.missed, tone: 'negative' },
    { value: 'alone', label: fardStatusLabels.alone },
    { value: 'jamaah', label: fardStatusLabels.jamaah },
  ];
}

/** @deprecated Prefer `fardOptions()` so labels track the active locale. */
export const FARD_OPTIONS = fardOptions();

export type PrayerView = {
  key: FardKey;
  name: string;
  status: FardStatus | null;
  fardPoints: number;
  extras: { extra: PrayerExtra; done: boolean }[];
  totalPoints: number;
  summary: string;
};

export function prayerView(
  items: DayItems,
  key: FardKey,
  jamaahExpected: boolean,
): PrayerView {
  const status = items.fard?.[key] ?? null;
  const fardPoints = fardScorePoints(status, jamaahExpected);
  const extras = PRAYER_EXTRAS[key].map((extra) => ({
    extra,
    done: extra.read(items),
  }));
  const extrasPoints = extras.reduce(
    (sum, { extra, done }) => sum + (done ? extra.points : 0),
    0,
  );
  const doneLabels = extras.filter((e) => e.done).map((e) => e.extra.label);
  const statusLabel = status
    ? fardStatusLabels[status]
    : copy.notLoggedYetShort;
  const summary =
    status === 'missed'
      ? fardStatusLabels.missed
      : [statusLabel, ...doneLabels].join(' · ');

  return {
    key,
    name: fardLabels[key],
    status,
    fardPoints,
    extras,
    totalPoints: fardPoints + extrasPoints,
    summary,
  };
}

export function loggedPrayerCount(items: DayItems): number {
  return FARD_KEYS.filter((key) => Boolean(items.fard?.[key])).length;
}

export function missedPrayers(items: DayItems): FardKey[] {
  return FARD_KEYS.filter((key) => items.fard?.[key] === 'missed');
}

export function jamaahCount(items: DayItems): number {
  return FARD_KEYS.filter((key) => items.fard?.[key] === 'jamaah').length;
}

export function setFard(
  items: DayItems,
  key: FardKey,
  status: FardStatus | null,
): DayItems {
  return { ...items, fard: { ...items.fard, [key]: status } };
}

/* Night acts and fasting use the planned / unplanned / planned-not-done scale. */

export const NIGHT_ACTS = [
  { key: 'qiyam', label: 'قيام الليل' },
  { key: 'witr', label: 'الوتر' },
  { key: 'wird', label: 'الورد' },
] as const;

export type NightKey = (typeof NIGHT_ACTS)[number]['key'];

export const PLANNED_OPTIONS = [
  {
    value: 'planned_not_done',
    label: 'لم أُنجزه',
    hint: formatPoints(plannedActScore('planned_not_done', false)),
    tone: 'negative',
  },
  {
    value: 'unplanned',
    label: 'دون تخطيط',
    hint: formatPoints(plannedActScore('unplanned', false)),
  },
  {
    value: 'planned',
    label: 'بتخطيط',
    hint: formatPoints(plannedActScore('planned', false)),
  },
] as const satisfies readonly {
  value: PlannedStatus;
  label: string;
  hint: string;
  tone?: 'negative';
}[];

export function plannedPoints(status: PlannedStatus | null | undefined) {
  return plannedActScore(status, false);
}

export function setNight(
  items: DayItems,
  key: NightKey,
  status: PlannedStatus | null,
): DayItems {
  return { ...items, night: { ...items.night, [key]: status } };
}

export function nightDoneCount(items: DayItems): number {
  return NIGHT_ACTS.filter(({ key }) => {
    const status = items.night?.[key];
    return status === 'planned' || status === 'unplanned';
  }).length;
}

/* Quran */

export const QURAN_PAGES_SCORED = 20;

export function quranPages(items: DayItems): number {
  return Math.max(0, items.quran?.pages ?? 0);
}

export function setQuranPages(items: DayItems, pages: number): DayItems {
  return { ...items, quran: { ...items.quran, pages: Math.max(0, pages) } };
}

export function setHifz(items: DayItems, on: boolean): DayItems {
  return { ...items, quran: { ...items.quran, hifzHalfPages: on ? 1 : 0 } };
}

export function setKahf(items: DayItems, on: boolean): DayItems {
  return { ...items, quran: { ...items.quran, kahf: on } };
}

/* Misc adhkar */

export const MISC_LABELS: Record<MiscAdhkarKey, string> = {
  istighfar: 'الاستغفار',
  salawat: 'الصلاة على النبي ﷺ',
  tasbih: 'التسبيح',
  tahlil: 'التهليل',
  takbir: 'التكبير',
  hawqala: 'الحوقلة',
  basmala: 'البسملة',
  ayat_kursi: 'آية الكرسي',
  other: 'أذكار أخرى',
};

export function miscCount(items: DayItems): number {
  return MISC_ADHKAR_KEYS.filter((key) => items.misc?.[key] === true).length;
}

export function setMisc(
  items: DayItems,
  key: MiscAdhkarKey,
  on: boolean,
): DayItems {
  return { ...items, misc: { ...items.misc, [key]: on } };
}

/** Count of individual acts recorded, for "N أعمال" summaries. */
export function actCount(items: DayItems): number {
  let count = loggedPrayerCount(items);
  for (const key of FARD_KEYS) {
    for (const extra of PRAYER_EXTRAS[key]) {
      if (extra.read(items)) count += 1;
    }
  }
  count += nightDoneCount(items);
  if (quranPages(items) > 0) count += 1;
  if ((items.quran?.hifzHalfPages ?? 0) > 0) count += 1;
  count += miscCount(items);
  if (items.fasting === 'planned' || items.fasting === 'unplanned') count += 1;
  if ((items.qadaBacklog ?? 0) > 0) count += 1;
  return count;
}

/** Same merge as the API's `mergeDayItems`: a patch overrides per act. */
export function mergeItems(base: DayItems, patch: DayItems): DayItems {
  return {
    ...base,
    ...patch,
    fard: { ...base.fard, ...patch.fard },
    sunnah: { ...base.sunnah, ...patch.sunnah },
    postPrayerAdhkar: { ...base.postPrayerAdhkar, ...patch.postPrayerAdhkar },
    adhkar: { ...base.adhkar, ...patch.adhkar },
    night: { ...base.night, ...patch.night },
    quran: { ...base.quran, ...patch.quran },
    misc: { ...base.misc, ...patch.misc },
  };
}

/** The first prayer not logged yet, in day order; the last one when all are. */
export function nextUnloggedPrayer(items: DayItems): FardKey {
  return FARD_KEYS.find((key) => !items.fard?.[key]) ?? 'isha';
}

/** Total of all prayer cards (fard plus the extras grouped under each). */
export function prayersPoints(items: DayItems, jamaahExpected: boolean) {
  return FARD_KEYS.reduce(
    (sum, key) => sum + prayerView(items, key, jamaahExpected).totalPoints,
    0,
  );
}

/** Every act the manual check offers, for "x من y عملًا" progress. */
export function possibleActCount(isFriday: boolean): number {
  const extras = FARD_KEYS.reduce(
    (sum, key) => sum + PRAYER_EXTRAS[key].length,
    0,
  );
  // 5 prayers + extras + 3 night acts + pages + hifz + fasting + misc + qada.
  return (
    5 +
    extras +
    NIGHT_ACTS.length +
    2 +
    1 +
    MISC_ADHKAR_KEYS.length +
    1 +
    (isFriday ? 1 : 0)
  );
}
