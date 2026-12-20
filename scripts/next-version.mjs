#!/usr/bin/env node
/**
 * Next release version from the conventional commits since the last `v*`
 * tag. Used by .github/workflows/release.yml after every green merge to main.
 *
 *   node scripts/next-version.mjs [ref]
 *
 * Prints `vX.Y.Z`, or nothing when `ref` (default HEAD) is already tagged or
 * has no commits since the last tag. With GITHUB_OUTPUT set it also writes
 * `version=` and `previous=` for the workflow.
 *
 * Bumps:
 * - a breaking change (`type!:` or a `BREAKING CHANGE:` footer): major
 *   (minor while still on 0.x, so 0.x stays pre-release),
 * - any `feat`: minor,
 * - anything else (fix, perf, docs, chore, a merge commit): patch.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

/** @param {string} tag */
export function parseVersion(tag) {
  const m = TAG.exec(tag);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

/**
 * @param {string} message full commit message (subject, blank line, body)
 * @returns {'major' | 'minor' | 'patch'}
 */
export function bumpOf(message) {
  const [subject = ''] = message.split('\n');
  if (/^[a-z]+(\([^)]*\))?!:/.test(subject)) return 'major';
  if (/^BREAKING[ -]CHANGE:/m.test(message)) return 'major';
  if (/^feat(\([^)]*\))?:/.test(subject)) return 'minor';
  return 'patch';
}

const RANK = { patch: 0, minor: 1, major: 2 };

/**
 * @param {string | null} previous last tag, e.g. `v0.2.0`; null for none
 * @param {readonly string[]} messages commit messages since that tag
 * @returns {string | null} next tag, or null when there is nothing to release
 */
export function nextVersion(previous, messages) {
  if (messages.length === 0) return null;
  const current = (previous && parseVersion(previous)) ?? {
    major: 0,
    minor: 0,
    patch: 0,
  };
  let bump = /** @type {'major' | 'minor' | 'patch'} */ ('patch');
  for (const m of messages) {
    const b = bumpOf(m);
    if (RANK[b] > RANK[bump]) bump = b;
  }
  if (bump === 'major' && current.major === 0) bump = 'minor';
  const { major, minor, patch } = current;
  if (bump === 'major') return `v${major + 1}.0.0`;
  if (bump === 'minor') return `v${major}.${minor + 1}.0`;
  return `v${major}.${minor}.${patch + 1}`;
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

/** Highest `vX.Y.Z` tag reachable from `ref`, or null. */
function lastTag(ref) {
  const tags = git('tag', '--merged', ref, '--list', 'v*')
    .split('\n')
    .filter((t) => parseVersion(t));
  tags.sort((a, b) => {
    const x = parseVersion(a);
    const y = parseVersion(b);
    return x.major - y.major || x.minor - y.minor || x.patch - y.patch;
  });
  return tags.at(-1) ?? null;
}

function main() {
  const ref = process.argv[2] ?? 'HEAD';
  const previous = lastTag(ref);
  const range = previous ? `${previous}..${ref}` : ref;
  const raw = git('log', '--format=%B%x00', range);
  const messages = raw
    .split('\0')
    .map((m) => m.trim())
    .filter(Boolean);
  const next = nextVersion(previous, messages);
  if (next) console.log(next);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `version=${next ?? ''}\nprevious=${previous ?? ''}\n`,
    );
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
