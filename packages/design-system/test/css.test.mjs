import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  colors,
  elevation,
  fonts,
  grid,
  lineHeight,
  motion,
  radius,
  space,
  typeScale,
} from '../dist/index.js';

const kebab = (name) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

test('built CSS exposes every authored token under a namespaced variable', () => {
  const css = readFileSync(
    new URL('../dist/tokens.css', import.meta.url),
    'utf8',
  );
  for (const [group, values, unit] of [
    ['color', colors, ''],
    ['type', typeScale, 'px'],
    ['line', lineHeight, ''],
    ['space', space, 'px'],
    ['radius', radius, 'px'],
    ['grid', grid, 'px'],
    ['elevation', elevation, ''],
    ['motion', motion, 'ms'],
  ]) {
    for (const [name, value] of Object.entries(values)) {
      const suffix = group === 'motion' && name === 'easing' ? '' : unit;
      assert.ok(
        css.includes(`--sidq-${group}-${kebab(name)}: ${value}${suffix};`),
        `Missing ${group}.${name}`,
      );
    }
  }
  for (const [name, value] of Object.entries(fonts)) {
    assert.ok(css.includes(`--sidq-font-${name}: "${value}"`));
  }
  assert.ok(
    css.startsWith(
      '/* Generated from @good-heart/design-system; do not edit. */',
    ),
  );
  assert.doesNotMatch(css, /\bbody\s*\{|\bhtml\s*\{|--bg:/);
});
