export function buildOjolSecurityRoute({
  gateCenterX,
  portalZ,
  roadZ,
  deliveryX,
  deliveryZ,
  approachOffset = 1.7
}) {
  const values = [gateCenterX, portalZ, roadZ, deliveryX, deliveryZ, approachOffset];
  if (!values.every(Number.isFinite) || approachOffset <= 0) return [];

  const insideGateZ = deliveryZ;
  if (insideGateZ >= portalZ) return [];
  return [
    { x: gateCenterX, z: roadZ },
    { x: gateCenterX, z: portalZ + approachOffset },
    { x: gateCenterX, z: insideGateZ },
    { x: deliveryX, z: insideGateZ }
  ];
}

export function buildOjolReturnRoute(arrivalRoute, roadSpawnX, roadZ) {
  if (!Array.isArray(arrivalRoute) || arrivalRoute.length < 2
    || !Number.isFinite(roadSpawnX) || !Number.isFinite(roadZ)) return [];
  return [
    ...arrivalRoute.slice(0, -1).reverse().map(({ x, z }) => ({ x, z })),
    { x: roadSpawnX, z: roadZ }
  ];
}

export function buildOjolDepartureRoute(arrivalRoute) {
  if (!Array.isArray(arrivalRoute) || arrivalRoute.length < 2) return [];
  return arrivalRoute.slice(0, -1).reverse().map(({ x, z }) => ({ x, z }));
}
