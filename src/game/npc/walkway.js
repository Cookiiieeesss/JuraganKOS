export function createKampungBusinessWalkway({ THREE, KAMPUNG_V_ROADS, KAMPUNG_H_ROADS, KAMPUNG_CENTER_V_ROAD, KOS_COMPLEX_BOUNDS, KOS_FRONTAGE_WALKWAY_Z, isInsideKosExclusion }) {
  return function getKampungBusinessWalkway(from, to) {
  const sideRoads = KAMPUNG_V_ROADS;
  const crossingRoads = [...KAMPUNG_H_ROADS, KOS_FRONTAGE_WALKWAY_Z];
  const intersections = [];
  sideRoads.forEach((x) => crossingRoads.forEach((z) => {
    const point = new THREE.Vector3(x, 0.08, z);
    if (!isInsideKosExclusion(point, 0.72)) intersections.push(point);
  }));
  KAMPUNG_H_ROADS.forEach((z) => {
    const point = new THREE.Vector3(KAMPUNG_CENTER_V_ROAD, 0.08, z);
    if (!isInsideKosExclusion(point, 0.72)) intersections.push(point);
  });
  const nearest = (point) => intersections.reduce((best, candidate) =>
    !best || candidate.distanceToSquared(point) < best.distanceToSquared(point) ? candidate : best, null);
  const keepOnFrontage = (point) => {
    const normalized = point.clone();
    if (normalized.x >= KOS_COMPLEX_BOUNDS.minX && normalized.x <= KOS_COMPLEX_BOUNDS.maxX &&
        normalized.z >= KOS_COMPLEX_BOUNDS.maxZ - 0.2) {
      normalized.z = KOS_FRONTAGE_WALKWAY_Z;
    }
    return normalized;
  };
  const routeFrom = keepOnFrontage(from);
  const routeTo = keepOnFrontage(to);
  const start = nearest(routeFrom);
  const end = nearest(routeTo);
  const points = [];
  if (routeFrom.distanceToSquared(from) > 0.04) points.push(routeFrom);
  const startApproach = new THREE.Vector3(start.x, 0.08, routeFrom.z);
  if (startApproach.distanceToSquared(routeFrom) > 0.04) points.push(startApproach);
  points.push(start);
  if (Math.abs(start.x - end.x) > 0.1 && Math.abs(start.z - end.z) > 0.1) {
    points.push(new THREE.Vector3(end.x, 0.08, start.z));
  }
  if (points[points.length - 1].distanceToSquared(end) > 0.04) points.push(end);
  const endApproach = new THREE.Vector3(routeTo.x, 0.08, end.z);
  if (points[points.length - 1].distanceToSquared(endApproach) > 0.04) points.push(endApproach);
  if (points[points.length - 1].distanceToSquared(routeTo) > 0.04) points.push(routeTo);

  const segmentIsClear = (a, b) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.35));
    for (let step = 1; step < steps; step++) {
      const t = step / steps;
      if (isInsideKosExclusion(new THREE.Vector3(a.x + (b.x - a.x) * t, 0.08, a.z + (b.z - a.z) * t), 0.62)) return false;
    }
    return true;
  };
  const outer = 0.9;
  const southRouteZ = Math.max(KOS_COMPLEX_BOUNDS.maxZ + outer, KOS_FRONTAGE_WALKWAY_Z);
  const corners = [
    new THREE.Vector3(KOS_COMPLEX_BOUNDS.minX - outer, 0.08, KOS_COMPLEX_BOUNDS.minZ - outer),
    new THREE.Vector3(KOS_COMPLEX_BOUNDS.maxX + outer, 0.08, KOS_COMPLEX_BOUNDS.minZ - outer),
    new THREE.Vector3(KOS_COMPLEX_BOUNDS.maxX + outer, 0.08, southRouteZ),
    new THREE.Vector3(KOS_COMPLEX_BOUNDS.minX - outer, 0.08, southRouteZ)
  ];
  const routeAroundKos = (a, b) => {
    if (segmentIsClear(a, b)) return [b.clone()];
    let best = null;
    for (let startIndex = 0; startIndex < corners.length; startIndex++) {
      for (let endIndex = 0; endIndex < corners.length; endIndex++) {
        for (const direction of [-1, 1]) {
          const route = [a.clone(), corners[startIndex].clone()];
          let index = startIndex;
          while (index !== endIndex) {
            index = (index + direction + corners.length) % corners.length;
            route.push(corners[index].clone());
          }
          route.push(b.clone());
          let clear = true;
          let length = 0;
          for (let routeIndex = 1; routeIndex < route.length; routeIndex++) {
            if (!segmentIsClear(route[routeIndex - 1], route[routeIndex])) { clear = false; break; }
            length += route[routeIndex - 1].distanceTo(route[routeIndex]);
          }
          if (clear && (!best || length < best.length)) best = { route: route.slice(1), length };
        }
      }
    }
    return best?.route || [b.clone()];
  };

  const safePoints = [];
  let cursor = from;
  for (const point of points) {
    safePoints.push(...routeAroundKos(cursor, point));
    cursor = point;
  }
  return safePoints;
}
}
