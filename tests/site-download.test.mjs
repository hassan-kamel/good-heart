import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { pickAsset } from '../apps/site/download.js';

const asset = (name, state = 'uploaded') => ({
  name,
  state,
  size: 67901745,
  browser_download_url: `https://github.com/x/y/releases/download/v/${name}`,
});

test('a release whose APK is still building is skipped', () => {
  const releases = [
    { tag_name: 'v0.3.0', assets: [] },
    { tag_name: 'v0.2.2', assets: [asset('qalb-saleem.apk')] },
  ];
  const found = pickAsset(releases, '.apk');
  assert.equal(found.version, 'v0.2.2');
  assert.match(found.url, /qalb-saleem\.apk$/);
  assert.equal(found.megabytes, 68);
});

test('the renamed files are found too, each by its own type', () => {
  const releases = [
    {
      tag_name: 'v0.3.0',
      assets: [asset('soft-heart-unsigned.ipa'), asset('soft-heart.apk')],
    },
  ];
  assert.match(pickAsset(releases, '.apk').url, /soft-heart\.apk$/);
  assert.match(pickAsset(releases, '.ipa').url, /soft-heart-unsigned\.ipa$/);
});

test('drafts, prereleases and unfinished uploads are never offered', () => {
  const releases = [
    { tag_name: 'v3', draft: true, assets: [asset('a.apk')] },
    { tag_name: 'v2', prerelease: true, assets: [asset('a.apk')] },
    { tag_name: 'v1', assets: [asset('a.apk', 'starter')] },
  ];
  assert.equal(pickAsset(releases, '.apk'), null);
});

test('without the script, every download link opens the releases page', () => {
  const html = readFileSync(
    new URL('../apps/site/index.html', import.meta.url),
    'utf8',
  );
  const links = html.match(/<a\b[^>]*data-asset="[^"]+"[^>]*>/g) ?? [];
  assert.equal(links.length, 4);
  for (const link of links)
    assert.match(
      link,
      /href="https:\/\/github\.com\/hassan-kamel\/soft-heart\/releases\/latest"/,
    );
});
