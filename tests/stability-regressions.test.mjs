import test from 'node:test';
import assert from 'node:assert/strict';
import { createSerialOperationQueue } from '../src/features/save/save-support.mjs';
import { pathCrossesGatePortal, segmentCrossesGatePortal } from '../src/features/traffic/gate-navigation.mjs';
import { createVehicleFootprint, vehicleFootprintIntersectsAabb, vehicleFootprintsOverlap } from '../src/features/traffic/vehicle-collision.mjs';
import { disposeOwnedSceneResources } from '../src/features/rendering/dispose-owned-resources.mjs';
import { isRoomDoorwayTransit } from '../src/features/navigation/doorway-clearance.mjs';
import { loadGameSource } from './load-game-source.mjs';

test('save queue serializes requests and continues after a failed operation', async () => {
  const enqueue = createSerialOperationQueue();
  const events = [];
  let releaseFirst;
  const first = enqueue(async () => {
    events.push('first:start');
    await new Promise((resolve) => { releaseFirst = resolve; });
    events.push('first:end');
    return 'saved';
  });
  const failed = enqueue(async () => {
    events.push('second:start');
    throw new Error('offline');
  });
  const third = enqueue(async () => {
    events.push('third:start');
    return 'latest';
  });

  await Promise.resolve();
  assert.deepEqual(events, ['first:start']);
  releaseFirst();
  assert.equal(await first, 'saved');
  await assert.rejects(failed, /offline/);
  assert.equal(await third, 'latest');
  assert.deepEqual(events, ['first:start', 'first:end', 'second:start', 'third:start']);
});

test('gate checks use the actual segment crossing point within the opening', () => {
  assert.equal(segmentCrossesGatePortal({ x: 15, z: 11.4 }, { x: 15, z: 8.85 }, 9.7, 15, 3.5), true);
  assert.equal(segmentCrossesGatePortal({ x: 0, z: 11.4 }, { x: 25.5, z: 8.85 }, 9.7, 15, 3.5), true);
  assert.equal(segmentCrossesGatePortal({ x: 0, z: 11.4 }, { x: 5, z: 8.85 }, 9.7, 15, 3.5), false);
  assert.equal(segmentCrossesGatePortal({ x: 15, z: 11.4 }, { x: 15, z: 9.7 }, 9.7, 15, 3.5), true);
  assert.equal(segmentCrossesGatePortal({ x: 15, z: 9.7 }, { x: 15, z: 8.85 }, 9.7, 15, 3.5), true);
  assert.equal(segmentCrossesGatePortal({ x: 15, z: 9.7 }, { x: 18, z: 9.7 }, 9.7, 15, 3.5), false);
  assert.equal(pathCrossesGatePortal(
    { x: 7.6, z: 18.25 },
    [{ x: 15, z: 18.25 }, { x: 15, z: 12.6 }, { x: 15, z: 11.4 }, { x: 15, z: 8.85 }],
    9.7,
    15,
    3.5
  ), true);
});

test('only aligned pedestrian steps at a Kos door get the narrow doorway clearance', () => {
  const room = { cx: 2, doorZ: 3 };
  assert.equal(isRoomDoorwayTransit({ x: 1.52, z: 3.7 }, { x: 1.48, z: 2.4 }, [room]), true);
  assert.equal(isRoomDoorwayTransit({ x: 1.32, z: 3.7 }, { x: 1.32, z: 2.4 }, [room]), false);
  assert.equal(isRoomDoorwayTransit({ x: 1.45, z: 4.0 }, { x: 1.45, z: 3.8 }, [room]), false);
});

test('save requests are serialized and portal checks use segment geometry in the game', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /const enqueueSaveOperation = createSerialOperationQueue\(\)/);
  assert.match(source, /isRoomDoorwayTransit\(from, to, state\.rooms\) \? 0\.30 : 0\.34/);
  assert.match(source, /return enqueueSaveOperation\(async \(\) => \{[\s\S]{0,220}const payload = buildSaveData\(\)/);
  assert.match(source, /async function deleteSaveNow\(\)[\s\S]{0,450}return enqueueSaveOperation\(async \(\) => \{/);
  assert.match(source, /if \(requestVersion === saveRequestVersion\)[\s\S]{0,240}state\.cachedSaveData = result\.save \|\| payload/);
  assert.match(source, /segmentCrossesGatePortal\(pos, target, PORTAL_Z, GATE_CENTER_X, 3\.5\)/);
  assert.match(source, /window\.addEventListener\('online',[\s\S]{0,180}state\.cachedSaveNeedsSync/);
  assert.match(source, /disposeOwnedSceneResources\(\[npc\.motoGroup, npc\.mesh\], NPC_SHARED_MATERIALS(?:, NPC_SHARED_GEOMETRIES)?\)/);
  assert.match(source, /const overlapsOtherVehicle = \(position, yaw, halfLength, halfWidth\)/);
  assert.match(source, /for \(const npc of state\.npcs \|\| \[\]\)[\s\S]{0,180}npc\.motoGroup/);
});

test('vehicle collision includes the full rotated vehicle footprint', () => {
  const eastbound = createVehicleFootprint(0, 0, Math.PI / 2);
  assert.equal(vehicleFootprintIntersectsAabb(eastbound, { minX: 1.0, maxX: 1.15, minZ: -0.2, maxZ: 0.2 }, 0.05), true);
  assert.equal(vehicleFootprintIntersectsAabb(eastbound, { minX: 0.2, maxX: 0.35, minZ: 1.4, maxZ: 1.6 }, 0.05), false);

  const crossingVehicle = createVehicleFootprint(0.7, 0, 0);
  assert.equal(vehicleFootprintsOverlap(eastbound, crossingVehicle, 0.05), true);
  const clearVehicle = createVehicleFootprint(2.0, 0, 0);
  assert.equal(vehicleFootprintsOverlap(eastbound, clearVehicle, 0.05), false);

  const car = createVehicleFootprint(0, 0, Math.PI / 2, 2.2, 0.90);
  const motoNearCar = createVehicleFootprint(3.2, 0, Math.PI / 2, 1.2, 0.58);
  const motoClearOfCar = createVehicleFootprint(3.7, 0, Math.PI / 2, 1.2, 0.58);
  assert.equal(vehicleFootprintsOverlap(car, motoNearCar, 0.08), true);
  assert.equal(vehicleFootprintsOverlap(car, motoClearOfCar, 0.08), false);
});

test('NPC cleanup disposes owned GPU resources but keeps shared scene materials alive', () => {
  let geometryDisposals = 0;
  let ownedMaterialDisposals = 0;
  let sharedMaterialDisposals = 0;
  let textureDisposals = 0;
  const ownedMaterial = {
    map: { isTexture: true, dispose: () => { textureDisposals++; } },
    dispose: () => { ownedMaterialDisposals++; }
  };
  const sharedMaterial = { dispose: () => { sharedMaterialDisposals++; } };
  const geometry = { dispose: () => { geometryDisposals++; } };
  const mesh = { geometry, material: [ownedMaterial, sharedMaterial], children: [] };
  const root = { children: [mesh] };
  disposeOwnedSceneResources([root, mesh], new Set([sharedMaterial]));

  assert.equal(geometryDisposals, 1);
  assert.equal(ownedMaterialDisposals, 1);
  assert.equal(sharedMaterialDisposals, 0);
  assert.equal(textureDisposals, 1);
});
