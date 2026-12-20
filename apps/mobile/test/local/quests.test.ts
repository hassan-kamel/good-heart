import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DayItems } from '@good-heart/core';
import { LocalError } from '../../lib/local/context';
import { patchDayItems } from '../../lib/local/days';
import { getQuests, pickQuest, questHook } from '../../lib/local/quests';
import { makeCtx } from '../helpers/ctx';

/** Items that satisfy each daily template the server test knows. */
function itemsFor(key: string): DayItems {
  switch (key) {
    case 'd.quran_5':
      return { quran: { pages: 5 } };
    case 'd.morning_evening':
      return { adhkar: { morning: true, evening: true } };
    case 'd.after_prayer_all':
      return {
        postPrayerAdhkar: {
          fajr: true,
          dhuhr: true,
          asr: true,
          maghrib: true,
          isha: true,
        },
      };
    case 'd.witr':
      return { night: { witr: 'planned' } };
    case 'd.five_on_time':
      return {
        fard: {
          fajr: 'jamaah',
          dhuhr: 'jamaah',
          asr: 'alone',
          maghrib: 'jamaah',
          isha: 'alone',
        },
      };
    default:
      return { fard: { fajr: 'jamaah' } };
  }
}

async function rejectsWith(p: Promise<unknown>, status: number, code: string) {
  await assert.rejects(p, (err: unknown) => {
    assert.ok(err instanceof LocalError, String(err));
    assert.equal(err.status, status);
    assert.equal(err.code, code);
    return true;
  });
}

test('quests offer, pick and complete on a day write', async () => {
  const ctx = await makeCtx();
  const list = await getQuests(ctx);
  assert.equal(list.enabled, true);
  assert.equal(list.asOf, '2026-12-04');
  assert.ok(list.offers.length >= 1);
  assert.equal(list.active.length, 0);
  const offered = list.offers.find((o) => o.cadence === 'daily');
  assert.ok(offered);

  const picked = await pickQuest(ctx, offered.templateKey);
  assert.equal(picked.status, 'active');
  const again = await pickQuest(ctx, offered.templateKey);
  assert.equal(again.id, picked.id);
  const afterPick = await getQuests(ctx);
  assert.ok(
    afterPick.active.some((a) => a.templateKey === offered.templateKey),
  );
  assert.equal(afterPick.picksRemaining.daily, 1);

  const res = await patchDayItems(
    ctx,
    '2026-12-04',
    itemsFor(offered.templateKey),
    {
      quests: questHook,
    },
  );
  assert.ok(
    res.questsCompleted.includes(offered.templateKey),
    JSON.stringify(res),
  );
  assert.ok(res.xpDelta > 0);
  const done = await getQuests(ctx);
  assert.ok(done.completed.some((c) => c.templateKey === offered.templateKey));
  assert.ok(done.caps.dailyAwarded > 0);
});

test('a second save the same day keeps the quest XP once', async () => {
  const ctx = await makeCtx();
  const offered = (await getQuests(ctx)).offers.find(
    (o) => o.cadence === 'daily',
  );
  assert.ok(offered);
  await pickQuest(ctx, offered.templateKey);
  await patchDayItems(ctx, '2026-12-04', itemsFor(offered.templateKey), {
    quests: questHook,
  });
  await patchDayItems(ctx, '2026-12-04', { misc: {} }, { quests: questHook });
  const rows = await ctx.db.all<{ n: number }>(
    "SELECT count(*) AS n FROM xp_ledger WHERE source_key LIKE 'quest:%'",
  );
  assert.equal(rows[0]?.n, 1);
});

test('picking an unknown template throws quest_template_not_found (404)', async () => {
  const ctx = await makeCtx();
  await rejectsWith(pickQuest(ctx, 'nope'), 404, 'quest_template_not_found');
});

test('picking a template not offered today throws quest_not_offered (400)', async () => {
  const ctx = await makeCtx();
  const { QUEST_TEMPLATES } = await import('@good-heart/core');
  const offered = new Set(
    (await getQuests(ctx)).offers.map((o) => o.templateKey),
  );
  const notOffered = QUEST_TEMPLATES.find((t) => !offered.has(t.key));
  assert.ok(notOffered);
  await rejectsWith(pickQuest(ctx, notOffered.key), 400, 'quest_not_offered');
});

test('the daily pick limit is enforced', async () => {
  const ctx = await makeCtx();
  const daily = (await getQuests(ctx)).offers.filter(
    (o) => o.cadence === 'daily',
  );
  assert.ok(daily.length >= 3);
  await pickQuest(ctx, daily[0]!.templateKey);
  await pickQuest(ctx, daily[1]!.templateKey);
  await rejectsWith(
    pickQuest(ctx, daily[2]!.templateKey),
    400,
    'quest_pick_limit',
  );
});
