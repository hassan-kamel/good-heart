/**
 * Schema v1: the API's per-user tables without user ids or auth. Column
 * names follow sidq's Postgres schema so the ported rules read the same.
 * Booleans are 0/1, dates are YYYY-MM-DD text, timestamps ISO text, JSON
 * columns are text.
 */
export const SCHEMA_V1 = `
CREATE TABLE profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  display_name TEXT NOT NULL DEFAULT '',
  time_zone TEXT NOT NULL,
  jamaah_expected INTEGER NOT NULL DEFAULT 1,
  quran_tier INTEGER NOT NULL DEFAULT 1,
  onboarded INTEGER NOT NULL DEFAULT 0,
  locale TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE days (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  total INTEGER NOT NULL DEFAULT 0,
  percent INTEGER NOT NULL DEFAULT 0,
  is_perfect INTEGER NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'none',
  xp_earned INTEGER NOT NULL DEFAULT 0,
  excuse_kind TEXT,
  time_zone TEXT NOT NULL,
  scoring_version INTEGER NOT NULL DEFAULT 2,
  locked_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX days_locked_at_idx ON days (locked_at);

CREATE TABLE day_items (
  id TEXT PRIMARY KEY,
  day_id TEXT NOT NULL REFERENCES days (id) ON DELETE CASCADE,
  act_key TEXT NOT NULL,
  outcome TEXT NOT NULL,
  points INTEGER NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (day_id, act_key)
);

CREATE TABLE transcripts (
  id TEXT PRIMARY KEY,
  day_id TEXT REFERENCES days (id) ON DELETE SET NULL,
  text TEXT NOT NULL,
  provider TEXT,
  confirmed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE journey_progress (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total_xp INTEGER NOT NULL DEFAULT 0,
  max_level INTEGER NOT NULL DEFAULT 1,
  prayer_xp INTEGER NOT NULL DEFAULT 0,
  quran_xp INTEGER NOT NULL DEFAULT 0,
  remembrance_xp INTEGER NOT NULL DEFAULT 0,
  lifetime_active_days INTEGER NOT NULL DEFAULT 0,
  lifetime_quran_pages INTEGER NOT NULL DEFAULT 0,
  khatm_count INTEGER NOT NULL DEFAULT 0,
  consistency_prayer REAL NOT NULL DEFAULT 0,
  consistency_quran REAL NOT NULL DEFAULT 0,
  consistency_remembrance REAL NOT NULL DEFAULT 0,
  consistency_as_of TEXT,
  last_active_date TEXT,
  badges_synced_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE xp_ledger (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  day_id TEXT REFERENCES days (id) ON DELETE SET NULL,
  track TEXT NOT NULL,
  source_key TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  finalized INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE (date, source_key)
);

CREATE TABLE excused_days (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CHECK (end_date >= start_date)
);

CREATE TABLE streak_freezes (
  streak_kind TEXT PRIMARY KEY,
  available INTEGER NOT NULL DEFAULT 0 CHECK (available BETWEEN 0 AND 2),
  last_used_on TEXT
);

CREATE TABLE user_quests (
  id TEXT PRIMARY KEY,
  template_key TEXT NOT NULL,
  period_start TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  award_date TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (template_key, period_start)
);
CREATE INDEX user_quests_award_date_idx ON user_quests (award_date);

CREATE TABLE user_badges (
  id TEXT PRIMARY KEY,
  badge_key TEXT NOT NULL UNIQUE,
  earned_on TEXT NOT NULL,
  xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  seen_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE prayer_exemptions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CHECK (end_date >= start_date)
);
`;
