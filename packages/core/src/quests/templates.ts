export type QuestCadence = 'daily' | 'weekly';

export type QuestTemplate = {
  key: string;
  cadence: QuestCadence;
  track: 'prayer' | 'quran' | 'remembrance' | 'bonus';
  titleKey: string;
  xp: number;
  /** Opaque criteria evaluated by evaluate(). */
  criteria: QuestCriteria;
};

export type QuestCriteria =
  | { type: 'fajr_jamaah' }
  | { type: 'five_on_time' }
  | { type: 'morning_evening' }
  | { type: 'quran_pages'; min: number }
  | { type: 'after_prayer_all' }
  | { type: 'witr_done' }
  | { type: 'any_fard_on_time' }
  | { type: 'kahf' }
  | { type: 'nafl_fast' }
  | { type: 'qada_backlog'; min: number };

export const QUEST_TEMPLATES: readonly QuestTemplate[] = [
  {
    key: 'd.fajr_jamaah',
    cadence: 'daily',
    track: 'prayer',
    titleKey: 'quest.d.fajr_jamaah',
    xp: 15,
    criteria: { type: 'fajr_jamaah' },
  },
  {
    key: 'd.five_on_time',
    cadence: 'daily',
    track: 'prayer',
    titleKey: 'quest.d.five_on_time',
    xp: 15,
    criteria: { type: 'five_on_time' },
  },
  {
    key: 'd.morning_evening',
    cadence: 'daily',
    track: 'remembrance',
    titleKey: 'quest.d.morning_evening',
    xp: 10,
    criteria: { type: 'morning_evening' },
  },
  {
    key: 'd.quran_5',
    cadence: 'daily',
    track: 'quran',
    titleKey: 'quest.d.quran_5',
    xp: 10,
    criteria: { type: 'quran_pages', min: 5 },
  },
  {
    key: 'd.after_prayer_all',
    cadence: 'daily',
    track: 'remembrance',
    titleKey: 'quest.d.after_prayer_all',
    xp: 10,
    criteria: { type: 'after_prayer_all' },
  },
  {
    key: 'd.witr',
    cadence: 'daily',
    track: 'prayer',
    titleKey: 'quest.d.witr',
    xp: 10,
    criteria: { type: 'witr_done' },
  },
  {
    key: 'd.one_on_time',
    cadence: 'daily',
    track: 'prayer',
    titleKey: 'quest.d.one_on_time',
    xp: 10,
    criteria: { type: 'any_fard_on_time' },
  },
  {
    key: 'w.kahf',
    cadence: 'weekly',
    track: 'quran',
    titleKey: 'quest.w.kahf',
    xp: 40,
    criteria: { type: 'kahf' },
  },
  {
    key: 'w.fast_mon_thu',
    cadence: 'weekly',
    track: 'remembrance',
    titleKey: 'quest.w.fast_mon_thu',
    xp: 40,
    criteria: { type: 'nafl_fast' },
  },
  {
    key: 'w.qada_5',
    cadence: 'weekly',
    track: 'prayer',
    titleKey: 'quest.w.qada_5',
    xp: 40,
    criteria: { type: 'qada_backlog', min: 5 },
  },
] as const;
