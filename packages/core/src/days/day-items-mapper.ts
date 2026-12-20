import {
  FARD_KEYS,
  MISC_ADHKAR_KEYS,
  SUNNAH_KEYS,
  type DayItems,
  type FardKey,
  type FardStatus,
  type MiscAdhkarKey,
  type PlannedStatus,
  type SunnahKey,
} from '../scoring/config.js';

export type DayItemRow = {
  actKey: string;
  outcome: unknown;
  points: number;
};

/** Flatten DayItems into day_items rows (source of truth for storage). */
export function flattenDayItems(items: DayItems): DayItemRow[] {
  const rows: DayItemRow[] = [];

  if (items.logged) {
    rows.push({ actKey: 'meta.logged', outcome: { logged: true }, points: 0 });
  }

  for (const key of FARD_KEYS) {
    const status = items.fard?.[key];
    if (status) {
      rows.push({
        actKey: `fard.${key}`,
        outcome: { status },
        points: 0,
      });
    }
  }

  for (const key of SUNNAH_KEYS) {
    if (items.sunnah?.[key]) {
      rows.push({
        actKey: `sunnah.${key}`,
        outcome: { done: true },
        points: 0,
      });
    }
  }

  for (const key of FARD_KEYS) {
    if (items.postPrayerAdhkar?.[key]) {
      rows.push({
        actKey: `adhkar.post.${key}`,
        outcome: { done: true },
        points: 0,
      });
    }
  }

  for (const slot of ['waking', 'morning', 'evening'] as const) {
    if (items.adhkar?.[slot]) {
      rows.push({
        actKey: `adhkar.${slot}`,
        outcome: { done: true },
        points: 0,
      });
    }
  }

  for (const slot of ['qiyam', 'witr', 'wird'] as const) {
    const status = items.night?.[slot];
    if (status) {
      rows.push({
        actKey: `night.${slot}`,
        outcome: { status },
        points: 0,
      });
    }
  }

  if (items.quran) {
    rows.push({
      actKey: 'quran',
      outcome: items.quran,
      points: 0,
    });
  }

  for (const key of MISC_ADHKAR_KEYS) {
    if (items.misc?.[key]) {
      rows.push({
        actKey: `misc.${key}`,
        outcome: { done: true },
        points: 0,
      });
    }
  }

  if (items.fasting) {
    rows.push({
      actKey: 'fasting',
      outcome: { status: items.fasting },
      points: 0,
    });
  }

  if (items.qadaBacklog != null) {
    rows.push({
      actKey: 'qada.backlog',
      outcome: { count: items.qadaBacklog },
      points: 0,
    });
  }

  return rows;
}

/** Rebuild DayItems from stored day_items rows. */
export function unflattenDayItems(rows: DayItemRow[]): DayItems {
  const items: DayItems = {};

  for (const row of rows) {
    const { actKey, outcome } = row;
    const data = (outcome ?? {}) as Record<string, unknown>;

    if (actKey === 'meta.logged') {
      items.logged = true;
      continue;
    }

    if (actKey.startsWith('fard.')) {
      const key = actKey.slice(5) as FardKey;
      items.fard ??= {};
      items.fard[key] = data.status as FardStatus;
      continue;
    }

    if (actKey.startsWith('sunnah.')) {
      const key = actKey.slice(7) as SunnahKey;
      items.sunnah ??= {};
      items.sunnah[key] = true;
      continue;
    }

    if (actKey.startsWith('adhkar.post.')) {
      const key = actKey.slice(12) as FardKey;
      items.postPrayerAdhkar ??= {};
      items.postPrayerAdhkar[key] = true;
      continue;
    }

    if (
      actKey === 'adhkar.waking' ||
      actKey === 'adhkar.morning' ||
      actKey === 'adhkar.evening'
    ) {
      const slot = actKey.slice(7) as 'waking' | 'morning' | 'evening';
      items.adhkar ??= {};
      items.adhkar[slot] = true;
      continue;
    }

    if (actKey.startsWith('night.')) {
      const slot = actKey.slice(6) as 'qiyam' | 'witr' | 'wird';
      items.night ??= {};
      items.night[slot] = data.status as PlannedStatus;
      continue;
    }

    if (actKey === 'quran') {
      items.quran = {
        pages: typeof data.pages === 'number' ? data.pages : undefined,
        hifzHalfPages:
          typeof data.hifzHalfPages === 'number'
            ? data.hifzHalfPages
            : undefined,
        kahf: typeof data.kahf === 'boolean' ? data.kahf : undefined,
      };
      continue;
    }

    if (actKey.startsWith('misc.')) {
      const key = actKey.slice(5) as MiscAdhkarKey;
      items.misc ??= {};
      items.misc[key] = true;
      continue;
    }

    if (actKey === 'fasting') {
      items.fasting = data.status as PlannedStatus;
      continue;
    }

    if (actKey === 'qada.backlog') {
      items.qadaBacklog = Number(data.count ?? 0);
    }
  }

  return items;
}

/** Deep-merge patch DayItems onto existing (patch wins for defined leaves). */
export function mergeDayItems(base: DayItems, patch: DayItems): DayItems {
  return {
    ...base,
    ...patch,
    fard: { ...base.fard, ...patch.fard },
    sunnah: { ...base.sunnah, ...patch.sunnah },
    postPrayerAdhkar: {
      ...base.postPrayerAdhkar,
      ...patch.postPrayerAdhkar,
    },
    adhkar: { ...base.adhkar, ...patch.adhkar },
    night: { ...base.night, ...patch.night },
    quran: { ...base.quran, ...patch.quran },
    misc: { ...base.misc, ...patch.misc },
  };
}
