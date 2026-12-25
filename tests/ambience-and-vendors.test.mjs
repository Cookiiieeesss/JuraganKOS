import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { loadGameSource } from './load-game-source.mjs';

const { combined: indexHtml } = await loadGameSource();
const staticCopyScript = await readFile(new URL('../scripts/copy-static.mjs', import.meta.url), 'utf8');

test('recorded outdoor ambience is bundled and the generated noise beds are gone', async () => {
  for (const file of ['kampung-birds-water.mp3', 'kampung-night-crickets.mp3']) {
    const info = await stat(new URL(`../sfx/${file}`, import.meta.url));
    assert.ok(info.size > 100_000, `${file} should contain a real recorded audio clip`);
  }

  assert.match(indexHtml, /sfx\/kampung-birds-water\.mp3/);
  assert.match(indexHtml, /sfx\/kampung-night-crickets\.mp3/);
  assert.match(indexHtml, /night \? 0\.035 : 0\.15/);
  assert.match(indexHtml, /night \? 0\.13 : 0/);
  assert.doesNotMatch(indexHtml, /getNoiseBuffer|noiseSource\(|playNoiseBurst/);
  assert.match(staticCopyScript, /kampung-birds-water\.mp3/);
  assert.match(staticCopyScript, /kampung-night-crickets\.mp3/);
});

test('HUD button next to block selectors toggles all room status HUD labels', () => {
  const eyeButton = indexHtml.match(/<button id="btn-roof-mode"[\s\S]*?<\/button>/)?.[0] || '';
  assert.match(eyeButton, /aria-pressed="false"/);
  assert.match(eyeButton, /Semua Kamar/);
  const eyeButtonOffset = indexHtml.indexOf('id="btn-roof-mode"');
  const hiddenControlsOffset = indexHtml.lastIndexOf('class="hidden hud-pill', eyeButtonOffset);
  const visibleHudOffset = indexHtml.lastIndexOf('class="hud-pill rounded-2xl p-1 flex items-center gap-0.5"', eyeButtonOffset);
  assert.ok(visibleHudOffset > hiddenControlsOffset, 'all-room HUD toggle must be in the visible block-selection HUD');
  assert.match(indexHtml, /state\.showAllRoomHud = !state\.showAllRoomHud/);
  assert.match(indexHtml, /state\.showAllRoomHud\s*\?\s*state\.rooms\s*:\s*state\.rooms\.filter/);
  assert.match(indexHtml, /showingAll \? '✓ Semua Kamar' : '👁️ Semua Kamar'/);
});

test('both night food stalls share one tent style and sit on the Kos frontage sidewalk', () => {
  assert.match(indexHtml, /title: 'NASI GORENG'/);
  assert.match(indexHtml, /title: 'PECEL LELE LAMONGAN'/);
  assert.match(indexHtml, /const canopyTexture = makeCanvasTex/);
  assert.match(indexHtml, /createHipRoofMesh\(1\.55, 1\.05, 1\.15, 0\.42, fabric\)/);
  assert.match(indexHtml, /makeVendor\(\{ name: 'Pak Rudi', x: -34/);
  assert.match(indexHtml, /makeVendor\(\{ name: 'Pak Sumarno', x: 39\.5/);
  assert.match(indexHtml, /const open = hour >= 18 \|\| hour < 3\.5/);
  assert.match(indexHtml, /animateHuman\(stall\.vendor, dt\)/);
  assert.match(indexHtml, /updateNightStreetVendors\(realDt\)/);
});
