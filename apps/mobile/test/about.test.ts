import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ABOUT_LINKS } from '../lib/about-links';
import { catalogAr } from '../lib/i18n/catalog-ar';
import { catalogEn } from '../lib/i18n/catalog-en';

const url = (path: string) => new URL(`../${path}`, import.meta.url);
const src = (path: string) => readFileSync(url(path), 'utf8');

test('profile opens the about screen, which is not a tab', () => {
  assert.ok(existsSync(url('app/(app)/about.tsx')));
  assert.match(
    src('app/(app)/profile.tsx'),
    /router\.push\('\/\(app\)\/about'\)/,
  );
  const hidden = /const HIDDEN = \[([^\]]*)\]/.exec(
    src('app/(app)/_layout.tsx'),
  );
  assert.match(hidden?.[1] ?? '', /'about'/);
});

test('the about screen shows the installed version, not a typed-in one', () => {
  const screen = src('app/(app)/about.tsx');
  assert.match(screen, /Constants\.expoConfig\?\.version/);
  assert.equal(catalogEn.aboutVersion('0.5.0'), 'Version 0.5.0');
  assert.equal(catalogAr.aboutVersion('0.5.0'), 'الإصدار 0.5.0');
});

test('every about link goes to the project and has a label in both languages', () => {
  assert.deepEqual(
    ABOUT_LINKS.map((l) => l.key),
    ['website', 'source', 'issues', 'license'],
  );
  for (const { key, url: link } of ABOUT_LINKS) {
    assert.match(
      link,
      /^https:\/\/(github\.com\/hassan-kamel\/|hassan-kamel\.github\.io\/)soft-heart(\/|$)/,
    );
    assert.ok(catalogAr.aboutLinks[key], `ar ${key}`);
    assert.ok(catalogEn.aboutLinks[key], `en ${key}`);
  }
});

test('back from the about screen returns to profile', () => {
  // router.back() in this tab layout goes to Today, not the screen before.
  const screen = src('app/(app)/about.tsx');
  assert.match(
    screen,
    /onBack=\{\(\) => router\.navigate\('\/\(app\)\/profile'\)\}/,
  );
  assert.doesNotMatch(screen, /router\.back\(/);
});
