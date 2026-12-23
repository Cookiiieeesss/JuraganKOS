import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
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

test('nasi goreng and pecel lele stalls open at night and animate their cooks', () => {
  assert.match(indexHtml, /signText: 'NASI GORENG'/);
  assert.match(indexHtml, /signText: 'PECEL LELE'/);
  assert.match(indexHtml, /const open = hour >= 18 \|\| hour < 3\.5/);
  assert.match(indexHtml, /animateHuman\(stall\.vendor, dt\)/);
  assert.match(indexHtml, /updateNightStreetVendors\(realDt\)/);
});
