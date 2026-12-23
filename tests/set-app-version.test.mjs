import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withVersion } from '../scripts/set-app-version.mjs';

const app =
  '{\n  "expo": {\n    "name": "x",\n    "version": "0.0.1"\n  }\n}\n';

test('a release tag becomes the app version, nothing else changes', () => {
  assert.equal(withVersion(app, 'v0.5.0'), app.replace('0.0.1', '0.5.0'));
});

test('a branch or malformed tag leaves the version alone', () => {
  for (const ref of ['main', 'feat/v1.0.0', 'v1.0', 'v1.0.0-rc.1', ''])
    assert.equal(withVersion(app, ref), app);
});

test('both builds stamp the version before generating the native project', () => {
  for (const name of ['android-release.yml', 'ios-release.yml']) {
    const wf = readFileSync(
      new URL(`../.github/workflows/${name}`, import.meta.url),
      'utf8',
    );
    const stamp = wf.indexOf(
      'node scripts/set-app-version.mjs "$GITHUB_REF_NAME"',
    );
    assert.ok(stamp > 0, `${name} stamps the version`);
    assert.ok(
      stamp < wf.indexOf('npx expo prebuild'),
      `${name} stamps it first`,
    );
  }
});
