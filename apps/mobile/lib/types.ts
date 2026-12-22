import type {
  DayItems,
  DayTier,
  FardKey,
  FardStatus,
  GardenStageId,
  JourneyStageId,
} from '@good-heart/core';

export type TodayDay = {
  date: string;
  total: number;
  percent: number;
  isPerfect: boolean;
  tier: DayTier | string | null;
  xpEarned: number;
  lockedAt: string | null;
  items: DayItems;
  /** Server score parts (computeScore); absent on older API builds. */
  breakdown?: ScoreBreakdown;
  serverTime?: string;
};

export type ScoreBreakdown = {
  fard: number;
  fardPenalty: number;
  sunnah: number;
  postPrayerAdhkar: number;
  dailyAdhkar: number;
  night: number;
  quran: number;
  hifz: number;
  misc: number;
  fasting: number;
  qadaBacklog: number;
};

export type DayPatchResult = TodayDay & {
  xpDelta: number;
  levelUp?: { from: number; to: number };
  questsCompleted: string[];
  ownerExemption?: string;
  /** Badges to celebrate from this save (`GET /badges` lists them all). */
  badgesEarned?: EarnedBadge[];
  badgeXp?: number;
};

export type BadgeTier = 'leaf' | 'silver' | 'gold' | 'noor';
export type BadgeGroup =
  'salah' | 'quran' | 'adhkar' | 'fasting' | 'steady' | 'season';

export type EarnedBadge = {
  key: string;
  tier: BadgeTier;
  earnedOn: string;
  xp: number;
};

/** One row of `GET /badges`, in catalog order. */
export type BadgeListItem = {
  key: string;
  group: BadgeGroup;
  tier: BadgeTier;
  ladder: string | null;
  secret: boolean;
  target: number;
  progress: number;
  earned: boolean;
  earnedOn: string | null;
  xp: number;
  /** Earned and not yet seen in the badge list. */
  isNew: boolean;
};

export type BadgesData = {
  badges: BadgeListItem[];
  earnedCount: number;
  total: number;
};

/** Matches `@good-heart/core` `xpToNextLevel` / `GET /journey`. */
export type XpToNext = {
  level: number;
  currentThreshold: number;
  nextThreshold: number;
  remaining: number;
};

export type JourneyData = {
  level: number;
  stageId: JourneyStageId;
  stageNameAr: string;
  totalXp: number;
  xpToNext: XpToNext;
  maxLevel: number;
  tracks: {
    prayer: { xp: number; level: number };
    quran: { xp: number; level: number };
    remembrance: { xp: number; level: number };
  };
  lifetimeActiveDays: number;
  lifetimeQuranPages: number;
  /** Sum of every day's score; absent on older API builds. */
  lifetimePoints?: number;
  lastActiveDate: string | null;
  liveLevel: number;
};

export type StreakDayState = 'done' | 'missed' | 'today' | 'rest' | 'none';

/** Today for one streak: kept, exempt, already broken, or still open. */
export type TodayStreakStatus = 'done' | 'rest' | 'broken' | 'open';

export type StreakSlice = {
  current: number;
  longest: number;
  lastBrokenOn: string | null;
  /** Qualifying days ever; absent on older API builds. */
  total?: number;
  /** The last seven days, oldest first, today last. */
  recent?: { date: string; state: StreakDayState }[];
  todayStatus?: TodayStreakStatus;
  /** Length of the run that ended on `lastBrokenOn`. */
  endedRun?: number;
};

export type StreaksData = {
  today?: string;
  fivePrayers: StreakSlice;
  perfectDay: StreakSlice;
  quranTier: StreakSlice;
  consistency: {
    overall: number;
    prayer: number;
    quran: number;
    remembrance: number;
    asOf: string | null;
  };
  lifetimeActiveDays: number;
};

export type MeData = {
  id: string;
  displayName: string;
  isPublic: boolean;
  role: string;
  timeZone: string;
  jamaahExpected: boolean;
  quranTier: number;
  email: string;
  memberSince?: string;
  /** False until the first-launch welcome is done. */
  onboarded?: boolean;
  /** Feature flags, all decided on the device. */
  features?: {
    quests?: boolean;
    garden?: boolean;
    /** On-device voice + tally; when false, Today stays manual-only. */
    voice?: boolean;
  };
};

export type GardenStageRow = {
  id: GardenStageId;
  nameAr: string;
  minLifetimeDays: number;
  unlocked: boolean;
};

export type GardenData = {
  enabled: boolean;
  asOf: string;
  stageId: GardenStageId;
  stageNameAr: string;
  vitality: number;
  mood: 'thriving' | 'calm' | 'wilting' | 'resting';
  prayerPart: number;
  lifetimeActiveDays: number;
  avgDisplayPercent7d: number;
  fivePrayersAlive: boolean;
  stages: GardenStageRow[];
};

export type QuestCard = {
  id: string | null;
  templateKey: string;
  cadence: 'daily' | 'weekly';
  track: string;
  titleKey: string;
  xp: number;
  status: 'offered' | 'active' | 'completed';
  periodStart: string;
  xpAwarded: number;
};

export type QuestsData = {
  enabled: boolean;
  asOf: string;
  weekStart: string;
  offers: QuestCard[];
  active: QuestCard[];
  completed: QuestCard[];
  picksRemaining: { daily: number; weekly: number };
  caps: {
    dailyMax: number;
    weeklyMax: number;
    dailyAwarded: number;
    weeklyAwarded: number;
  };
};

export type PastDay = Omit<TodayDay, 'serverTime'>;

export type HistoryGranularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type HistoryBucket = {
  key: string;
  from: string;
  to: string;
  points: number | null;
  percent: number;
  perfectDays: number;
};

export type HistoryData = {
  granularity: HistoryGranularity;
  today: string;
  from: string;
  to: string;
  totals: {
    points: number;
    perfectDays: number;
    activeDays: number;
    jamaahPrayers: number;
    prayerSlots: number;
    jamaahRate: number;
    quranPages: number;
  };
  buckets: HistoryBucket[];
  weeks: { from: string; to: string; jamaahRate: number; quranPages: number }[];
};

export type QuranMilestones = {
  lifetimePages: number;
  milestones: {
    key: 'juz1' | 'khatm1' | 'khatm2';
    target: number;
    achievedOn: string | null;
  }[];
};

export type { DayItems, DayTier, FardKey, FardStatus };
