// Scoring
export {
  SCORING_VERSION,
  DAILY_CEILING,
  DAILY_FLOOR,
  FARD_KEYS,
  FARD_STATUSES,
  SUNNAH_KEYS,
  MISC_ADHKAR_KEYS,
  QURAN_TIER_PAGES,
  EXCUSE_KINDS,
  dayItemsSchema,
  fardScorePoints,
  plannedActScore,
  displayPercent,
  type FardKey,
  type FardStatus,
  type PlannedStatus,
  type SunnahKey,
  type MiscAdhkarKey,
  type QuranTierPages,
  type ExcuseKind,
  type ScoreCtx,
  type DayItems,
} from './scoring/config.js';

export {
  computeScore,
  maxDayItems,
  floorDayItems,
  golden129DayItems,
  type ScoreResult,
} from './scoring/compute-score.js';

export {
  isPresent,
  isFive,
  isPerfect,
  dayTier,
  hasFardFailure,
  type DayTier,
} from './scoring/day-tier.js';

// Journey
export {
  SOFT_CAP_THRESHOLD,
  SOFT_CAP_RATE,
  SOFT_CAP_MAX,
  PRAYER_XP,
  QURAN_XP,
  REMEMBRANCE_XP,
  BONUS_XP,
  applySoftCap,
  quranPagesXp,
  type XpTrack,
  type LedgerEntry,
} from './journey/xp-config.js';

export {
  computeDayXp,
  type ComputeDayXpOptions,
} from './journey/compute-day-xp.js';

export {
  xpForLevel,
  levelFor,
  trackXpForLevel,
  trackLevelFor,
  stageFor,
  displayedLevel,
  xpToNextLevel,
  JOURNEY_STAGES,
  type JourneyStageId,
  type JourneyStage,
} from './journey/level-curve.js';

export {
  BASELINE_PRAYER_SOURCE_KEY,
  PRAYER_TRACK_DAILY_MAX,
  baselinePrayerXp,
  baselinePrayerLedgerEntry,
  type PrayerXpHistoryDay,
} from './journey/baseline-prayer-xp.js';

export {
  egyptianWeekStart,
  publicLevelSnapshot,
  isSamePublicWeek,
  type WeeklyLevelSnapshot,
} from './journey/public-level.js';

// Consistency
export {
  CONSISTENCY_MOMENTUM,
  prayerCompletion,
  quranCompletion,
  remembranceCompletion,
  updateConsistency,
  publicConsistencyPercent,
  type ConsistencyState,
  type ConsistencyUpdate,
} from './consistency/strength.js';

// Streaks
export {
  FREEZE_EARN_EVERY,
  FREEZE_MAX,
  emptyStreak,
  type StreakKind,
  type Streak,
  type DayStreakInput,
} from './streaks/types.js';

export {
  computeFivePrayersStreak,
  computePerfectDayStreak,
  computeLenientStreak,
  computeStreak,
} from './streaks/compute-streaks.js';

// Exemption (owner predicates - do not re-export storage types)
export {
  isFardApplicable,
  ownerFivePrayersPassOver,
  countsAsActiveDay,
  prayerLedgerOnExemptDay,
  ownerGardenMoodOnExempt,
  OWNER_EXEMPTION_LABEL,
  ownerExemptionMarker,
  shouldSkipFardScoring,
} from './exemption/rules.js';

// Excuse
export {
  isNonSalahWaived,
  excuseWaivesNightPenalty,
  excuseWaivesFastingPenalty,
  NON_SALAH_EXCUSED_ACTS,
  isExcuseKind,
} from './excuse/scope.js';

// Privacy
export {
  publicProjectionSchema,
  publicStreakSchema,
  publicGardenMoodSchema,
  FORBIDDEN_PUBLIC_FIELD,
  assertNoForbiddenPublicFields,
  PUBLIC_PROJECTION_KEYS,
  type PublicProjectionDto,
} from './privacy/public-dto.js';

export {
  toPublicProjection,
  isPubliclyPresent,
  publicFeedEventsForDay,
  ownerFivePrayersStreak,
  type PublicDayInput,
  type ToPublicProjectionInput,
} from './privacy/public-projection.js';

export {
  publicTwinItems,
  publicTwinDisplayPercent,
} from './privacy/public-twin.js';

// Garden
export {
  GARDEN_STAGES,
  GARDEN_WILTING_ALLOWED,
  gardenStageFromLifetimeDays,
  gardenVitality,
  gardenMoodFromVitality,
  computeGarden,
  type GardenStageId,
  type GardenMood,
  type GardenComputeInput,
  type GardenState,
} from './garden/compute-garden.js';

// Quests
export {
  QUEST_TEMPLATES,
  type QuestCadence,
  type QuestTemplate,
  type QuestCriteria,
} from './quests/templates.js';

export { evaluate } from './quests/evaluate.js';

export {
  DAILY_OFFER_COUNT,
  MAX_DAILY_PICKS,
  WEEKLY_OFFER_COUNT,
  MAX_WEEKLY_PICKS,
  templateByKey,
  periodStartFor,
  selectQuestOffers,
  capQuestAwards,
  type QuestAwardInput,
} from './quests/offer.js';

// Calendar (Hijri, Umm al-Qura with tabular fallback)
export {
  HIJRI_MONTH,
  hijriParts,
  hijriNightOf,
  tabularHijri,
  isWhiteDay,
  addDays,
  daysBetween,
  weekdayOf,
  type HijriParts,
} from './calendar/hijri.js';

// Badges
export {
  BADGES,
  BADGE_TIERS,
  BADGE_GROUPS,
  BADGE_XP,
  badgeByKey,
  badgeXp,
  type BadgeTier,
  type BadgeGroup,
  type BadgeDayTest,
  type BadgeStatKey,
  type BadgeRule,
  type BadgeDef,
} from './badges/catalog.js';

export {
  evaluateBadges,
  newlyEarnedBadges,
  passesDayTest,
  type BadgeDay,
  type BadgeStats,
  type BadgeStreakStat,
  type BadgeInput,
  type BadgeProgress,
} from './badges/evaluate.js';

// Circle goals + khatm claims (Depth Phase 6)
export {
  MUSHAF_PAGES,
  CIRCLE_GOAL_KINDS,
  CIRCLE_GOAL_STATUSES,
  DEFAULT_JAMAAH_GOAL_TARGET,
  DEFAULT_DAYS_GOAL_TARGET,
  countJamaah,
  isFullJamaahDay,
  contributionForGoal,
  circleGoalPeriod,
  capCircleGoalAwards,
  circleGoalLedgerKey,
  goalProgress,
  earnedKhatmCount,
  claimableKhatmIndexes,
  khatmLedgerKey,
  type CircleGoalKind,
  type CircleGoalStatus,
  type CircleGoalAwardInput,
} from './circles/goals.js';

// Messages (stubs)
export {
  MESSAGE_LIBRARY,
  libraryEntry,
  type LibraryEntry,
} from './messages/library.js';

// Voice: local recap parser (plans/09-voice-and-extraction.md)
export {
  REVIEW_CONFIDENCE,
  candidatesToItems,
  normalizeArabic,
  parseRecap,
  type ParseRecapOptions,
  type RecapAct,
  type RecapCandidate,
  type RecapHighlight,
  type RecapParse,
} from './voice/parse-recap.js';

// Locale (plans/17-localization-and-i18n.md)
export {
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  normalizeLocale,
  directionOf,
  acceptLanguageHeader,
  isLocale,
  type Locale,
} from './i18n/locale.js';

// Prayer times (informational; never gates scoring)
export {
  DEFAULT_PRAYER_LOCATION,
  PRAYER_CALCULATION_METHOD,
  PRAYER_TIME_FARD_KEYS,
  prayerTimingsSchema,
  prayerTimesResponseSchema,
  roundCoord,
  type PrayerTimings,
  type PrayerTimesResponse,
  type PrayerTimeFardKey,
} from './prayer-times/types.js';

// Days (moved from the server so the app can run them offline)
export {
  localDateString,
  isDateLocked,
  isFutureDate,
  isValidCivilDate,
  daysBetweenInclusive,
} from './days/local-date.js';
export {
  flattenDayItems,
  unflattenDayItems,
  mergeDayItems,
  type DayItemRow,
} from './days/day-items-mapper.js';
