export function createKampungBusinessWalkway({
  THREE,
  KAMPUNG_V_ROADS,
  KAMPUNG_H_ROADS,
  KAMPUNG_CENTER_V_ROAD,
  KAMPUNG_ROAD_W,
  KAMPUNG_MAP_BOUNDS,
  KOS_FRONTAGE_WALKWAY_Z,
  isInsideKosExclusion,
  isNpcGroundStepBlocked
}) {
  const sidewalkOffset = KAMPUNG_ROAD_W / 2 + 0.6;
  const roadXs = [...new Set([...KAMPUNG_V_ROADS, KAMPUNG_CENTER_V_ROAD])].sort((a, b) => a - b);
  const verticalLanes = roadXs.flatMap((roadX) => [-1, 1].map((side) => ({
    x: roadX + side * sidewalkOffset,
    minZ: KAMPUNG_MAP_BOUNDS.minZ,
    maxZ: roadX === KAMPUNG_CENTER_V_ROAD ? -33.4 : KAMPUNG_MAP_BOUNDS.maxZ,
    isCenterRoad: roadX === KAMPUNG_CENTER_V_ROAD
  })));
  const horizontalLanes = KAMPUNG_H_ROADS.flatMap((roadZ) => [-1, 1]
    .map((side) => roadZ + side * sidewalkOffset)
    .filter((z) => z >= KAMPUNG_MAP_BOUNDS.minZ && z <= KAMPUNG_MAP_BOUNDS.maxZ));
  horizontalLanes.push(KOS_FRONTAGE_WALKWAY_Z);

  const isSegmentClear = (from, to) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.35));
    for (let step = 0; step <= steps; step++) {
      const progress = step / steps;
      const point = new THREE.Vector3(
        from.x + (to.x - from.x) * progress,
        0.08,
        from.z + (to.z - from.z) * progress
      );
      if (isInsideKosExclusion(point, 0.62)) return false;
    }
    return true;
  };

  const nodes = [];
  const edges = [];
  const nodeAt = new Map();
  const addNode = (x, z) => {
    const key = `${x.toFixed(3)},${z.toFixed(3)}`;
    if (nodeAt.has(key)) return nodeAt.get(key);
    if (x < KAMPUNG_MAP_BOUNDS.minX || x > KAMPUNG_MAP_BOUNDS.maxX ||
        z < KAMPUNG_MAP_BOUNDS.minZ || z > KAMPUNG_MAP_BOUNDS.maxZ ||
        isInsideKosExclusion(new THREE.Vector3(x, 0.08, z), 0.62)) return null;
    const id = nodes.length;
    nodes.push(new THREE.Vector3(x, 0.08, z));
    nodeAt.set(key, id);
    return id;
  };
  const addEdge = (fromId, toId) => {
    if (fromId === null || toId === null || fromId === toId) return;
    const from = nodes[fromId];
    const to = nodes[toId];
    if (!isSegmentClear(from, to)) return;
    edges.push({ from: fromId, to: toId, length: from.distanceTo(to) });
  };

  verticalLanes.forEach((lane) => {
    const laneNodes = horizontalLanes
      .filter((z) => z >= lane.minZ && z <= lane.maxZ + sidewalkOffset)
      .map((z) => ({ z, id: addNode(lane.x, z) }))
      .filter((entry) => entry.id !== null)
      .sort((a, b) => a.z - b.z);
    for (let index = 1; index < laneNodes.length; index++) {
      addEdge(laneNodes[index - 1].id, laneNodes[index].id);
    }
  });

  horizontalLanes.forEach((z) => {
    const laneNodes = verticalLanes
      .filter((lane) => !lane.isCenterRoad || z <= -33.4 + sidewalkOffset)
      .map((lane) => ({ x: lane.x, id: addNode(lane.x, z) }))
      .filter((entry) => entry.id !== null)
      .sort((a, b) => a.x - b.x);
    for (let index = 1; index < laneNodes.length; index++) {
      addEdge(laneNodes[index - 1].id, laneNodes[index].id);
    }
  });

  const projectToSegment = (point, from, to) => {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const lengthSq = dx * dx + dz * dz;
    const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1,
      ((point.x - from.x) * dx + (point.z - from.z) * dz) / lengthSq
    ));
    return new THREE.Vector3(from.x + dx * t, 0.08, from.z + dz * t);
  };

  const findAttachment = (point, actor, graphNodes, graphEdges) => {
    const candidates = graphEdges.map((edge) => {
      const projected = projectToSegment(point, graphNodes[edge.from], graphNodes[edge.to]);
      return { edge, projected, distance: Math.hypot(point.x - projected.x, point.z - projected.z) };
    }).sort((a, b) => a.distance - b.distance);

    for (const candidate of candidates) {
      if (candidate.distance > 14) break;
      if (!isSegmentClear(point, candidate.projected)) continue;
      if (actor && isNpcGroundStepBlocked(actor, point, candidate.projected)) continue;

      const attachmentId = graphNodes.length;
      graphNodes.push(candidate.projected);
      graphEdges.splice(graphEdges.indexOf(candidate.edge), 1);
      graphEdges.push(
        { from: candidate.edge.from, to: attachmentId, length: graphNodes[candidate.edge.from].distanceTo(candidate.projected) },
        { from: attachmentId, to: candidate.edge.to, length: graphNodes[candidate.edge.to].distanceTo(candidate.projected) }
      );
      return { id: attachmentId, connectorLength: candidate.distance };
    }
    return null;
  };

  return function getKampungBusinessWalkway(from, to, actor = null) {
    if (!nodes.length || !edges.length) return [];
    const graphNodes = nodes.slice();
    const graphEdges = edges.slice();
    const startId = graphNodes.length;
    graphNodes.push(from.clone());
    const startAttachment = findAttachment(from, actor, graphNodes, graphEdges);
    const endId = graphNodes.length;
    graphNodes.push(to.clone());
    const endAttachment = findAttachment(to, actor, graphNodes, graphEdges);
    if (!startAttachment || !endAttachment) return [];

    graphEdges.push(
      { from: startId, to: startAttachment.id, length: startAttachment.connectorLength },
      { from: endId, to: endAttachment.id, length: endAttachment.connectorLength }
    );

    for (let attempt = 0; attempt < 12; attempt++) {
      const adjacency = graphNodes.map(() => []);
      graphEdges.forEach((edge, edgeIndex) => {
        adjacency[edge.from].push({ id: edge.to, length: edge.length, edgeIndex });
        adjacency[edge.to].push({ id: edge.from, length: edge.length, edgeIndex });
      });

      const distances = Array(graphNodes.length).fill(Infinity);
      const previous = Array(graphNodes.length).fill(-1);
      const visited = new Set();
      distances[startId] = 0;
      while (visited.size < graphNodes.length) {
        let current = -1;
        for (let id = 0; id < graphNodes.length; id++) {
          if (!visited.has(id) && (current === -1 || distances[id] < distances[current])) current = id;
        }
        if (current === -1 || !Number.isFinite(distances[current]) || current === endId) break;
        visited.add(current);
        adjacency[current].forEach((neighbor) => {
          const nextDistance = distances[current] + neighbor.length;
          if (nextDistance < distances[neighbor.id]) {
            distances[neighbor.id] = nextDistance;
            previous[neighbor.id] = current;
          }
        });
      }

      if (!Number.isFinite(distances[endId])) return [];
      const path = [];
      for (let current = endId; current !== -1; current = previous[current]) path.push(current);
      path.reverse();

      let blockedEdgeIndex = -1;
      if (actor) {
        for (let index = 1; index < path.length; index++) {
          const segmentStart = graphNodes[path[index - 1]];
          const segmentEnd = graphNodes[path[index]];
          if (isNpcGroundStepBlocked(actor, segmentStart, segmentEnd)) {
            blockedEdgeIndex = graphEdges.findIndex((edge) =>
              (edge.from === path[index - 1] && edge.to === path[index]) ||
              (edge.to === path[index - 1] && edge.from === path[index])
            );
            break;
          }
        }
      }
      if (blockedEdgeIndex !== -1) {
        graphEdges.splice(blockedEdgeIndex, 1);
        continue;
      }

      let previousPoint = from;
      return path.slice(1).map((id) => graphNodes[id].clone())
        .filter((point) => {
          if (point.distanceToSquared(previousPoint) <= 0.04) return false;
          previousPoint = point;
          return true;
        });
    }
    return [];
  };
}

export function createNpcObstacleDetourPlanner({
  THREE,
  isNpcGroundStepBlocked,
  gridStep = 0.45,
  searchRadius = 4.5
}) {
  const halfSteps = Math.floor(searchRadius / gridStep);
  const gridWidth = halfSteps * 2 + 1;
  const offsets = [];
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx !== 0 || dz !== 0) offsets.push({ dx, dz, cost: Math.hypot(dx, dz) });
    }
  }

  return function findNpcObstacleDetour(actor, from, to, allowedPlotId = null, mover = actor?.mesh) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const distance = Math.hypot(dx, dz);
    if (distance < gridStep) return [];

    const lookaheads = [...new Set([2.8, 1.9, 1.1].map((value) => Math.min(value, distance)))];
    for (const lookahead of lookaheads) {
      if (lookahead < gridStep) continue;
      const goal = new THREE.Vector3(
        from.x + dx / distance * lookahead,
        to.y,
        from.z + dz / distance * lookahead
      );
      const pointAt = (index) => {
        const xIndex = index % gridWidth;
        const zIndex = Math.floor(index / gridWidth);
        return new THREE.Vector3(
          from.x + (xIndex - halfSteps) * gridStep,
          from.y,
          from.z + (zIndex - halfSteps) * gridStep
        );
      };
      const startIndex = halfSteps * gridWidth + halfSteps;
      const goalCandidates = [];
      for (let index = 0; index < gridWidth * gridWidth; index++) {
        const point = pointAt(index);
        const goalDistance = Math.hypot(point.x - goal.x, point.z - goal.z);
        if (goalDistance <= gridStep * 1.6 &&
            !isNpcGroundStepBlocked(actor, point, goal, allowedPlotId, mover)) {
          goalCandidates.push({ index, goalDistance });
        }
      }
      if (!goalCandidates.length) continue;
      goalCandidates.sort((a, b) => a.goalDistance - b.goalDistance);
      const goalIndices = new Set(goalCandidates.map((candidate) => candidate.index));

      const distances = Array(gridWidth * gridWidth).fill(Infinity);
      const previous = Array(gridWidth * gridWidth).fill(-1);
      const open = new Set([startIndex]);
      const visited = new Set();
      distances[startIndex] = 0;
      let reached = -1;

      while (open.size) {
        let current = -1;
        let bestScore = Infinity;
        for (const index of open) {
          const point = pointAt(index);
          const score = distances[index] + Math.hypot(goal.x - point.x, goal.z - point.z);
          if (score < bestScore) {
            current = index;
            bestScore = score;
          }
        }
        if (current === -1) break;
        open.delete(current);
        if (goalIndices.has(current)) {
          reached = current;
          break;
        }
        visited.add(current);
        const xIndex = current % gridWidth;
        const zIndex = Math.floor(current / gridWidth);
        const point = pointAt(current);
        for (const offset of offsets) {
          const nextX = xIndex + offset.dx;
          const nextZ = zIndex + offset.dz;
          if (nextX < 0 || nextX >= gridWidth || nextZ < 0 || nextZ >= gridWidth) continue;
          const next = nextZ * gridWidth + nextX;
          if (visited.has(next)) continue;
          const nextPoint = pointAt(next);
          if (isNpcGroundStepBlocked(actor, point, nextPoint, allowedPlotId, mover)) continue;
          const nextDistance = distances[current] + gridStep * offset.cost;
          if (nextDistance >= distances[next]) continue;
          distances[next] = nextDistance;
          previous[next] = current;
          open.add(next);
        }
      }

      if (reached === -1) continue;
      const route = [];
      for (let current = reached; current !== startIndex; current = previous[current]) {
        if (current === -1) {
          route.length = 0;
          break;
        }
        route.push(pointAt(current));
      }
      if (!route.length) continue;
      route.reverse();
      if (route[route.length - 1].distanceToSquared(goal) > 0.02) route.push(goal);
      return route;
    }
    return [];
  };
}
