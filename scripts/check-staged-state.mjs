import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAuthored } from './check-staged-em-dash.mjs';

const isCommitRelevant = (path) =>
  isAuthored(path) || path === 'package-lock.json';

const gitPaths = (args) =>
  execFileSync('git', [...args, '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(isCommitRelevant);

export function checkStagedState() {
  const unstaged = gitPaths(['diff', '--name-only']);
  const untracked = gitPaths(['ls-files', '--others', '--exclude-standard']);
  if (unstaged.length === 0 && untracked.length === 0) return true;

  if (unstaged.length)
    console.error(`Unstaged authored changes: ${unstaged.join(', ')}`);
  if (untracked.length)
    console.error(`Untracked authored files: ${untracked.join(', ')}`);
  console.error(
    'Stage the intended authored files before committing, then review the staged diff.',
  );
  return false;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  if (!checkStagedState()) process.exitCode = 1;
}
