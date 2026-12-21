import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bumpOf, nextVersion } from '../scripts/next-version.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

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

const workflow = (name) =>
  readFileSync(join(root, '.github/workflows', name), 'utf8');

test('CI verifies every push and pull request without a database', () => {
  const ci = workflow('ci.yml');
  assert.match(ci, /^name: CI$/m);
  assert.match(ci, /run: npm ci --include=dev/);
  assert.match(ci, /run: npm run verify/);
  assert.doesNotMatch(ci, /postgres/i);
  assert.match(workflow('commitlint.yml'), /npx --no -- commitlint/);
});

test('release workflow runs after green CI on main and dispatches both builds', () => {
  const wf = workflow('release.yml');
  assert.match(wf, /workflow_run:/);
  assert.match(wf, /workflows: \['CI'\]/);
  assert.match(wf, /conclusion == 'success'/);
  assert.match(wf, /event == 'push'/);
  assert.match(wf, /head_branch == 'main'/);
  assert.match(wf, /scripts\/next-version\.mjs/);
  assert.match(wf, /gh workflow run android-release\.yml/);
  assert.match(wf, /gh workflow run ios-release\.yml/);
  assert.match(wf, /cancel-in-progress: false/);
  assert.match(
    wf,
    /BASE="\$\{GITHUB_SERVER_URL\}\/\$\{GITHUB_REPOSITORY\}\/releases\/download\/\$\{VERSION\}"/,
  );
  assert.match(wf, /\$\{BASE\}\/qalb-saleem\.apk/);
  assert.match(wf, /\$\{BASE\}\/qalb-saleem-unsigned\.ipa/);
  assert.match(wf, /--notes "\$NOTES" --generate-notes/);
  assert.doesNotMatch(wf, /onrender|API_URL|DASHBOARD/);
});

test('the APK is signed fail-closed and uploaded under the app name', () => {
  const apk = workflow('android-release.yml');
  assert.match(apk, /\/tmp\/good-heart-upload\.jks/);
  assert.match(
    apk,
    /gh release upload "\$TAG" \/tmp\/qalb-saleem\.apk --clobber/,
  );
  assert.match(apk, /ANDROID_KEYSTORE_BASE64/);
  assert.doesNotMatch(apk, /EXPO_PUBLIC_API_URL|softprops\/action-gh-release/);
});

test('the iOS build ships an unsigned IPA from a release archive', () => {
  const ios = workflow('ios-release.yml');
  assert.match(ios, /runs-on: macos-latest/);
  assert.match(ios, /workflow_dispatch:/);
  assert.match(ios, /expo prebuild --platform ios/);
  assert.match(ios, /pod install/);
  assert.match(
    ios,
    /-configuration Release -sdk iphoneos CODE_SIGNING_ALLOWED=NO archive/,
  );
  assert.match(ios, /qalb-saleem-unsigned\.ipa/);
  assert.match(
    ios,
    /gh release upload "\$TAG" .*qalb-saleem-unsigned\.ipa --clobber/,
  );
});
