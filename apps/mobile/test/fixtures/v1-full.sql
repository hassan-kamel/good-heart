-- One row in every v1 table, as a person's phone might hold them.
INSERT INTO profile (id, display_name, time_zone, jamaah_expected, quran_tier, onboarded, locale, created_at)
VALUES (1, 'Hassan', 'Asia/Riyadh', 0, 2, 1, 'ar', '2026-12-01T08:00:00.000Z');
INSERT INTO days (id, date, total, percent, is_perfect, tier, xp_earned, excuse_kind, time_zone, scoring_version, locked_at, created_at, updated_at)
VALUES ('day-1', '2026-12-01', 120, 80, 0, 'five', 40, NULL, 'Asia/Riyadh', 2, '2026-12-02T00:00:00.000Z', '2026-12-01T08:00:00.000Z', '2026-12-01T21:00:00.000Z');
INSERT INTO day_items (id, day_id, act_key, outcome, points, source, created_at, updated_at)
VALUES ('item-1', 'day-1', 'fajr', 'alone', 10, 'manual', '2026-12-01T05:00:00.000Z', '2026-12-01T05:00:00.000Z');
INSERT INTO transcripts (id, day_id, text, provider, confirmed_at, created_at)
VALUES ('tr-1', 'day-1', 'صليت الفجر', 'on-device', '2026-12-01T05:01:00.000Z', '2026-12-01T05:00:30.000Z');
INSERT INTO journey_progress (id, total_xp, max_level, prayer_xp, quran_xp, remembrance_xp, lifetime_active_days, lifetime_quran_pages, khatm_count, consistency_prayer, consistency_quran, consistency_remembrance, consistency_as_of, last_active_date, badges_synced_at, updated_at)
VALUES (1, 340, 3, 200, 100, 40, 12, 60, 0, 0.75, 0.5, 0.25, '2026-12-01', '2026-12-01', '2026-12-01T21:00:00.000Z', '2026-12-01T21:00:00.000Z');
INSERT INTO xp_ledger (id, date, day_id, track, source_key, amount, finalized, created_at)
VALUES ('xp-1', '2026-12-01', 'day-1', 'prayer', 'baseline:prayer', 40, 1, '2026-12-02T00:00:00.000Z');
INSERT INTO excused_days (id, kind, start_date, end_date, created_at)
VALUES ('ex-1', 'travel', '2026-11-20', '2026-11-22', '2026-11-20T08:00:00.000Z');
INSERT INTO streak_freezes (streak_kind, available, last_used_on)
VALUES ('five_prayers', 1, '2026-11-25');
INSERT INTO user_quests (id, template_key, period_start, status, xp_awarded, award_date, completed_at, created_at, updated_at)
VALUES ('q-1', 'fajr_week', '2026-11-30', 'completed', 50, '2026-12-01', '2026-12-01T05:00:00.000Z', '2026-11-30T08:00:00.000Z', '2026-12-01T05:00:00.000Z');
INSERT INTO user_badges (id, badge_key, earned_on, xp_awarded, seen_at, created_at)
VALUES ('b-1', 'first_day', '2026-12-01', 20, '2026-12-01T21:00:00.000Z', '2026-12-01T21:00:00.000Z');
INSERT INTO prayer_exemptions (id, kind, start_date, end_date, created_at)
VALUES ('pe-1', 'illness', '2026-11-10', '2026-11-12', '2026-11-10T08:00:00.000Z');
