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

test('eye HUD toggles a focused open-roof interior view', () => {
  const eyeButton = indexHtml.match(/<button id="btn-roof-mode"[\s\S]*?<\/button>/)?.[0] || '';
  assert.match(eyeButton, /aria-pressed="false"/);
  assert.match(eyeButton, /Lihat Kos/);
  const eyeButtonOffset = indexHtml.indexOf('id="btn-roof-mode"');
  const hiddenControlsOffset = indexHtml.lastIndexOf('class="hidden hud-pill', eyeButtonOffset);
  const visibleHudOffset = indexHtml.lastIndexOf('class="hud-pill rounded-2xl p-1 flex items-center gap-0.5"', eyeButtonOffset);
  assert.ok(visibleHudOffset > hiddenControlsOffset, 'eye control must be in the visible block-selection HUD');
  assert.match(indexHtml, /state\.roofMode = 'hide'/);
  assert.match(indexHtml, /focusBlock\(state\.selectedBlockId, false\)/);
  assert.match(indexHtml, /targetOp = state\.roofMode === 'solid' \? 1\.0 : state\.roofMode === 'hide' \? 0\.0/);
  assert.match(indexHtml, /showingInterior \? '👁️ Tutup Atap' : '👁️ Lihat Kos'/);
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
