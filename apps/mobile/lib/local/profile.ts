import type { MeData } from '../types';
import type { LocalContext } from './context';
import type { SqlDb } from './db/types';

type ProfileRow = {
  display_name: string;
  time_zone: string;
  jamaah_expected: number;
  quran_tier: number;
  onboarded: number;
  locale: string | null;
  created_at: string;
};

export type ProfileState = {
  displayName: string;
  timeZone: string;
  jamaahExpected: boolean;
  quranTier: number;
  onboarded: boolean;
  locale: string | null;
  createdAt: string;
};

/** Reads the single profile row, creating it on first launch. */
export async function readProfile(
  ctx: LocalContext,
  db: SqlDb = ctx.db,
): Promise<ProfileState> {
  let row = await db.get<ProfileRow>('SELECT * FROM profile WHERE id = 1');
  if (!row) {
    await db.run(
      'INSERT OR IGNORE INTO profile (id, time_zone, created_at) VALUES (1, ?, ?)',
      [ctx.deviceTimeZone(), ctx.now().toISOString()],
    );
    row = await db.get<ProfileRow>('SELECT * FROM profile WHERE id = 1');
  }
  if (!row) throw new Error('profile row missing');
  return {
    displayName: row.display_name,
    timeZone: row.time_zone,
    jamaahExpected: row.jamaah_expected === 1,
    quranTier: row.quran_tier,
    onboarded: row.onboarded === 1,
    locale: row.locale,
    createdAt: row.created_at,
  };
}

/** The old `/auth/me` shape, filled from the local profile. */
export async function getProfile(ctx: LocalContext): Promise<MeData> {
  const p = await readProfile(ctx);
  return {
    id: 'local',
    displayName: p.displayName,
    isPublic: false,
    role: 'owner',
    timeZone: p.timeZone,
    jamaahExpected: p.jamaahExpected,
    quranTier: p.quranTier,
    email: '',
    memberSince: p.createdAt,
    onboarded: p.onboarded,
    features: { quests: true, garden: true },
  };
}

export type ProfilePatch = {
  displayName?: string;
  jamaahExpected?: boolean;
  quranTier?: number;
  timeZone?: string;
  onboarded?: boolean;
  locale?: string | null;
};

export async function updateProfile(
  ctx: LocalContext,
  patch: ProfilePatch,
): Promise<MeData> {
  await readProfile(ctx);
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  const add = (col: string, value: string | number | null) => {
    sets.push(`${col} = ?`);
    params.push(value);
  };
  if (patch.displayName !== undefined) add('display_name', patch.displayName);
  if (patch.jamaahExpected !== undefined)
    add('jamaah_expected', patch.jamaahExpected ? 1 : 0);
  if (patch.quranTier !== undefined) add('quran_tier', patch.quranTier);
  if (patch.timeZone !== undefined) add('time_zone', patch.timeZone);
  if (patch.onboarded !== undefined) add('onboarded', patch.onboarded ? 1 : 0);
  if (patch.locale !== undefined) add('locale', patch.locale);
  if (sets.length > 0) {
    await ctx.db.run(
      `UPDATE profile SET ${sets.join(', ')} WHERE id = 1`,
      params,
    );
  }
  return getProfile(ctx);
}

/** Follows the phone when it moves to another time zone. */
export async function syncTimeZone(ctx: LocalContext): Promise<void> {
  const p = await readProfile(ctx);
  const tz = ctx.deviceTimeZone();
  if (tz && tz !== p.timeZone) await updateProfile(ctx, { timeZone: tz });
}
