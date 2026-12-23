import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withBackHistory } from '../lib/back-history';

// The router the app's tabs run on, so the rules are tested against it.
const { TabRouter } = createRequire(import.meta.url)(
  'expo-router/build/react-navigation/routers/TabRouter.js',
);

const names = [
  'today',
  'tally',
  'record',
  'history',
  'manual-check',
  'scorecard',
  'badges',
  'credits',
  'profile',
];

/** Opens each screen in turn, then goes back until the app would close. */
function walkBack(...visited: string[]): string[] {
  const original = TabRouter({
    initialRouteName: 'today',
    backBehavior: 'history',
  });
  const router = { ...original, ...withBackHistory(original) };
  const options = {
    routeNames: names,
    routeParamList: {},
    routeGetIdList: {},
  };
  let state = router.getInitialState(options);
  const go = (action: object) =>
    router.getStateForAction(state, action, options);
  for (const name of visited)
    state = go({ type: 'NAVIGATE', payload: { name } });
  const seen: string[] = [];
  for (let next = go({ type: 'GO_BACK' }); next;) {
    state = next;
    seen.push(state.routes[state.index].name);
    next = go({ type: 'GO_BACK' });
  }
  return seen;
}

test('back returns to the screen before, then to Today', () => {
  assert.deepEqual(walkBack('profile', 'credits'), ['profile', 'today']);
  assert.deepEqual(walkBack('profile', 'badges'), ['profile', 'today']);
  assert.deepEqual(walkBack('history', 'scorecard'), ['history', 'today']);
});

test('Today is the root: back from it leaves the app', () => {
  assert.deepEqual(walkBack('profile', 'credits', 'today'), []);
});

test('back from the day card skips a voice entry that is finished', () => {
  assert.deepEqual(walkBack('record', 'tally'), ['record', 'today']);
  assert.deepEqual(walkBack('record', 'tally', 'scorecard'), ['today']);
});

test('the tabs use these rules', () => {
  const layout = readFileSync(
    new URL('../app/(app)/_layout.tsx', import.meta.url),
    'utf8',
  );
  assert.match(layout, /backBehavior="history"/);
  assert.match(layout, /UNSTABLE_router=\{withBackHistory\}/);
});
