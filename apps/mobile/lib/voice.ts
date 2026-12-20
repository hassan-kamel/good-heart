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
import { fardLabels } from './copy';
import { MISC_LABELS } from './day-model';
import { pagesAr } from './format';

const SUNNAH_LABELS: Record<SunnahKey, string> = {
  fajr: 'سنة الفجر',
  dhuhr_before: 'سنة الظهر القبلية',
  dhuhr_after: 'سنة الظهر البعدية',
  maghrib: 'سنة المغرب',
  isha: 'سنة العشاء',
  duha: 'صلاة الضحى',
};

const FARD_RESULT: Record<FardStatus, string> = {
  jamaah: 'جماعة',
  alone: 'منفردة',
  qada: 'قضاء',
  missed: 'فائتة',
};

const PLANNED_SUB: Record<PlannedStatus, string> = {
  planned: 'مخطط ومنجز',
  unplanned: 'دون تخطيط',
  planned_not_done: 'خُطط ولم يُنجز',
};

const NIGHT_LABELS = { qiyam: 'قيام الليل', witr: 'الوتر', wird: 'الورد' };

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
        title: `${fardLabels[key as FardKey]} ${FARD_RESULT[status]}`,
        sub: quote(),
        icon: negative ? 'x' : 'check',
        negative,
      };
    }
    case 'sunnah':
      return {
        title: SUNNAH_LABELS[key as SunnahKey],
        sub: quote(),
        icon: 'check',
        negative: false,
      };
    case 'postPrayerAdhkar':
      return {
        title: `أذكار ${fardLabels[key as FardKey]}`,
        sub: 'أذكار بعد الصلاة',
        icon: 'check',
        negative: false,
      };
    case 'adhkar':
      return {
        title:
          key === 'morning'
            ? 'أذكار الصباح'
            : key === 'evening'
              ? 'أذكار المساء'
              : 'أذكار الاستيقاظ',
        sub: quote(),
        icon: 'star',
        negative: false,
      };
    case 'night': {
      const status = candidate.value as PlannedStatus;
      return {
        title: NIGHT_LABELS[key as keyof typeof NIGHT_LABELS],
        sub: PLANNED_SUB[status],
        icon: 'moon',
        negative: status === 'planned_not_done',
      };
    }
    case 'quran':
      if (key === 'pages') {
        return {
          title: `قرآن · ${pagesAr(Number(candidate.value))}`,
          sub: '+1 لكل صفحة',
          icon: 'book',
          negative: false,
        };
      }
      return {
        title: key === 'kahf' ? 'سورة الكهف' : 'حفظ نصف صفحة',
        sub: quote(),
        icon: 'book',
        negative: false,
      };
    case 'fasting':
      return {
        title: 'صيام نافلة',
        sub: PLANNED_SUB[candidate.value as PlannedStatus],
        icon: 'moon',
        negative: false,
      };
    default:
      return {
        title: MISC_LABELS[key as MiscAdhkarKey],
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
