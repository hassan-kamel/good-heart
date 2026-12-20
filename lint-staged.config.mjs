const sourceChecks = ['eslint --fix', 'prettier --write'];

export default {
  'apps/**/*.{ts,tsx,js,mjs,cjs}': sourceChecks,
  'packages/**/*.{ts,tsx,js,mjs,cjs}': sourceChecks,
  'tests/**/*.{ts,tsx,js,mjs,cjs}': sourceChecks,
  'scripts/**/*.{ts,tsx,js,mjs,cjs}': sourceChecks,
  'apps/**/*.{json,css,yml,yaml}': ['prettier --write'],
  'packages/**/*.{json,css,yml,yaml}': ['prettier --write'],
  'tests/**/*.{json,yml,yaml}': ['prettier --write'],
  'scripts/**/*.{json,yml,yaml}': ['prettier --write'],
  '.github/workflows/*.{yml,yaml}': ['prettier --write'],
  './README.md': ['prettier --write'],
  './AGENTS.md': ['prettier --write'],
  './CONTRIBUTING.md': ['prettier --write'],
  './package.json': ['prettier --write'],
  './turbo.json': ['prettier --write'],
  './.prettierrc.json': ['prettier --write'],
  './eslint.config.mjs': ['prettier --write'],
  './lint-staged.config.mjs': ['prettier --write'],
  './commitlint.config.mjs': ['prettier --write'],
};
