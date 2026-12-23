import { useEffect, useRef, useState } from 'react';
import { insertNext } from '../lib/celebration-queue';
import { copy } from '../lib/copy';
import { shouldCelebrateFive } from '../lib/hero';
import { authStorage } from '../lib/storage';
import { useDay } from '../lib/day-store';
import { badgeCelebrations } from './badges';
import { Celebration, type CelebrationContent } from './motion';

/**
 * Watches the shared day store and queues reward moments, so a badge,
 * perfect day, level up or finished quest celebrates from whichever screen
 * saved it.
 * Nothing fires on first load: only after a save in this session.
 */
const FIVE_CELEBRATED_KEY = 'goodheart.five-celebrated.v1';

export function RewardHost() {
  const { lastSave, streaks, journey, day } = useDay();
  const [queue, setQueue] = useState<CelebrationContent[]>([]);
  const saved = useRef(false);
  const stage = useRef('');
  stage.current = journey ? copy.journeyStages[journey.stageId] : '';

  const perfect = streaks?.perfectDay;
  const kept = perfect?.recent?.at(-1)?.state === 'done';
  const prevKept = useRef(kept);

  const five = streaks?.fivePrayers;
  const fiveKept = five?.recent?.at(-1)?.state === 'done';
  const prevFiveKept = useRef(fiveKept);

  useEffect(() => {
    if (!lastSave) return;
    saved.current = true;
    // Badges first: their XP is often what tipped the level.
    const next: CelebrationContent[] = badgeCelebrations(
      lastSave.badgesEarned ?? [],
    );
    if (lastSave.levelUp) {
      next.push({
        icon: 'chart',
        title: copy.celebrateLevelTitle(lastSave.levelUp.to),
        subtitle: copy.celebrateLevelBody(stage.current),
        cta: copy.celebrateCta,
        sound: 'level',
      });
    }
    if (lastSave.questsCompleted.length > 0) {
      next.push({
        icon: 'star',
        title: copy.celebrateQuestTitle,
        subtitle: copy.celebrateQuestBody(lastSave.questsCompleted.length),
        cta: copy.celebrateCta,
        sound: 'quest',
      });
    }
    if (next.length > 0) setQueue((q) => [...q, ...next]);
  }, [lastSave]);

  useEffect(() => {
    if (saved.current && kept && !prevKept.current) {
      setQueue((q) =>
        insertNext(q, {
          icon: 'trophy',
          title: copy.celebratePerfectTitle,
          subtitle: copy.celebratePerfectBody(perfect?.current ?? 0),
          tag: copy.tagNew,
          cta: copy.celebrateCta,
          sound: 'perfect',
        }),
      );
    }
    prevKept.current = kept;
  }, [kept, perfect]);

  useEffect(() => {
    const date = day?.date;
    if (saved.current && date) {
      const celebratedOn = authStorage.getItem(FIVE_CELEBRATED_KEY);
      if (
        shouldCelebrateFive({
          wasAllPrayed: prevFiveKept.current,
          isAllPrayed: fiveKept,
          date,
          celebratedOn,
        })
      ) {
        authStorage.setItem(FIVE_CELEBRATED_KEY, date);
        setQueue((q) =>
          insertNext(q, {
            icon: 'mosque',
            title: copy.heroCelebrateTitle,
            subtitle: copy.heroCelebrateBody(five?.current ?? 0),
            cta: copy.celebrateCta,
            sound: 'perfect',
          }),
        );
      }
    }
    prevFiveKept.current = fiveKept;
  }, [fiveKept, five, day?.date]);

  return (
    <Celebration
      content={queue[0] ?? null}
      onClose={() => setQueue((q) => q.slice(1))}
    />
  );
}
