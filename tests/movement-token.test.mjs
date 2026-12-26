import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MOVEMENT_TOKEN_TTLS,
  isMovementTokenExpired,
  issueMovementToken,
  regenerateMovementToken,
  syncMovementTokenProgress
} from '../src/features/traffic/movement-token.mjs';
import { loadGameSource } from './load-game-source.mjs';

test('movement token issues, renews on progress, expires after TTL, and auto-regenerates with callback', () => {
  const actor = {};
  const first = syncMovementTokenProgress(actor, {
    kind: 'pedestrian',
    actorKey: 'pedestrian',
    nowSec: 10,
    pos: { x: 1, z: 2 }
  });
  assert.equal(first.status, 'issued');
  assert.equal(first.regenerated, false);
  assert.equal(first.token.generation, 1);
  assert.equal(first.token.expiresAt, 10 + DEFAULT_MOVEMENT_TOKEN_TTLS.pedestrian);
  assert.equal(isMovementTokenExpired(first.token, 11), false);

  const renewed = syncMovementTokenProgress(actor, {
    kind: 'pedestrian',
    actorKey: 'pedestrian',
    nowSec: 11.5,
    pos: { x: 1.5, z: 2 }
  });
  assert.equal(renewed.status, 'renewed');
  assert.equal(renewed.token.id, first.token.id);
  assert.equal(renewed.token.renewals, 1);
  assert.equal(renewed.token.expiresAt, 11.5 + DEFAULT_MOVEMENT_TOKEN_TTLS.pedestrian);

  const active = syncMovementTokenProgress(actor, {
    kind: 'pedestrian',
    actorKey: 'pedestrian',
    nowSec: 13.0,
    pos: { x: 1.52, z: 2 }
  });
  assert.equal(active.status, 'active');
  assert.equal(active.regenerated, false);

  let expiredPayload = null;
  const regenerated = syncMovementTokenProgress(actor, {
    kind: 'pedestrian',
    actorKey: 'pedestrian',
    nowSec: 14.5,
    pos: { x: 1.52, z: 2 },
    onExpire: (nextTok, prevTok) => {
      expiredPayload = { nextTok, prevTok };
    }
  });
  assert.equal(regenerated.status, 'regenerated');
  assert.equal(regenerated.regenerated, true);
  assert.notEqual(regenerated.token.id, first.token.id);
  assert.equal(regenerated.token.generation, 2);
  assert.equal(regenerated.token.regenerations, 1);
  assert.equal(expiredPayload?.prevTok?.id, first.token.id);
  assert.equal(expiredPayload?.nextTok?.id, regenerated.token.id);
});

test('movement token regenerates immediately when clock rolls back after suspend/resume', () => {
  const vehicle = {};
  const initial = issueMovementToken(vehicle, {
    kind: 'vehicle',
    actorKey: 'vehicle',
    nowSec: 50,
    pos: { x: 10, z: 18 }
  });
  assert.equal(isMovementTokenExpired(initial, 12), true);

  const recovered = syncMovementTokenProgress(vehicle, {
    kind: 'vehicle',
    actorKey: 'vehicle',
    nowSec: 12,
    pos: { x: 10, z: 18 }
  });
  assert.equal(recovered.regenerated, true);
  assert.equal(recovered.token.generation, 2);
  assert.equal(recovered.token.issuedAt, 12);

  const forced = regenerateMovementToken(vehicle, { nowSec: 15, pos: { x: 12, z: 18 } });
  assert.equal(forced.token.generation, 3);
  assert.equal(forced.token.regenerations, 2);
});

test('game integrates movement tokens for pedestrians, villagers, riders, vehicles, courier, and trash truck', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes("from '/src/features/traffic/movement-token.mjs'"));
  assert.ok(source.includes('let movementTokenClockSec = 0;'));
  assert.ok(source.includes('movementTokenClockSec += realDt;'));
  assert.ok(source.includes("actorKey: 'rider'"));
  assert.ok(source.includes("actorKey: 'vehicle'"));
  assert.ok(source.includes("actorKey: 'truck'"));
  assert.ok(source.includes("actorKey: tokenActorKey"));
  assert.ok(source.includes('tokenBypassUntil = movementTokenClockSec + 1.4'));
  assert.ok(source.includes('tokenBypassUntil = movementTokenClockSec + 1.5'));
  assert.ok(source.includes('const tokenRegenerated = (v.movementToken?.regenerations || 0) > prevTokenRegens;'));
  assert.ok(source.includes('regenerateMovementToken(state.trashTruckMesh.userData'));
});
