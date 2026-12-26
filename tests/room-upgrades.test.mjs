import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ROOM_UPGRADE_LEVEL,
  ROOM_UPGRADE_LEVEL_DEFS,
  getRoomAssetLevel,
  getRoomUpgradeTier,
  getNextRoomUpgradeTier,
  getRoomAssetComfortPoints,
  getRoomAssetSatisfactionBonus
} from '../src/features/upgrades/room-upgrades.mjs';
import { loadGameSource } from './load-game-source.mjs';

test('room asset level normalization migrates legacy booleans and clamps range 0..3', () => {
  assert.equal(MAX_ROOM_UPGRADE_LEVEL, 3);
  assert.equal(getRoomAssetLevel(false), 0);
  assert.equal(getRoomAssetLevel(true), 1);
  assert.equal(getRoomAssetLevel(undefined), 0);
  assert.equal(getRoomAssetLevel(null), 0);
  assert.equal(getRoomAssetLevel(Number.NaN), 0);
  assert.equal(getRoomAssetLevel(-2), 0);
  assert.equal(getRoomAssetLevel(1), 1);
  assert.equal(getRoomAssetLevel(2.9), 2);
  assert.equal(getRoomAssetLevel(3), 3);
  assert.equal(getRoomAssetLevel(9), 3);
});

test('all 6 room assets define 3 tiers with strictly increasing costs and gameplay benefits', () => {
  const keys = ['kasur', 'meja', 'ac', 'tv', 'wifi', 'kompor'];
  assert.deepEqual(Object.keys(ROOM_UPGRADE_LEVEL_DEFS), keys);
  for (const key of keys) {
    const tiers = ROOM_UPGRADE_LEVEL_DEFS[key];
    assert.equal(tiers.length, 3);
    for (let i = 0; i < tiers.length; i += 1) {
      assert.equal(tiers[i].level, i + 1);
      assert.ok(tiers[i].label.length > 0);
      assert.ok(tiers[i].detail.length > 0);
      if (i > 0) {
        assert.ok(tiers[i].cost > tiers[i - 1].cost, `${key} cost should escalate at level ${i + 1}`);
        assert.ok(tiers[i].rentAdd > tiers[i - 1].rentAdd, `${key} rentAdd should escalate at level ${i + 1}`);
        assert.ok(tiers[i].comfort > tiers[i - 1].comfort, `${key} comfort should escalate at level ${i + 1}`);
        assert.ok(tiers[i].satisfaction > tiers[i - 1].satisfaction, `${key} satisfaction should escalate at level ${i + 1}`);
      }
    }
    assert.equal(getRoomUpgradeTier(key, 0), null);
    assert.equal(getNextRoomUpgradeTier(key, false)?.level, 1);
    assert.equal(getNextRoomUpgradeTier(key, true)?.level, 2);
    assert.equal(getNextRoomUpgradeTier(key, 2)?.level, 3);
    assert.equal(getNextRoomUpgradeTier(key, 3), null);
  }
});

test('comfort and satisfaction totals scale across upgrade levels', () => {
  const lv0 = { kasur: 0, meja: 0, ac: 0, tv: 0, wifi: 0, kompor: 0 };
  const lv1 = { kasur: 1, meja: 1, ac: 1, tv: 1, wifi: 1, kompor: 1 };
  const lv2 = { kasur: 2, meja: 2, ac: 2, tv: 2, wifi: 2, kompor: 2 };
  const lv3 = { kasur: 3, meja: 3, ac: 3, tv: 3, wifi: 3, kompor: 3 };
  assert.equal(getRoomAssetComfortPoints(lv0), 0);
  assert.equal(getRoomAssetSatisfactionBonus(lv0), 0);
  assert.ok(getRoomAssetComfortPoints(lv1) < getRoomAssetComfortPoints(lv2));
  assert.ok(getRoomAssetComfortPoints(lv2) < getRoomAssetComfortPoints(lv3));
  assert.ok(getRoomAssetSatisfactionBonus(lv1) < getRoomAssetSatisfactionBonus(lv2));
  assert.ok(getRoomAssetSatisfactionBonus(lv2) < getRoomAssetSatisfactionBonus(lv3));
});

test('game source wires 3-level upgrades into visuals, save loading, routines, and KosBank UI', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes("from '/src/features/upgrades/room-upgrades.mjs'"));
  assert.ok(source.includes('upMeshes.applyLevels ='));
  assert.ok(source.includes('const nextTier = getNextRoomUpgradeTier(key, currentLevel);'));
  assert.ok(source.includes('rm.upgradeMeshes.applyLevels(rm.upgrades);'));
  assert.ok(source.includes('Lv ${nextTier.level}'));
  assert.ok(source.includes('getRoomAssetLevel(sr.upgrades[k])'));
  assert.ok(source.includes('getRoomAssetComfortPoints(room.upgrades)'));
  assert.ok(source.includes('getRoomAssetSatisfactionBonus(room.upgrades)'));
  assert.ok(source.includes('Lv ${lv}/${MAX_ROOM_UPGRADE_LEVEL}'));
  assert.ok(source.includes('✓ MAX'));
});

test('rendering and HUD updates include performance optimizations', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('renderer.shadowMap.type = THREE.PCFShadowMap;'));
  assert.ok(source.includes('renderer.shadowMap.autoUpdate = false;'));
  assert.doesNotMatch(source, /Math\.min\(maxTextureSize,\s*4096\)/);
  assert.ok(source.includes('const shadowInterval = isCompactDevice() ? 0.22 : 0.14;'));
  assert.ok(source.includes('shadowTimer >= shadowInterval'));
  assert.ok(source.includes('streetLampLights[i].visible = lampOn;'));
  assert.ok(source.includes('kampungRoadLights[i].visible = kOn;'));
  assert.ok(source.includes('const NIGHT_POINT_LIGHT_BUDGET = 8;'));
  assert.ok(source.includes('const NIGHT_SPOT_LIGHT_BUDGET = 2;'));
  assert.ok(source.includes('selectNearestNightLights(_nightPointLightCandidates, _nightPointLightCandidateScores, NIGHT_POINT_LIGHT_BUDGET);'));
  assert.ok(source.includes('selectNearestNightLights(_nightSpotLightCandidates, _nightSpotLightCandidateScores, NIGHT_SPOT_LIGHT_BUDGET);'));
  assert.ok(source.includes('updateNightLightVisibility(camera);'));
  assert.ok(source.includes('light.visible = false;'));
  assert.ok(source.includes('let _hudLabelMinY = 0;'));
  assert.ok(source.includes('item.el.dataset.lastX !== sxStr || item.el.dataset.lastY !== syStr'));
  assert.ok(source.includes('const activeStreetLightSpots = new Set([-16, -2, 34]);'));
  assert.ok(source.includes('function buildProceduralPbrEnvironment()'));
  assert.ok(source.includes('scene.environment = _pbrEnvRT.texture;'));
  assert.ok(source.includes('sunLight.shadow.radius = 2.6;'));
  assert.ok(source.includes('const _adaptiveGfx = {'));
  assert.ok(source.includes('scene.environmentIntensity = Math.max(0.24'));
  assert.ok(source.includes('kampungWindowMats[i].emissiveIntensity = 0;'));
  assert.ok(source.includes('color: 0x51422d, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.85'));
});
