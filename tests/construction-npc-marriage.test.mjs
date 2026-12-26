import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGameSource } from './load-game-source.mjs';

test('block construction spawns 3 workers with a progressive 3D build rig and cleans up on finish', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /function getBlockBuildProgress\(block\)/);
  assert.match(source, /function getBlockBuildStageLabel\(progress = 0\)/);
  assert.match(source, /Galian & Pondasi/);
  assert.match(source, /Pasang Bata & Kolom/);
  assert.match(source, /Plester & Rangka Atap/);
  assert.match(source, /Pasang Atap & Finishing/);
  assert.match(source, /function buildBlockConstructionRig\(block\)/);
  assert.match(source, /function spawnBlockConstructionCrew\(block\)/);
  assert.match(source, /function updateBlockConstructionVisuals\(block, realDt, tSec = 0\)/);
  assert.match(source, /function removeBlockConstructionRig\(block\)/);
  assert.match(source, /if \(npc\.isConstructionWorker\) return false;/);
  assert.match(source, /updateBlockConstructionVisuals\(b, realDt, tSec\);/);
  assert.match(source, /if \(validConstruction\) ensureBlockConstructionVisuals\(b\);\s*else removeBlockConstructionRig\(b\);/);
  assert.match(source, /function finishBuildBlock\(b\) \{\s*removeBlockConstructionRig\(b\);/);
  assert.match(source, /👷 3 Tukang • \$\{stageLabel\}/);
});

test('pedestrian, tenant, and vehicle bug fixes guard against deadlocks, stuck states, and door jitter', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /const moveSpeed = moved \/ Math\.max\(dt, 0\.001\);/);
  assert.match(source, /if \(isNonTenantNpc\(v\)\) clampNonTenantOutsideKos\(v\.mesh\.position, 0\.72\);[\s\S]{0,900}v\.lastPos\.copy\(v\.mesh\.position\);/);
  assert.match(source, /if \(npc\.slametGoingHome !== goingHome\) \{\s*animateHuman\(npc, dt\);\s*return;\s*\}/);
  assert.match(source, /rm\.cleanerNpcId = t\.id;/);
  assert.match(source, /const horizTrashDist = Math\.hypot\(t\.mesh\.position\.x - trashCenter\.x, t\.mesh\.position\.z - trashCenter\.z\);/);
  assert.match(source, /rm\.doorOpen = nearDoor\(rm\.tenant\)\s*\|\|\s*nearDoor\(rm\.coTenant\)\s*\|\|\s*nearDoor\(rm\.guestNpc\)/);
  assert.match(source, /if \(dot < -0\.5\) return nextGap < 1\.15;/);
  assert.match(source, /if \(state\.trashTruckMesh\) \{[\s\S]{0,200}tp\.z > 13\.5 && tp\.z < 20\.5/);
  assert.match(source, /if \(mover\.z >= PORTAL_Z \+ 4\.5\)/);
  assert.match(source, /const partnerOffset = t\.isCohabitant && rm\.tenant && rm\.coTenant === t \? 0\.38 : 0;/);
});

test('married cohabitation adds a 25% rent surcharge and lets tenants accept or decline', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /const COHABIT_RENT_SURCHARGE_RATE = 0\.25;/);
  assert.match(source, /function calculateCohabitRentUpdate\(currentRent = 0\)/);
  assert.match(source, /const tenantAgreed = Math\.random\(\) < agreeChance;/);
  assert.match(source, /romance\.cohabitAgreed = tenantAgreed;/);
  assert.match(source, /hostRoom\.cohabitBaseRent = rentUpdate\.baseRent;/);
  assert.match(source, /hostRoom\.cohabitSurcharge = rentUpdate\.surcharge;/);
  assert.match(source, /hostRoom\.rentPrice = rentUpdate\.newRent;/);
  assert.match(source, /tidak setuju dengan tambahan \+25% sewa/);
  assert.match(source, /Izinkan \(\+25%\)/);
  assert.match(source, /cohabitBaseRent: Math\.max\(0, Math\.round\(Number\(rm\.cohabitBaseRent\) \|\| 0\)\)/);
  assert.match(source, /cohabitSurcharge: Math\.max\(0, Math\.round\(Number\(rm\.cohabitSurcharge\) \|\| 0\)\)/);
  assert.match(source, /if \(rm\.cohabitSurcharge > 0\) \{\s*rm\.rentPrice = Math\.max\(rm\.baseRent,/);
});
