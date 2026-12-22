#!/usr/bin/env node
/**
 * Stamps the release number into apps/mobile/app.json before a build, so the
 * phone's app info and the About screen show the version that was released.
 *
 *   node scripts/set-app-version.mjs v0.5.0
 *
 * Any ref that is not a `vX.Y.Z` tag (a test build) leaves the file alone.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseVersion } from './next-version.mjs';

const FIELD = /("version":\s*")[^"]*(")/;

/**
 * @param {string} appJson text of app.json
 * @param {string} ref tag or branch name
 * @returns {string}
 */
export function withVersion(appJson, ref) {
  if (!parseVersion(ref)) return appJson;
  if (!FIELD.test(appJson)) throw new Error('app.json has no version');
  return appJson.replace(FIELD, `$1${ref.slice(1)}$2`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const file = new URL('../apps/mobile/app.json', import.meta.url);
  const next = withVersion(readFileSync(file, 'utf8'), process.argv[2] ?? '');
  writeFileSync(file, next);
  console.log(`app version: ${JSON.parse(next).expo.version}`);
}
