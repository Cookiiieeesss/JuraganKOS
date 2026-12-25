export function createVehicleFootprint(x, z, yaw, halfLength = 1.2, halfWidth = 0.58) {
  const safeYaw = Number.isFinite(yaw) ? yaw : 0;
  return {
    x,
    z,
    halfLength,
    halfWidth,
    forwardX: Math.sin(safeYaw),
    forwardZ: Math.cos(safeYaw),
    rightX: Math.cos(safeYaw),
    rightZ: -Math.sin(safeYaw)
  };
}

function projectionRadius(rect, axisX, axisZ) {
  return rect.halfLength * Math.abs(rect.forwardX * axisX + rect.forwardZ * axisZ)
    + rect.halfWidth * Math.abs(rect.rightX * axisX + rect.rightZ * axisZ);
}

export function vehicleFootprintsOverlap(a, b, clearance = 0) {
  if (!a || !b) return false;
  const axes = [
    [a.forwardX, a.forwardZ],
    [a.rightX, a.rightZ],
    [b.forwardX, b.forwardZ],
    [b.rightX, b.rightZ]
  ];
  const offsetX = b.x - a.x;
  const offsetZ = b.z - a.z;
  for (const [axisX, axisZ] of axes) {
    const centerDistance = Math.abs(offsetX * axisX + offsetZ * axisZ);
    if (centerDistance > projectionRadius(a, axisX, axisZ) + projectionRadius(b, axisX, axisZ) + clearance) return false;
  }
  return true;
}

export function vehicleFootprintIntersectsAabb(vehicle, box, clearance = 0) {
  if (!vehicle || !box) return false;
  const minX = Number(box.minX);
  const maxX = Number(box.maxX);
  const minZ = Number(box.minZ);
  const maxZ = Number(box.maxZ);
  if (![minX, maxX, minZ, maxZ].every(Number.isFinite) || minX > maxX || minZ > maxZ) return false;
  const obstacle = {
    x: (minX + maxX) / 2,
    z: (minZ + maxZ) / 2,
    halfWidth: (maxX - minX) / 2,
    halfLength: (maxZ - minZ) / 2,
    forwardX: 0,
    forwardZ: 1,
    rightX: 1,
    rightZ: 0
  };
  return vehicleFootprintsOverlap(vehicle, obstacle, clearance);
}
