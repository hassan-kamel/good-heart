import { acceptLanguageHeader } from '@good-heart/core';
import type { PrayerTimesResponse } from '@good-heart/core';
import { Platform } from 'react-native';
import { authClient } from './auth-client';
import { API_URL } from './config';
import { getLocale } from './i18n/locale-store';
import type {
  ApiEnvelope,
  BadgesData,
  CircleCard,
  CircleGoalSummary,
  CircleSearchResult,
  DayItems,
  DayPatchResult,
  GardenData,
  HistoryData,
  HistoryGranularity,
  JoinRequest,
  JourneyData,
  KhatmClaimsData,
  LeaderboardData,
  MeData,
  PageMeta,
  PastDay,
  QuestCard,
  QuestsData,
  QuranMilestones,
  StreaksData,
  TodayDay,
} from './types';

const isWeb = Platform.OS === 'web';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly body: unknown;

  constructor(status: number, body: unknown, message?: string) {
    const detail =
      body &&
      typeof body === 'object' &&
      'detail' in body &&
      typeof (body as { detail: unknown }).detail === 'string'
        ? (body as { detail: string }).detail
        : undefined;
    const code =
      body &&
      typeof body === 'object' &&
      'code' in body &&
      typeof (body as { code: unknown }).code === 'string'
        ? (body as { code: string }).code
        : undefined;
    super(message ?? detail ?? `طلب فشل (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    if (code !== undefined) {
      this.code = code;
    }
  }
}

async function authHeaders(): Promise<Headers> {
  const headers = new Headers({
    accept: 'application/json',
    'accept-language': acceptLanguageHeader(getLocale()),
  });
  // Native: Expo plugin stores Set-Cookie in SecureStore; forward manually.
  // Web: browser owns HttpOnly cookies; do not invent Origin/Cookie headers.
  if (!isWeb) {
    headers.set('origin', API_URL);
    const cookies = await authClient.getCookie();
    if (cookies) {
      headers.set('cookie', cookies);
    }
  }
  return headers;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = await authHeaders();
  const incoming = new Headers(init.headers);
  incoming.forEach((value, key) => {
    headers.set(key, value);
  });
  if (init.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    // Web: include so cross-origin SameSite=None session cookies are sent.
    // Native: omit so the manual Cookie header from SecureStore is authoritative.
    credentials: isWeb ? 'include' : 'omit',
  });

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text) as unknown;
    } catch {
      json = text;
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, json);
  }
  return json as T;
}

export async function fetchMe(): Promise<MeData> {
  const envelope = await apiFetch<ApiEnvelope<MeData>>('/auth/me');
  return envelope.data;
}

export async function fetchToday(): Promise<TodayDay> {
  const envelope = await apiFetch<ApiEnvelope<TodayDay>>('/days/today');
  return envelope.data;
}

export async function fetchPrayerTimes(input: {
  lat: number;
  lng: number;
  date: string;
}): Promise<PrayerTimesResponse> {
  const params = new URLSearchParams({
    lat: String(input.lat),
    lng: String(input.lng),
    date: input.date,
  });
  const envelope = await apiFetch<ApiEnvelope<PrayerTimesResponse>>(
    `/prayer-times?${params.toString()}`,
  );
  return envelope.data;
}

export async function patchDayItems(
  date: string,
  items: DayItems,
): Promise<DayPatchResult> {
  const envelope = await apiFetch<ApiEnvelope<DayPatchResult>>(
    `/days/${date}/items`,
    {
      method: 'PATCH',
      body: JSON.stringify({ items }),
    },
  );
  return envelope.data;
}

export async function fetchJourney(): Promise<JourneyData | null> {
  const envelope = await apiFetch<ApiEnvelope<JourneyData | null>>('/journey');
  return envelope.data;
}

export async function fetchStreaks(): Promise<StreaksData | null> {
  const envelope = await apiFetch<ApiEnvelope<StreaksData | null>>('/streaks');
  return envelope.data;
}

export async function fetchQuests(): Promise<QuestsData> {
  const envelope = await apiFetch<ApiEnvelope<QuestsData>>('/quests');
  return envelope.data;
}

export async function pickQuest(templateKey: string): Promise<QuestCard> {
  const envelope = await apiFetch<ApiEnvelope<QuestCard>>('/quests/pick', {
    method: 'POST',
    body: JSON.stringify({ templateKey }),
  });
  return envelope.data;
}

export async function fetchGarden(): Promise<GardenData> {
  const envelope = await apiFetch<ApiEnvelope<GardenData>>('/garden');
  return envelope.data;
}

export async function fetchDay(date: string): Promise<PastDay> {
  const envelope = await apiFetch<ApiEnvelope<PastDay>>(`/days/${date}`);
  return envelope.data;
}

export async function fetchHistory(
  granularity: HistoryGranularity,
  date?: string,
): Promise<HistoryData> {
  const params = new URLSearchParams({ granularity });
  if (date) params.set('date', date);
  const envelope = await apiFetch<ApiEnvelope<HistoryData>>(
    `/history?${params.toString()}`,
  );
  return envelope.data;
}

export async function fetchQuranMilestones(): Promise<QuranMilestones> {
  const envelope =
    await apiFetch<ApiEnvelope<QuranMilestones>>('/quran/milestones');
  return envelope.data;
}

export async function fetchBadges(): Promise<BadgesData> {
  const envelope = await apiFetch<ApiEnvelope<BadgesData>>('/badges');
  return envelope.data;
}

/** Clears the «جديد» tag on these badges. */
export async function markBadgesSeen(keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  await apiFetch<ApiEnvelope<{ updated: number }>>('/badges/seen', {
    method: 'POST',
    body: JSON.stringify({ keys }),
  });
}

export async function updatePreferences(patch: {
  isPublic?: boolean;
}): Promise<void> {
  await apiFetch('/me/preferences', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

/** Owner-only JSON dump (includes private exemptions). */
export async function fetchAccountExport(): Promise<unknown> {
  const envelope = await apiFetch<{ data: unknown }>('/me/export');
  return envelope.data;
}

/** Soft-delete + wipe. `confirm` must be exactly DELETE_ACCOUNT. */
export async function eraseAccount(confirm: string): Promise<void> {
  await apiFetch('/me/erase', {
    method: 'POST',
    body: JSON.stringify({ confirm }),
  });
}

export async function fetchLeaderboard(
  page: number,
): Promise<{ data: LeaderboardData; meta: PageMeta }> {
  return apiFetch<{ data: LeaderboardData; meta: PageMeta }>(
    `/leaderboard?page=${page}&perPage=10`,
  );
}

export async function fetchMyCircles(): Promise<CircleCard[]> {
  const envelope = await apiFetch<ApiEnvelope<CircleCard[]>>('/circles/mine');
  return envelope.data;
}

export async function fetchCircle(id: string): Promise<CircleCard> {
  const envelope = await apiFetch<ApiEnvelope<CircleCard>>(`/circles/${id}`);
  return envelope.data;
}

export async function searchCircles(q: string): Promise<CircleSearchResult[]> {
  const envelope = await apiFetch<ApiEnvelope<CircleSearchResult[]>>(
    `/circles?q=${encodeURIComponent(q)}`,
  );
  return envelope.data;
}

export async function createCircle(name: string): Promise<{ id: string }> {
  const envelope = await apiFetch<ApiEnvelope<{ id: string }>>('/circles', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return envelope.data;
}

export async function requestToJoin(circleId: string): Promise<string> {
  const envelope = await apiFetch<ApiEnvelope<{ status: string }>>(
    `/circles/${circleId}/join-requests`,
    { method: 'POST' },
  );
  return envelope.data.status;
}

export async function fetchJoinRequests(
  circleId: string,
): Promise<JoinRequest[]> {
  const envelope = await apiFetch<ApiEnvelope<JoinRequest[]>>(
    `/circles/${circleId}/join-requests`,
  );
  return envelope.data;
}

export async function decideJoinRequest(
  circleId: string,
  requestId: string,
  approve: boolean,
): Promise<void> {
  await apiFetch(
    `/circles/${circleId}/join-requests/${requestId}/${approve ? 'approve' : 'reject'}`,
    { method: 'POST' },
  );
}

export async function leaveCircle(circleId: string): Promise<void> {
  await apiFetch(`/circles/${circleId}/leave`, { method: 'POST' });
}

export async function createCircleGoal(
  circleId: string,
  body: { kind: 'jamaah_count' | 'days'; label?: string; target?: number },
): Promise<CircleGoalSummary> {
  const envelope = await apiFetch<ApiEnvelope<CircleGoalSummary>>(
    `/circles/${circleId}/goals`,
    { method: 'POST', body: JSON.stringify(body) },
  );
  return envelope.data;
}

export async function fetchKhatmClaims(): Promise<KhatmClaimsData> {
  const envelope =
    await apiFetch<ApiEnvelope<KhatmClaimsData>>('/khatm/claims');
  return envelope.data;
}

export async function claimKhatm(khatmIndex: number): Promise<{
  khatmIndex: number;
  claimedOn: string;
  xpAwarded: number;
  alreadyClaimed: boolean;
}> {
  const envelope = await apiFetch<
    ApiEnvelope<{
      khatmIndex: number;
      claimedOn: string;
      xpAwarded: number;
      alreadyClaimed: boolean;
    }>
  >('/khatm/claims', {
    method: 'POST',
    body: JSON.stringify({ khatmIndex }),
  });
  return envelope.data;
}
