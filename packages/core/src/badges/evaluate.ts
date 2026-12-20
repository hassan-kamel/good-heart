import {
  addDays,
  daysBetween,
  hijriNightOf,
  hijriParts,
  weekdayOf,
  HIJRI_MONTH,
  type HijriParts,
} from '../calendar/hijri.js';
import { FARD_KEYS, type DayItems } from '../scoring/config.js';
import { isPresent } from '../scoring/day-tier.js';
import {
  BADGES,
  type BadgeDayTest,
  type BadgeDef,
  type BadgeStatKey,
} from './catalog.js';

/** One logged day, as the owner sees it. */
export type BadgeDay = {
  /** Local YYYY-MM-DD day key. */
  date: string;
  items: DayItems;
  /** Haid/nifas: salah streaks pass over this day. Owner path only. */
  exemptionActive?: boolean;
  /** Travel or illness: non-salah streaks pass over this day. */
  excused?: boolean;
  /** The day was first saved before sunrise (secret «المبكّر»). */
  savedBeforeSunrise?: boolean;
};

export type BadgeStreakStat = { longest: number; current: number };

/** Totals the API already computes. */
export type BadgeStats = {
  perfectDay: BadgeStreakStat;
  fivePrayers: BadgeStreakStat;
  level: number;
  activeDays: number;
  freezesUsed: number;
};

export type BadgeInput = {
  days: readonly BadgeDay[];
  stats: BadgeStats;
  /** Today's key. Today never breaks a streak while it is still open. */
  today: string;
};

export type BadgeProgress = {
  key: string;
  earned: boolean;
  /** Day key the target was first reached, when the history shows it. */
  earnedOn: string | null;
  /** Toward `target`; equals `target` once earned. */
  progress: number;
  target: number;
};

const done = (s: string | null | undefined) =>
  s === 'planned' || s === 'unplanned';
const onTime = (s: string | null | undefined) =>
  s === 'jamaah' || s === 'alone';
const RAWATIB = [
  'fajr',
  'dhuhr_before',
  'dhuhr_after',
  'maghrib',
  'isha',
] as const;
const ODD_NIGHTS = new Set([21, 23, 25, 27, 29]);

export function passesDayTest(test: BadgeDayTest, day: BadgeDay): boolean {
  const it = day.items;
  switch (test) {
    case 'fajr_on_time':
      return onTime(it.fard?.fajr);
    case 'five_on_time':
      return FARD_KEYS.every((k) => onTime(it.fard?.[k]));
    case 'fajr_asr_on_time':
      return onTime(it.fard?.fajr) && onTime(it.fard?.asr);
    case 'all_rawatib':
      return RAWATIB.every((k) => it.sunnah?.[k] === true);
    case 'witr':
      return done(it.night?.witr);
    case 'qiyam':
      return done(it.night?.qiyam);
    case 'duha':
      return it.sunnah?.duha === true;
    case 'quran_any':
      return (it.quran?.pages ?? 0) > 0;
    case 'kahf_friday':
      return it.quran?.kahf === true && weekdayOf(day.date) === 5;
    case 'morning_evening':
      return !!it.adhkar?.morning && !!it.adhkar?.evening;
    case 'istighfar':
      return it.misc?.istighfar === true;
    case 'tasbih':
      return it.misc?.tasbih === true;
    case 'fast_mon_thu': {
      const w = weekdayOf(day.date);
      return done(it.fasting) && (w === 1 || w === 4);
    }
    case 'saved_before_sunrise':
      return day.savedBeforeSunrise === true;
  }
}

type Result = Omit<BadgeProgress, 'key' | 'target'>;

const result = (
  best: number,
  target: number,
  earnedOn: string | null,
  now = best,
): Result =>
  best >= target
    ? { earned: true, earnedOn, progress: target }
    : { earned: false, earnedOn: null, progress: Math.min(now, target) };

function streak(
  days: readonly BadgeDay[],
  test: BadgeDayTest,
  passOver: 'salah' | 'non_salah',
  target: number,
  today: string,
): Result {
  let run = 0;
  let longest = 0;
  let earnedOn: string | null = null;
  let prev: string | null = null;
  for (const day of days) {
    if (prev && daysBetween(prev, day.date) > 1) run = 0;
    prev = day.date;
    const skip = passOver === 'salah' ? day.exemptionActive : day.excused;
    const ok = passesDayTest(test, day);
    if (!ok && (skip || day.date === today)) continue;
    if (!ok) {
      run = 0;
      continue;
    }
    run += 1;
    longest = Math.max(longest, run);
    if (run === target && !earnedOn) earnedOn = day.date;
  }
  // A streak whose last logged day is before yesterday has already lapsed.
  const current = prev && daysBetween(prev, today) > 1 ? 0 : run;
  return result(longest, target, earnedOn, current);
}

function count(
  days: readonly BadgeDay[],
  test: BadgeDayTest,
  target: number,
): Result {
  let n = 0;
  let earnedOn: string | null = null;
  for (const day of days) {
    if (!passesDayTest(test, day)) continue;
    n += 1;
    if (n === target) earnedOn = day.date;
  }
  return result(n, target, earnedOn);
}

function quranPages(days: readonly BadgeDay[], target: number): Result {
  let sum = 0;
  let earnedOn: string | null = null;
  for (const day of days) {
    const before = sum;
    sum += day.items.quran?.pages ?? 0;
    if (before < target && sum >= target) earnedOn = day.date;
  }
  return result(sum, target, earnedOn);
}

function fromStat(
  stats: BadgeStats,
  key: BadgeStatKey,
  target: number,
): Result {
  const v = stats[key];
  if (typeof v === 'number') return result(v, target, null);
  return result(v.longest, target, null, v.current);
}

/**
 * Came back after 3+ days away and logged 3 days running. Haid/nifas days
 * are neither away nor back: they never count toward the gap and never earn
 * the badge on their own.
 */
function comeback(days: readonly BadgeDay[]): Result {
  const exempt = new Set(
    days.filter((d) => d.exemptionActive).map((d) => d.date),
  );
  const present = days
    .filter(
      (d) =>
        !d.exemptionActive &&
        isPresent(d.items, {
          jamaahExpected: false,
          quranTierPages: 1,
          exemptionActive: false,
        }),
    )
    .map((d) => d.date);
  /** Days strictly between `a` and `b` that were neither logged nor exempt. */
  const away = (a: string, b: string) => {
    let n = 0;
    for (let k = addDays(a, 1); k < b; k = addDays(k, 1)) {
      if (!exempt.has(k)) n += 1;
    }
    return n;
  };
  for (let i = 1; i + 2 < present.length; i++) {
    if (
      away(present[i - 1]!, present[i]!) >= 3 &&
      away(present[i]!, present[i + 1]!) === 0 &&
      away(present[i + 1]!, present[i + 2]!) === 0
    ) {
      return { earned: true, earnedOn: present[i + 2]!, progress: 1 };
    }
  }
  return { earned: false, earnedOn: null, progress: 0 };
}

/**
 * Best tally inside one Hijri period (a month or a year): counts distinct
 * qualifying days per period and reports the best period, earned on the day
 * the first period reaches the target.
 */
function bestInPeriod(
  days: readonly BadgeDay[],
  target: number,
  pick: (day: BadgeDay) => string | null,
): Result {
  const tally = new Map<string, number>();
  let best = 0;
  let earnedOn: string | null = null;
  for (const day of days) {
    const period = pick(day);
    if (period === null) continue;
    const n = (tally.get(period) ?? 0) + 1;
    tally.set(period, n);
    best = Math.max(best, n);
    if (n === target && !earnedOn) earnedOn = day.date;
  }
  return result(best, target, earnedOn);
}

function evaluateOne(
  def: BadgeDef,
  input: BadgeInput,
  days: readonly BadgeDay[],
  hijri: (d: string) => HijriParts,
  night: (d: string) => HijriParts,
): Result {
  const { rule, target } = def;
  switch (rule.kind) {
    case 'streak':
      return streak(days, rule.test, rule.passOver, target, input.today);
    case 'count':
      return count(days, rule.test, target);
    case 'quran_pages':
      return quranPages(days, target);
    case 'stat':
      return fromStat(input.stats, rule.stat, target);
    case 'comeback':
      return comeback(days);
    case 'white_days':
      return bestInPeriod(days, target, (d) => {
        if (!done(d.items.fasting)) return null;
        const h = hijri(d.date);
        return h.day >= 13 && h.day <= 15 ? `${h.year}-${h.month}` : null;
      });
    case 'shawwal_six':
      // Day 1 of Shawwal is Eid, when fasting is not allowed.
      return bestInPeriod(days, target, (d) => {
        if (!done(d.items.fasting)) return null;
        const h = hijri(d.date);
        return h.month === HIJRI_MONTH.shawwal && h.day >= 2
          ? `${h.year}`
          : null;
      });
    case 'arafah':
      return bestInPeriod(days, target, (d) => {
        if (!done(d.items.fasting)) return null;
        const h = hijri(d.date);
        return h.month === HIJRI_MONTH.dhulHijjah && h.day === 9
          ? `${h.year}`
          : null;
      });
    case 'dhul_hijjah_adhkar':
      return bestInPeriod(days, target, (d) => {
        if (!passesDayTest('morning_evening', d)) return null;
        const h = hijri(d.date);
        return h.month === HIJRI_MONTH.dhulHijjah && h.day <= 9
          ? `${h.year}`
          : null;
      });
    case 'last_ten_qiyam':
      return bestInPeriod(days, target, (d) => {
        if (!done(d.items.night?.qiyam)) return null;
        const n = night(d.date);
        return n.month === HIJRI_MONTH.ramadan && n.day >= 21
          ? `${n.year}`
          : null;
      });
    case 'odd_nights_qiyam':
      return bestInPeriod(days, target, (d) => {
        if (!done(d.items.night?.qiyam)) return null;
        const n = night(d.date);
        return n.month === HIJRI_MONTH.ramadan && ODD_NIGHTS.has(n.day)
          ? `${n.year}`
          : null;
      });
  }
}

/** Progress on every badge in `catalog`, from the owner's day history. */
export function evaluateBadges(
  input: BadgeInput,
  catalog: readonly BadgeDef[] = BADGES,
): BadgeProgress[] {
  const days = [...input.days]
    .filter((d) => d.date <= input.today)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const cache = new Map<string, HijriParts>();
  const memo = (k: string, f: () => HijriParts) => {
    let v = cache.get(k);
    if (!v) cache.set(k, (v = f()));
    return v;
  };
  const hijri = (d: string) => memo(d, () => hijriParts(d));
  const night = (d: string) => memo(`n${d}`, () => hijriNightOf(d));
  return catalog.map((def) => ({
    key: def.key,
    target: def.target,
    ...evaluateOne(def, input, days, hijri, night),
  }));
}

/** Keys earned in `next` that were not earned before. */
export function newlyEarnedBadges(
  earnedBefore: ReadonlySet<string>,
  next: readonly BadgeProgress[],
): string[] {
  return next
    .filter((b) => b.earned && !earnedBefore.has(b.key))
    .map((b) => b.key);
}
