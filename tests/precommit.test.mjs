import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');

test('install enables a pre-commit hook and reuses the CI verification script', () => {
  const { scripts } = JSON.parse(read('package.json'));
  assert.equal(scripts.prepare, 'node .husky/install.mjs');
  assert.equal(
    scripts.precommit,
    'lint-staged && node scripts/check-staged-state.mjs && node scripts/check-staged-em-dash.mjs && npm run verify',
  );
  assert.equal(
    scripts.verify,
    'node scripts/check-staged-em-dash.mjs --all && npm run format:check && npm run lint && npm run typecheck && npm run test && npm run build && npm run expo:check',
  );
  assert.match(scripts['format:check'], /README\.md/);
  assert.match(scripts['format:check'], /AGENTS\.md/);
  assert.match(scripts['format:check'], /CONTRIBUTING\.md/);
  assert.match(scripts['format:check'], /eslint\.config\.mjs/);
  assert.match(scripts['format:check'], /commitlint\.config\.mjs/);
  assert.match(scripts['format:check'], /\.prettierrc\.json/);
  assert.match(scripts.format, /--no-error-on-unmatched-pattern/);
  assert.match(scripts['format:check'], /--no-error-on-unmatched-pattern/);
  assert.equal(scripts.commitlint, 'commitlint --edit');
  assert.match(read('.husky/pre-commit'), /^npm run precommit\s*$/);
  assert.match(
    read('.husky/commit-msg'),
    /^npx --no -- commitlint --edit "\$1"\s*$/,
  );
});

test('prepare installs hooks with dev dependencies even if NODE_ENV is production', () => {
  const scratch = join(homedir(), 'hermes', 'tmp');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'good-heart-husky-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir });
    const result = spawnSync(
      process.execPath,
      [join(root, '.husky/install.mjs')],
      {
        cwd: dir,
        encoding: 'utf8',
        env: { ...process.env, NODE_ENV: 'production', CI: '', HUSKY: '' },
      },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      execFileSync('git', ['config', '--get', 'core.hooksPath'], {
        cwd: dir,
        encoding: 'utf8',
      }).trim(),
      '.husky/_',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('staged commands cover authored files but not reference designs', async () => {
  const { default: config } = await import('../lint-staged.config.mjs');
  const patterns = Object.keys(config);
  assert.ok(patterns.some((pattern) => pattern.startsWith('apps/')));
  assert.ok(patterns.some((pattern) => pattern.startsWith('packages/')));
  assert.ok(patterns.some((pattern) => pattern.startsWith('tests/')));
  assert.ok(patterns.some((pattern) => pattern.startsWith('.github/')));
  assert.deepEqual(config['apps/**/*.{ts,tsx,js,mjs,cjs}'], [
    'eslint --fix',
    'prettier --write',
  ]);
  assert.deepEqual(config['tests/**/*.{ts,tsx,js,mjs,cjs}'], [
    'eslint --fix',
    'prettier --write',
  ]);
  assert.deepEqual(config['scripts/**/*.{json,yml,yaml}'], [
    'prettier --write',
  ]);
  assert.deepEqual(config['packages/**/*.{json,css,yml,yaml}'], [
    'prettier --write',
  ]);
  for (const file of [
    'README.md',
    'AGENTS.md',
    'package.json',
    'turbo.json',
    'eslint.config.mjs',
    'lint-staged.config.mjs',
    'commitlint.config.mjs',
  ]) {
    assert.deepEqual(config[`./${file}`], ['prettier --write']);
    assert.equal(config[file], undefined);
  }
  assert.equal(config['.opencodereview/**/*.json'], undefined);
  assert.ok(
    patterns.every((pattern) => !pattern.includes('OpenDesign-HandOff')),
  );
  assert.ok(patterns.every((pattern) => !pattern.includes('design v2')));
});

test('lint-staged formats the root README without changing reference designs', () => {
  const scratch = join(homedir(), 'hermes', 'tmp');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'good-heart-root-glob-'));
  try {
    const reference = join(dir, 'design v2', 'README.md');
    const rootReadme = join(dir, 'README.md');
    const initial = '|A|B|\n|---|---|\n|one|two|\n';
    mkdirSync(join(dir, 'design v2'));
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
    writeFileSync(rootReadme, initial);
    writeFileSync(reference, initial);
    execFileSync('git', ['init', '-q'], { cwd: dir });
    execFileSync('git', ['add', 'README.md', 'design v2/README.md'], {
      cwd: dir,
    });
    const result = spawnSync(
      process.execPath,
      [
        join(root, 'node_modules/lint-staged/bin/lint-staged.js'),
        '--config',
        join(root, 'lint-staged.config.mjs'),
      ],
      { cwd: dir, encoding: 'utf8' },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.notEqual(readFileSync(rootReadme, 'utf8'), initial);
    assert.equal(readFileSync(reference, 'utf8'), initial);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('lint-staged formats staged JavaScript across authored directories', () => {
  const scratch = join(homedir(), 'hermes', 'tmp');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'good-heart-staged-js-'));
  try {
    const samples = [
      ['apps/api/src/quality-gate.js', 'export const value={answer:42}\n'],
      ['apps/api/src/quality-gate.mjs', 'export const value={answer:42}\n'],
      ['packages/shared/src/quality-gate.cjs', 'module.exports={answer:42}\n'],
      ['tests/quality-gate.js', 'export const value={answer:42}\n'],
      ['scripts/quality-gate.js', 'export const value={answer:42}\n'],
    ];
    for (const [path, original] of samples) {
      const filename = join(dir, path);
      mkdirSync(join(filename, '..'), { recursive: true });
      writeFileSync(filename, original);
    }
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
    writeFileSync(join(dir, 'eslint.config.mjs'), read('eslint.config.mjs'));
    execFileSync('git', ['init', '-q'], { cwd: dir });
    execFileSync('git', ['add', ...samples.map(([path]) => path)], {
      cwd: dir,
    });
    const result = spawnSync(
      process.execPath,
      [
        join(root, 'node_modules/lint-staged/bin/lint-staged.js'),
        '--config',
        join(root, 'lint-staged.config.mjs'),
      ],
      { cwd: dir, encoding: 'utf8' },
    );
    assert.equal(result.status, 0, result.stderr);
    for (const [path, original] of samples) {
      assert.notEqual(readFileSync(join(dir, path), 'utf8'), original);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('em dash check only rejects added lines in authored source', async () => {
  const { addedEmDashLines, isAuthored } =
    await import('../scripts/check-staged-em-dash.mjs');
  const dash = String.fromCodePoint(0x2014);
  assert.equal(isAuthored('apps/api/src/example.ts'), true);
  assert.equal(isAuthored('scripts/quality-gate.cjs'), true);
  assert.equal(isAuthored('.husky/install.mjs'), true);
  assert.equal(isAuthored('.husky/commit-msg'), true);
  assert.equal(isAuthored('commitlint.config.mjs'), true);
  assert.equal(isAuthored('.opencodereview/rule.json'), true);
  assert.equal(isAuthored('.prettierrc.json'), true);
  assert.equal(isAuthored('plans/01-monorepo-and-tooling.md'), true);
  assert.equal(isAuthored('OpenDesign-HandOff/screens/today.html'), false);
  assert.equal(isAuthored('plans/diagrams/generated.html'), false);
  assert.equal(isAuthored('plans/diagrams/generated.json'), false);
  assert.equal(isAuthored('docs/diagrams/sidq-database-er.spec.json'), false);
  assert.equal(isAuthored('design v2/screens/today.html'), false);
  assert.deepEqual(
    addedEmDashLines(
      `--- a/file.md\n+++ b/file.md\n@@ -1 +1 @@\n-old ${dash} line\n+new line\n`,
    ),
    [],
  );
  assert.deepEqual(
    addedEmDashLines(
      `--- a/file.md\n+++ b/file.md\n@@ -1 +1 @@\n-old line\n+new ${dash} line\n`,
    ),
    [`new ${dash} line`],
  );
});

test('production-only install removes a stale Husky path but preserves custom hooks', () => {
  const scratch = join(homedir(), 'hermes', 'tmp');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'good-heart-production-hooks-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(join(dir, '.husky'));
    writeFileSync(join(dir, '.husky/install.mjs'), read('.husky/install.mjs'));
    execFileSync('git', ['config', 'core.hooksPath', '.husky/_'], { cwd: dir });
    const run = () =>
      spawnSync(process.execPath, [join(dir, '.husky/install.mjs')], {
        cwd: dir,
        encoding: 'utf8',
        env: { ...process.env, NODE_ENV: 'production', CI: '', HUSKY: '' },
      });
    assert.equal(run().status, 0);
    assert.equal(
      spawnSync('git', ['config', '--get', 'core.hooksPath'], { cwd: dir })
        .status,
      1,
    );
    execFileSync('git', ['config', 'core.hooksPath', '.custom-hooks'], {
      cwd: dir,
    });
    assert.equal(run().status, 0);
    assert.equal(
      execFileSync('git', ['config', '--get', 'core.hooksPath'], {
        cwd: dir,
        encoding: 'utf8',
      }).trim(),
      '.custom-hooks',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('staged-state guard rejects unstaged authored changes without touching reference designs', () => {
  const scratch = join(homedir(), 'hermes', 'tmp');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'good-heart-staged-state-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(join(dir, 'specs'), { recursive: true });
    writeFileSync(join(dir, 'specs/check.md'), '# Ready\n');
    execFileSync('git', ['add', 'specs/check.md'], { cwd: dir });
    mkdirSync(join(dir, 'design v2'), { recursive: true });
    writeFileSync(join(dir, 'design v2/README.md'), '# Reference\n');
    const run = () =>
      spawnSync(
        process.execPath,
        [join(root, 'scripts/check-staged-state.mjs')],
        { cwd: dir, encoding: 'utf8' },
      );
    assert.equal(run().status, 0);
    writeFileSync(join(dir, 'package-lock.json'), '{}\n');
    assert.equal(run().status, 1);
    rmSync(join(dir, 'package-lock.json'));
    writeFileSync(join(dir, 'specs/check.md'), '# Unstaged fix\n');
    assert.equal(run().status, 1);
    execFileSync('git', ['add', 'specs/check.md'], { cwd: dir });
    mkdirSync(join(dir, 'apps/api/src'), { recursive: true });
    writeFileSync(join(dir, 'apps/api/src/missing.ts'), 'export {};\n');
    assert.equal(run().status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('all-mode em dash check covers untracked authored files but excludes reference designs', () => {
  const scratch = join(homedir(), 'hermes', 'tmp');
  mkdirSync(scratch, { recursive: true });
  const dir = mkdtempSync(join(scratch, 'good-heart-all-dash-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(join(dir, 'specs'), { recursive: true });
    mkdirSync(join(dir, 'design v2'), { recursive: true });
    const dash = String.fromCodePoint(0x2014);
    writeFileSync(join(dir, 'specs/check.md'), `Bad ${dash} line\n`);
    writeFileSync(join(dir, 'design v2/README.md'), `Reference ${dash} line\n`);
    const run = () =>
      spawnSync(
        process.execPath,
        [join(root, 'scripts/check-staged-em-dash.mjs'), '--all'],
        { cwd: dir, encoding: 'utf8' },
      );
    assert.equal(run().status, 1);
    writeFileSync(join(dir, 'specs/check.md'), 'Good line\n');
    assert.equal(run().status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('ESLint applies recommended rules to MJS tooling', () => {
  const result = spawnSync(
    join(root, 'node_modules/.bin/eslint'),
    ['--print-config', 'tests/precommit.test.mjs'],
    { cwd: root, encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(result.stdout);
  assert.equal(config.rules['no-undef'][0], 2);
});

test('ESLint rejects undefined names in application JavaScript', () => {
  const result = spawnSync(
    join(root, 'node_modules/.bin/eslint'),
    ['--stdin', '--stdin-filename', 'apps/api/src/quality-gate.js'],
    {
      cwd: root,
      encoding: 'utf8',
      input: 'export const value = missingName;\n',
    },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stdout, /no-undef/);
});
