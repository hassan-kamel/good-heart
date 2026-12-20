import { spawnSync } from 'node:child_process';

// Skip hooks in CI or when explicitly disabled. A local npm config may set
// NODE_ENV=production even when dev dependencies were included in the install.
if (process.env.CI === 'true' || process.env.HUSKY === '0') {
  process.exit(0);
}

try {
  const husky = (await import('husky')).default;
  const result = husky();
  if (result) console.log(result);
} catch (error) {
  if (
    process.env.NODE_ENV === 'production' &&
    error?.code === 'ERR_MODULE_NOT_FOUND' &&
    error.message.includes("Cannot find package 'husky'")
  ) {
    // A production-only reinstall leaves the old hook path behind. Remove
    // only our own setting, never a developer's custom hooks directory.
    const current = spawnSync(
      'git',
      ['config', '--local', '--get', 'core.hooksPath'],
      {
        encoding: 'utf8',
      },
    );
    if (current.status === 0 && current.stdout.trim() === '.husky/_') {
      const unset = spawnSync(
        'git',
        ['config', '--local', '--unset', 'core.hooksPath'],
        {
          encoding: 'utf8',
        },
      );
      if (unset.status !== 0) {
        throw new Error(`Could not remove stale Husky hooks: ${unset.stderr}`, {
          cause: error,
        });
      }
    }
    process.exit(0);
  }
  throw error;
}
