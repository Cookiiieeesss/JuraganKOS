export const DEFAULT_MOVEMENT_TOKEN_TTLS = Object.freeze({
  pedestrian: 2.5,
  vehicle: 3.0,
  rider: 2.8,
  courier: 3.2,
  truck: 4.0
});

let nextMovementTokenSeq = 1;

function normalizePos(pos) {
  return {
    x: Number.isFinite(Number(pos?.x)) ? Number(pos.x) : 0,
    z: Number.isFinite(Number(pos?.z)) ? Number(pos.z) : 0
  };
}

function resolveTtlSec(kind, actorKey, ttlSec) {
  const explicit = Number(ttlSec);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  return DEFAULT_MOVEMENT_TOKEN_TTLS[actorKey]
    ?? DEFAULT_MOVEMENT_TOKEN_TTLS[kind]
    ?? DEFAULT_MOVEMENT_TOKEN_TTLS.pedestrian;
}

export function issueMovementToken(target, {
  kind = 'pedestrian',
  actorKey = kind,
  nowSec = 0,
  pos = null,
  ttlSec = null,
  generation = 1,
  regenerations = 0
} = {}) {
  const now = Number.isFinite(Number(nowSec)) ? Number(nowSec) : 0;
  const ttl = resolveTtlSec(kind, actorKey, ttlSec);
  const anchor = normalizePos(pos);
  const gen = Math.max(1, Math.floor(Number(generation) || 1));
  const regenCount = Math.max(0, Math.floor(Number(regenerations) || 0));
  const token = {
    id: `tok-${actorKey}-${nextMovementTokenSeq++}-g${gen}`,
    actorKey,
    kind,
    generation: gen,
    issuedAt: now,
    expiresAt: now + ttl,
    ttlSec: ttl,
    lastX: anchor.x,
    lastZ: anchor.z,
    renewals: 0,
    regenerations: regenCount
  };
  if (target && typeof target === 'object') {
    target.movementToken = token;
  }
  return token;
}

export function isMovementTokenExpired(token, nowSec = 0) {
  if (!token || typeof token !== 'object') return true;
  const now = Number.isFinite(Number(nowSec)) ? Number(nowSec) : 0;
  const issuedAt = Number(token.issuedAt);
  const expiresAt = Number(token.expiresAt);
  if (!Number.isFinite(issuedAt) || !Number.isFinite(expiresAt)) return true;
  // Clock rollback / resume skew invalidates stale tokens so actors regenerate cleanly.
  if (now < issuedAt - 0.5) return true;
  return now >= expiresAt;
}

export function regenerateMovementToken(target, {
  kind = target?.movementToken?.kind || 'pedestrian',
  actorKey = target?.movementToken?.actorKey || kind,
  nowSec = 0,
  pos = null,
  ttlSec = null
} = {}) {
  const prev = target?.movementToken || null;
  const nextToken = issueMovementToken(target, {
    kind,
    actorKey,
    nowSec,
    pos: pos ?? (prev ? { x: prev.lastX, z: prev.lastZ } : null),
    ttlSec: ttlSec ?? prev?.ttlSec,
    generation: (Number(prev?.generation) || 0) + 1,
    regenerations: (Number(prev?.regenerations) || 0) + 1
  });
  return { token: nextToken, previousToken: prev, status: 'regenerated', regenerated: true };
}

export function syncMovementTokenProgress(target, {
  kind = 'pedestrian',
  actorKey = kind,
  nowSec = 0,
  pos = null,
  minProgress = kind === 'vehicle' ? 0.18 : 0.12,
  ttlSec = null,
  onExpire = null
} = {}) {
  if (!target || typeof target !== 'object') {
    return { token: null, status: 'ignored', regenerated: false };
  }
  const now = Number.isFinite(Number(nowSec)) ? Number(nowSec) : 0;
  const anchor = normalizePos(pos);
  const ttl = resolveTtlSec(kind, actorKey, ttlSec);
  const current = target.movementToken;

  if (!current || current.actorKey !== actorKey || current.kind !== kind) {
    const issued = issueMovementToken(target, { kind, actorKey, nowSec: now, pos: anchor, ttlSec: ttl });
    return { token: issued, status: 'issued', regenerated: false };
  }

  const movedDist = Math.hypot(anchor.x - (Number(current.lastX) || 0), anchor.z - (Number(current.lastZ) || 0));
  const threshold = Number.isFinite(Number(minProgress)) && Number(minProgress) > 0 ? Number(minProgress) : 0.12;
  if (movedDist >= threshold && now >= Number(current.issuedAt) - 0.5) {
    current.issuedAt = now;
    current.expiresAt = now + ttl;
    current.ttlSec = ttl;
    current.lastX = anchor.x;
    current.lastZ = anchor.z;
    current.renewals = (Number(current.renewals) || 0) + 1;
    return { token: current, status: 'renewed', regenerated: false };
  }

  if (isMovementTokenExpired(current, now)) {
    const result = regenerateMovementToken(target, {
      kind,
      actorKey,
      nowSec: now,
      pos: anchor,
      ttlSec: ttl
    });
    if (typeof onExpire === 'function') onExpire(result.token, result.previousToken);
    return result;
  }

  return { token: current, status: 'active', regenerated: false };
}
