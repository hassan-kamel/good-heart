import type { DayItems, DayTier, FardKey, FardStatus } from '@good-heart/core';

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
  stageId: string;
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

export type StreakSlice = {
  current: number;
  longest: number;
  lastBrokenOn: string | null;
  /** Qualifying days ever; absent on older API builds. */
  total?: number;
  /** The last seven days, oldest first, today last. */
  recent?: { date: string; state: StreakDayState }[];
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
  /** Depth cut flags from the API; absent on older builds. */
  features?: {
    quests?: boolean;
    garden?: boolean;
    circleGoals?: boolean;
    /** On-device voice + tally; when false, Today stays manual-only. */
    voice?: boolean;
  };
};

export type GardenStageRow = {
  id: string;
  nameAr: string;
  minLifetimeDays: number;
  unlocked: boolean;
};

export type GardenData = {
  enabled: boolean;
  asOf: string;
  stageId: string;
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

export type RankRowData = {
  rank: number;
  displayName: string;
  initial: string;
  points: number;
  change: number;
  yesterday: number;
  level: number;
  isMe: boolean;
};

export type LeaderboardData = {
  asOf: string;
  window: { from: string; to: string };
  participants: number;
  isPublic: boolean;
  me:
    | (RankRowData & {
        ahead: { rank: number; displayName: string; gap: number } | null;
      })
    | null;
  podium: RankRowData[];
  rows: RankRowData[];
};

export type PageMeta = {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
};

export type CircleGoalSummary = {
  id: string;
  kind: 'jamaah_count' | 'days';
  label: string;
  current: number;
  target: number;
  ratio: number;
  completed: boolean;
  contributedToday: boolean;
};

export type CircleCard = {
  id: string;
  name: string;
  role: 'owner' | 'admin' | 'member';
  memberCount: number;
  activity: 'active' | 'quiet';
  myWeekRank: number;
  pendingRequests: number | null;
  /** Sealed projector rows; `level` may be present from the API. */
  members: RankRowData[];
  /** Present when FEATURE_CIRCLE_GOALS is on and a weekly goal exists. */
  goal?: CircleGoalSummary;
};

export type KhatmClaimsData = {
  enabled: boolean;
  lifetimePages: number;
  earned: number;
  mushafPages: number;
  claimable: number[];
  claimed: { khatmIndex: number; claimedOn: string; xpAwarded: number }[];
  xpPerKhatm: number;
};

export type CircleSearchResult = {
  id: string;
  name: string;
  memberCount: number;
  status: 'member' | 'requested' | 'declined' | 'none';
};

export type JoinRequest = {
  id: string;
  displayName: string;
  createdAt: string;
};

export type ApiEnvelope<T> = { data: T };

export type { DayItems, DayTier, FardKey, FardStatus };
