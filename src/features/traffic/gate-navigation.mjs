export function segmentCrossesGatePortal(from, to, portalZ, gateCenterX, halfWidth) {
  if (!from || !to || ![from.x, from.z, to.x, to.z, portalZ, gateCenterX, halfWidth].every(Number.isFinite)) return false;
  const startSide = from.z - portalZ;
  const endSide = to.z - portalZ;
  if (startSide === 0 && endSide === 0) return false;
  if (startSide !== 0 && endSide !== 0 && startSide * endSide > 0) return false;

  const progress = startSide === 0 ? 0 : endSide === 0 ? 1 : (portalZ - from.z) / (to.z - from.z);
  const crossingX = from.x + (to.x - from.x) * progress;
  return Math.abs(crossingX - gateCenterX) <= halfWidth;
}

export function pathCrossesGatePortal(start, waypoints, portalZ, gateCenterX, halfWidth) {
  if (!start || !Array.isArray(waypoints)) return false;
  let previous = start;
  for (const waypoint of waypoints) {
    if (segmentCrossesGatePortal(previous, waypoint, portalZ, gateCenterX, halfWidth)) return true;
    previous = waypoint;
  }
  return false;
}
