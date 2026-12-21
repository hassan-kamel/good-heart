import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const allow = JSON.parse(
  readFileSync(join(root, 'test/network-allowlist.json'), 'utf8'),
) as { files: Record<string, string> };

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|js|mjs)$/.test(name) ? [path] : [];
  });
}

const files = ['app', 'lib', 'components'].flatMap((d) =>
  sourceFiles(join(root, d)),
);

const FORBIDDEN: [string, RegExp][] = [
  ['fetch call', /\bfetch\s*\(/],
  ['XMLHttpRequest', /\bXMLHttpRequest\b/],
  ['WebSocket', /\bWebSocket\b/],
  ['better-auth', /better-auth/],
  ['server URL setting', /EXPO_PUBLIC_API_URL/],
  // Native calls the guard would otherwise miss: both ask Apple or Google.
  ['online geocoding', /\b(reverseGeocodeAsync|geocodeAsync)\b/],
];

test('no app source talks to the network', () => {
  const problems: string[] = [];
  for (const file of files) {
    const rel = relative(root, file);
    const text = readFileSync(file, 'utf8');
    for (const [what, pattern] of FORBIDDEN) {
      if (pattern.test(text)) problems.push(`${rel}: ${what}`);
    }
    if (!(rel in allow.files) && /https?:\/\//.test(text)) {
      problems.push(`${rel}: http(s) URL`);
    }
  }
  assert.deepEqual(problems, []);
});

test('no social feature is left outside the copy catalogs', () => {
  const social = /circle|leaderboard|khatmClaim/i;
  const hits = files
    .map((file) => relative(root, file))
    .filter(
      (rel) => /^(app|lib)\//.test(rel) && !rel.startsWith('lib/i18n/catalog'),
    )
    .filter((rel) => {
      // SVG <Circle> shapes are drawings, not the old circles feature.
      const text = readFileSync(join(root, rel), 'utf8').replace(
        /\b(Animated)?Circle\b/g,
        '',
      );
      return social.test(text);
    });
  assert.deepEqual(hits, []);
});
