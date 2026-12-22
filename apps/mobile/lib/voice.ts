import {
  computeScore,
  candidatesToItems,
  type FardKey,
  type FardStatus,
  type MiscAdhkarKey,
  type PlannedStatus,
  type QuranTierPages,
  type RecapCandidate,
  type SunnahKey,
} from '@good-heart/core';
import type { IconName } from '../components/icons';
import { copy, fardLabels } from './copy';
import type { NightKey } from './day-model';

export type CandidateView = {
  title: string;
  sub: string;
  icon: IconName;
  negative: boolean;
};

/** Title, sub-line and icon for an extracted act on the review screen. */
export function describeCandidate(
  candidate: RecapCandidate,
  transcript: string,
): CandidateView {
  const [group, key] = candidate.act.split('.') as [string, string | undefined];
  const quote = () => {
    const [start, end] = [
      Math.min(...candidate.spans.map((s) => s[0])),
      Math.max(...candidate.spans.map((s) => s[1])),
    ];
    return `«${transcript.slice(start, end)}»`;
  };
  switch (group) {
    case 'fard': {
      const status = candidate.value as FardStatus;
      const negative = status === 'missed' || status === 'qada';
      return {
        title: `${fardLabels[key as FardKey]} ${copy.prayerResults[status]}`,
        sub: quote(),
        icon: negative ? 'x' : 'check',
        negative,
      };
    }
    case 'sunnah':
      return {
        title: copy.sunnahNames[key as SunnahKey],
        sub: quote(),
        icon: 'check',
        negative: false,
      };
    case 'postPrayerAdhkar':
      return {
        title: copy.adhkarAfter(fardLabels[key as FardKey]),
        sub: copy.extraPostAdhkar,
        icon: 'check',
        negative: false,
      };
    case 'adhkar':
      return {
        title:
          key === 'morning'
            ? copy.extraMorning
            : key === 'evening'
              ? copy.extraEvening
              : copy.extraWaking,
        sub: quote(),
        icon: 'star',
        negative: false,
      };
    case 'night': {
      const status = candidate.value as PlannedStatus;
      return {
        title: copy.nightActs[key as NightKey],
        sub: copy.plannedResults[status],
        icon: 'moon',
        negative: status === 'planned_not_done',
      };
    }
    case 'quran':
      if (key === 'pages') {
        return {
          title: copy.quranRead(copy.pagesCount(Number(candidate.value))),
          sub: copy.perPage,
          icon: 'book',
          negative: false,
        };
      }
      return {
        title: key === 'kahf' ? copy.kahf : copy.hifz,
        sub: quote(),
        icon: 'book',
        negative: false,
      };
    case 'fasting':
      return {
        title: copy.fasting,
        sub: copy.plannedResults[candidate.value as PlannedStatus],
        icon: 'moon',
        negative: false,
      };
    default:
      return {
        title: copy.miscAdhkar[key as MiscAdhkarKey],
        sub: quote(),
        icon: 'star',
        negative: false,
      };
  }
}

/** Points one act is worth on its own, from the shared scoring engine. */
export function candidatePoints(
  candidate: RecapCandidate,
  ctx: { jamaahExpected: boolean; quranTierPages: QuranTierPages },
): number {
  return computeScore(candidatesToItems([candidate]), ctx).total;
}
