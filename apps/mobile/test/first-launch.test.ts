import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { catalogAr } from '../lib/i18n/catalog-ar';
import { catalogEn } from '../lib/i18n/catalog-en';

const root = fileURLToPath(new URL('../', import.meta.url));

test('a new install opens on today, with no welcome screen', () => {
  assert.equal(existsSync(join(root, 'app/(app)/onboarding.tsx')), false);
  const layout = readFileSync(join(root, 'app/(app)/_layout.tsx'), 'utf8');
  assert.doesNotMatch(layout, /onboarding/);
  for (const file of globSync('{app,components}/**/*.tsx', { cwd: root })) {
    assert.doesNotMatch(
      readFileSync(join(root, file), 'utf8'),
      /onboarded|onboarding/,
      file,
    );
  }
});

test('the first-day hint reads the same in both languages', () => {
  assert.equal(catalogAr.firstDayHint, 'اضغط على كل صلاة بعد أن تصليها.');
  assert.equal(
    catalogEn.firstDayHint,
    "Tap each prayer once you've prayed it.",
  );
});
