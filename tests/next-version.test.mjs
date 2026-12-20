import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bumpOf, nextVersion } from '../scripts/next-version.mjs';

test('bump comes from the conventional commit type', () => {
  assert.equal(bumpOf('fix(api): handle empty day'), 'patch');
  assert.equal(bumpOf('docs: readme'), 'patch');
  assert.equal(bumpOf('Merge pull request #36 from x/y'), 'patch');
  assert.equal(bumpOf('feat(mobile): badges screen'), 'minor');
  assert.equal(bumpOf('feat!: drop v1 api'), 'major');
  assert.equal(bumpOf('refactor(api)!: rename route'), 'major');
  assert.equal(
    bumpOf('fix: x\n\nBREAKING CHANGE: the old field is gone'),
    'major',
  );
});

test('the biggest bump since the last tag wins', () => {
  assert.equal(nextVersion('v0.2.0', ['fix: a', 'chore: b']), 'v0.2.1');
  assert.equal(nextVersion('v0.2.0', ['fix: a', 'feat: b']), 'v0.3.0');
  assert.equal(nextVersion('v1.4.2', ['feat: a']), 'v1.5.0');
  assert.equal(nextVersion('v1.4.2', ['feat!: a']), 'v2.0.0');
});

test('breaking changes stay a minor bump while on 0.x', () => {
  assert.equal(nextVersion('v0.2.0', ['feat!: a']), 'v0.3.0');
});

test('nothing to release without new commits; v0.0.0 base without tags', () => {
  assert.equal(nextVersion('v0.2.0', []), null);
  assert.equal(nextVersion(null, ['fix: first']), 'v0.0.1');
});
