import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('game HUD stays as one screen-space panel and the menu opens settings directly', () => {
  assert.match(indexHtml, /<header id="hud-top"[^>]*hud-pill/);
  assert.match(indexHtml, /position:\s*fixed;[\s\S]{0,80}transform: translate\(-50%, -100%\)/);
  assert.match(indexHtml, /btn-open-menu[^\n]*Buka Pengaturan/);
  assert.match(indexHtml, /getElementById\('btn-open-menu'\)\?\.addEventListener\('click', openSettingModal\)/);
  assert.doesNotMatch(indexHtml, /#btn-open-menu\s*\{\s*position:\s*fixed/);
});

test('tenant room labels and detail card show a saved satisfaction indicator', () => {
  assert.match(indexHtml, /id="npc-satisfaction-box"/);
  assert.match(indexHtml, /id="npc-card-satisfaction-value"/);
  assert.match(indexHtml, /function getTenantSatisfaction\(room\)/);
  assert.match(indexHtml, /\$\{getTenantSatisfaction\(rm\)\}%/);
  assert.match(indexHtml, /satisfaction: Number\.isFinite\(Number\(rm\.tenant\.satisfaction\)\)/);
  assert.match(indexHtml, /npc\.satisfaction = Number\.isFinite\(Number\(st\.satisfaction\)\)/);
});

test('the blue outline defines a compact map with four side plots and three back districts', () => {
  assert.match(indexHtml, /const KAMPUNG_V_ROADS = \[-73\.2, -48\.2, -23\.2, 25\.2, 50\.2, 75\.2\]/);
  assert.match(indexHtml, /const KAMPUNG_H_ROADS = \[-35\.4, -60\.4, -85\.4, -109\.4\]/);
  assert.match(indexHtml, /const KAMPUNG_MAP_BOUNDS = \{ minX: -75\.8, maxX: 77\.8, minZ: -111\.4, maxZ: 12\.7 \}/);
  assert.match(indexHtml, /const KAMPUNG_ALUN_ALUN = \{ minX: -21\.5, maxX: 23\.5, minZ: -107\.4, maxZ: -87\.4/);
  assert.match(indexHtml, /const stablePlotNum = \+\+sourcePlotIndex/);
  assert.match(indexHtml, /if \(!isInsideKampungMap\(x, z\) \|\| isInsideKampungAlunAlun\(x, z\)\) return/);
  assert.match(indexHtml, /num: stablePlotNum/);
  assert.match(indexHtml, /function buildKampungAlunAlun\(\)/);
  assert.match(indexHtml, /buildKampungAlunAlun\(\)/);
  assert.match(indexHtml, /new THREE\.PlaneGeometry\(154, 124\.1\), MAT\.kampungBase/);
  assert.match(indexHtml, /buildKampungRoadBoundaries\(\)/);
  assert.match(indexHtml, /new THREE\.BoxGeometry\(curbWidth, curbHeight, length\)/);
  assert.match(indexHtml, /MAT\.kanstin/);
  assert.doesNotMatch(indexHtml, /const hGateXs = \[KAMPUNG_MAP_BOUNDS\.minX, KAMPUNG_MAP_BOUNDS\.maxX\]/);
  assert.match(indexHtml, /Frame Kos plus the nearest 3 back plots and 4 side plots per side/);
  assert.match(indexHtml, /return new THREE\.Vector3\(62 \* scale, 92 \* scale, 103 \* scale\)/);
  assert.match(indexHtml, /const getCameraBackstopDistance = \(\) => getResponsiveCamOffset\(\)\.length\(\) \+ 18/);
  assert.match(indexHtml, /controls\.maxDistance = getCameraBackstopDistance\(\)/);
  assert.match(indexHtml, /getResponsiveCamOffset\(\)\.multiplyScalar\(0\.45\)/);
  assert.match(indexHtml, /controls\.maxDistance = getCameraBackstopDistance\(\);\s*renderer\.setSize/);
});
