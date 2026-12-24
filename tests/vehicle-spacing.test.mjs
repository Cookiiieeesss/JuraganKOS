import test from 'node:test';
import assert from 'node:assert/strict';
import { getRoadTrafficSafeGap, isRoadTrafficEntryClear } from '../src/features/traffic/vehicle-spacing.mjs';

const vehicle = ({ x, z = 18.15, dir = 1, isCar = true, speed = 11 }) => ({
  mesh: { position: { x, z } },
  dir,
  isCar,
  speed
});

test('road headway scales with speed and vehicle footprint', () => {
  assert.equal(getRoadTrafficSafeGap(vehicle({ x: 0 }), true), 10.55);
  assert.equal(getRoadTrafficSafeGap(vehicle({ x: 0, isCar: false, speed: 6 }), true), 7.07);
});

test('loop entry waits for a close same-lane vehicle or rider but ignores other lanes', () => {
  const follower = vehicle({ x: 72 });
  const entryX = -73;
  assert.equal(isRoadTrafficEntryClear(follower, entryX, [follower, vehicle({ x: -63 })], []), false);
  assert.equal(isRoadTrafficEntryClear(follower, entryX, [follower, vehicle({ x: -61 })], []), true);
  assert.equal(isRoadTrafficEntryClear(follower, entryX, [follower, vehicle({ x: -72, z: 14.95 })], []), true);
  assert.equal(isRoadTrafficEntryClear(follower, entryX, [], [vehicle({ x: -72, isCar: false })]), false);
});
