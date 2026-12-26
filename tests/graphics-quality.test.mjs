import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getTargetRenderPixelRatio, ULTRA_RENDER_LONG_EDGE } from '../src/features/rendering/graphics-quality.mjs';

const renderer = await readFile(new URL('../src/game/sections/world/renderer-and-materials.js', import.meta.url), 'utf8');
const animation = await readFile(new URL('../src/game/sections/runtime/animation-loop.js', import.meta.url), 'utf8');
const settings = await readFile(new URL('../src/game/sections/features/menu-and-save.js', import.meta.url), 'utf8');

test('Ultra High targets a sharp 2K long edge on mobile and desktop viewports', () => {
  const mobileDpr = getTargetRenderPixelRatio('ultra', {
    devicePixelRatio: 3,
    width: 412,
    height: 915,
    compact: true
  });
  const desktopDpr = getTargetRenderPixelRatio('ultra', {
    devicePixelRatio: 1,
    width: 1920,
    height: 1080,
    compact: false
  });
  assert.ok(Math.abs(Math.max(412, 915) * mobileDpr - ULTRA_RENDER_LONG_EDGE) < 1);
  assert.ok(Math.abs(Math.max(1920, 1080) * desktopDpr - ULTRA_RENDER_LONG_EDGE) < 1);
  assert.equal(getTargetRenderPixelRatio('med', { devicePixelRatio: 3, width: 412, height: 915, compact: true }), 1);
});

test('Ultra High keeps its 2K render ratio and full mobile shadow map when FPS varies', () => {
  assert.match(renderer, /getTargetRenderPixelRatio\(level, \{/);
  assert.match(animation, /if \(graphicsQuality === 'ultra'\) \{\s*nextDpr = maxDpr;/);
  assert.match(settings, /const targetShadowSize = \(level === 'low' \|\| level === 'med'\)/);
});
