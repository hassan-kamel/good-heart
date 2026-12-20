import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dash = String.fromCodePoint(0x2014);

export function isAuthored(path) {
  if (/^(docs|plans)\/diagrams\//.test(path)) return false;
  return (
    /^(apps|packages|plans|specs|tests|scripts|docs)\/.*\.(md|ts|tsx|js|mjs|cjs|json|css|yml|yaml)$/.test(
      path,
    ) ||
    /^(README\.md|AGENTS\.md|package\.json|turbo\.json|eslint\.config\.mjs|lint-staged\.config\.mjs|commitlint\.config\.mjs|\.prettierrc\.json|\.prettierignore|\.env\.example|\.editorconfig|\.nvmrc|\.gitignore)$/.test(
      path,
    ) ||
    /^\.husky\/(?:pre-commit|commit-msg|install\.mjs)$/.test(path) ||
    /^\.github\/workflows\/.*\.ya?ml$/.test(path) ||
    /^\.opencodereview\/.*\.json$/.test(path)
  );
}

export function addedEmDashLines(diff) {
  const matches = [];
  let inHunk = false;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) inHunk = false;
    else if (line.startsWith('@@')) inHunk = true;
    else if (inHunk && line.startsWith('+') && line.includes(dash))
      matches.push(line.slice(1));
  }
  return matches;
}

function gitNames(args) {
  return execFileSync('git', [...args, '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(isAuthored);
}

function runStaged() {
  for (const path of gitNames([
    'diff',
    '--cached',
    '--name-only',
    '--diff-filter=ACMR',
  ])) {
    const diff = execFileSync(
      'git',
      ['diff', '--cached', '--no-ext-diff', '--unified=0', '--', path],
      {
        encoding: 'utf8',
      },
    );
    for (const line of addedEmDashLines(diff)) {
      console.error(`${path}: new line contains an em dash: ${line}`);
      process.exitCode = 1;
    }
  }
}

function runAll() {
  const paths = new Set(
    gitNames(['ls-files', '--cached', '--others', '--exclude-standard']),
  );
  for (const path of paths) {
    const lines = readFileSync(path, 'utf8').split('\n');
    for (const [index, line] of lines.entries()) {
      if (line.includes(dash)) {
        console.error(`${path}:${index + 1}: contains an em dash`);
        process.exitCode = 1;
      }
    }
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  if (process.argv.includes('--all')) runAll();
  else runStaged();
}
