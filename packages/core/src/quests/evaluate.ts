import { FARD_KEYS, type DayItems } from '../scoring/config.js';
import type { QuestCriteria } from './templates.js';

/** Pure quest evaluation against day items. */
export function evaluate(criteria: QuestCriteria, items: DayItems): boolean {
  switch (criteria.type) {
    case 'fajr_jamaah':
      return items.fard?.fajr === 'jamaah';
    case 'five_on_time':
      return FARD_KEYS.every((k) => {
        const s = items.fard?.[k];
        return s === 'jamaah' || s === 'alone';
      });
    case 'morning_evening':
      return !!items.adhkar?.morning && !!items.adhkar?.evening;
    case 'quran_pages':
      return (items.quran?.pages ?? 0) >= criteria.min;
    case 'after_prayer_all':
      return FARD_KEYS.every((k) => items.postPrayerAdhkar?.[k] === true);
    case 'witr_done':
      return (
        items.night?.witr === 'planned' || items.night?.witr === 'unplanned'
      );
    case 'any_fard_on_time':
      return FARD_KEYS.some((k) => {
        const s = items.fard?.[k];
        return s === 'jamaah' || s === 'alone';
      });
    case 'kahf':
      return items.quran?.kahf === true;
    case 'nafl_fast':
      return items.fasting === 'planned' || items.fasting === 'unplanned';
    case 'qada_backlog':
      return (items.qadaBacklog ?? 0) >= criteria.min;
  }
}
