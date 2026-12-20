import assert from 'node:assert/strict';
import { test } from 'node:test';

const {
  colors,
  fonts,
  typeScale,
  lineHeight,
  space,
  radius,
  grid,
  elevation,
  motion,
  size,
} = await import('../dist/index.js');

function luminance(hex) {
  const channels = hex.match(/[\da-f]{2}/gi)?.map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  assert.equal(channels?.length, 3, `Expected an opaque hex color: ${hex}`);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

test('functional Design v2 colors use its readable green, not the legacy accent', () => {
  assert.equal(colors?.accent, '#166534');
  assert.equal(colors?.accentBright, '#16A34A');
  assert.equal(colors?.surface, '#FFFFFF');
  assert.equal(colors?.background, '#F8FAFC');
  assert.equal(colors?.negative, '#B91C1C');
  assert.equal(colors?.text, '#111827');
  assert.equal(colors?.textSecondary, '#374151');
  assert.equal(colors?.muted, '#4B5563');
  assert.equal(colors?.border, '#E5E7EB');
  assert.equal(colors?.borderSoft, '#F3F4F6');
  assert.equal(colors?.accentHover, '#14532D');
  assert.equal(colors?.accentSoft, 'rgba(22, 163, 74, 0.12)');
  assert.equal(colors?.positive, colors?.accent);
  assert.equal(colors?.gold, '#4ADE80');
  assert.equal(colors?.focus, 'rgba(22, 163, 74, 0.24)');
  const a = luminance(colors.accent);
  const b = luminance(colors.surface);
  assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5);
});

test('Design v2 typography assigns Arabic UI and display roles consistently', () => {
  assert.equal(fonts?.ui, 'IBM Plex Sans Arabic');
  assert.equal(fonts?.display, 'Beiruti');
  assert.equal(typeScale?.micro, 12);
  assert.equal(typeScale?.caption, 14);
  assert.equal(typeScale?.body, 16);
  assert.equal(typeScale?.control, 14);
  assert.equal(typeScale?.primaryAction, 16);
  assert.equal(typeScale?.section, 18);
  assert.equal(typeScale?.stat, 22);
  assert.equal(typeScale?.title, 26);
  assert.equal(typeScale?.display, 32);
  assert.equal(typeScale?.hero, 52);
  assert.equal(lineHeight?.body, 1.65);
  assert.equal(lineHeight?.heading, 1.3);
});

test('Design v2 geometry, elevation, and motion are reusable semantic values', () => {
  assert.equal(grid?.size, 36);
  assert.deepEqual(space, { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 });
  assert.equal(radius?.card, 16);
  assert.equal(radius?.control, 11);
  assert.equal(radius?.navigation, 22);
  assert.equal(radius?.pill, 999);
  assert.match(elevation?.card ?? '', /^0 1px 2px/);
  assert.equal(motion?.feedback, 180);
  assert.equal(motion?.emphasis, 320);
});

test('Design v2 decorative and state tokens are semantic, not copied into apps', () => {
  assert.equal(colors?.onAccent, '#FFFFFF');
  assert.equal(colors?.gridLine, 'rgba(0, 0, 0, 0.04)');
  assert.equal(colors?.leafBright, '#22C55E');
  assert.equal(colors?.leafPale, '#86EFAC');
  assert.match(colors?.accentBorder ?? '', /^rgba\(22, 163, 74,/);
  assert.match(colors?.goldBorder ?? '', /^rgba\(74, 222, 128,/);
  assert.match(colors?.negativeBorder ?? '', /^rgba\(185, 28, 28,/);
  assert.match(elevation?.raised ?? '', /^0 12px 32px/);
  assert.match(elevation?.mic ?? '', /rgba\(22, 163, 74, 0\.55\)$/);
});

test('Qalb Saleem handoff adds the auth input, leaf and medal tokens', () => {
  assert.equal(radius?.input, 14);
  assert.equal(size?.input, 52);
  assert.equal(elevation?.focusRing, '0 0 0 4px rgba(22, 163, 74, 0.24)');
  assert.equal(colors?.leafDeep, '#15803D');
  assert.equal(colors?.brandBorder, '#BBF7D0');
  assert.equal(colors?.goldInk, '#14532D');
  assert.equal(colors?.silverInk, '#374151');
  assert.equal(colors?.bronzeInk, '#9A3412');
});
