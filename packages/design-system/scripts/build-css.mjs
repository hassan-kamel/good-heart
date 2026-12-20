import { writeFileSync } from 'node:fs';
import {
  colors,
  elevation,
  fonts,
  grid,
  lineHeight,
  motion,
  radius,
  size,
  space,
  typeScale,
} from '../dist/index.js';

const declarations = [];
const kebab = (name) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

function add(group, values, unit = '') {
  for (const [name, value] of Object.entries(values)) {
    const suffix = group === 'motion' && name === 'easing' ? '' : unit;
    declarations.push(`  --sidq-${group}-${kebab(name)}: ${value}${suffix};`);
  }
}

add('color', colors);
add('type', typeScale, 'px');
add('line', lineHeight);
add('space', space, 'px');
add('radius', radius, 'px');
add('size', size, 'px');
add('grid', grid, 'px');
add('elevation', elevation);
add('motion', motion, 'ms');

for (const [role, family] of Object.entries(fonts)) {
  declarations.push(
    `  --sidq-font-${role}: "${family}", "Geeza Pro", "Damascus", "Al Nile", sans-serif;`,
  );
}

writeFileSync(
  new URL('../dist/tokens.css', import.meta.url),
  `/* Generated from @good-heart/design-system; do not edit. */\n:root {\n${declarations.join('\n')}\n}\n`,
);
