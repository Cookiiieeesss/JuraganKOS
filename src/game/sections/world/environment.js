    /* =====================================================================
     * 9. LINGKUNGAN: KOMPLEK KOS, PARKIRAN, PERKAMPUNGAN, SAWAH & GUNUNG
     * ===================================================================== */
    const streetLampBulbs = [];
    const streetLampLights = [];
    const kampungRoadLights = [];
    const kampungHouseLights = [];
    const blockLamps = [];
    const blockAreaLights = [];
    const roomLights = [];
    const kampungWindowMats = [];
    const houseLampMats = [];
    const houseGlowMats = [];
    const protectedRoadRects = [];
    const clickables = [];
    const blockClickables = [];
    const kavlingClickables = [];
    const businessTransactionBubbles = [];
    const securityPostClickables = [];
    const securityRebarMeshes = [];
    const npcEnvironmentCollisionBoxes = [];
    const NPC_COLLISION_GRID_CELL_SIZE = 12;
    const npcEnvironmentCollisionGrid = new Map();
    const npcPlotCollisionGrid = new Map();
    let securityPostGroup = null;
    let securityPostUpgradeGroup = null;
    let securityPostDoorPivot = null;
    let securitySandMesh = null;
    let portalGroup = null;
    let portalArmGroup = null;
    let portalLedMat = null;
    let kampungParkedMotos = null;
    let kampungTreesGroup = null;

    function registerRoadRect(minX, maxX, minZ, maxZ) {
      protectedRoadRects.push({ minX, maxX, minZ, maxZ });
    }

    function addNpcCollisionGridEntry(grid, entry, minX, maxX, minZ, maxZ, padding = 0) {
      const firstCellX = Math.floor((minX - padding) / NPC_COLLISION_GRID_CELL_SIZE);
      const lastCellX = Math.floor((maxX + padding) / NPC_COLLISION_GRID_CELL_SIZE);
      const firstCellZ = Math.floor((minZ - padding) / NPC_COLLISION_GRID_CELL_SIZE);
      const lastCellZ = Math.floor((maxZ + padding) / NPC_COLLISION_GRID_CELL_SIZE);
      for (let cellX = firstCellX; cellX <= lastCellX; cellX++) {
        for (let cellZ = firstCellZ; cellZ <= lastCellZ; cellZ++) {
          const key = `${cellX},${cellZ}`;
          let bucket = grid.get(key);
          if (!bucket) grid.set(key, bucket = []);
          bucket.push(entry);
        }
      }
    }

    function rebuildNpcCollisionSpatialIndex() {
      npcEnvironmentCollisionGrid.clear();
      for (const box of npcEnvironmentCollisionBoxes) {
        addNpcCollisionGridEntry(npcEnvironmentCollisionGrid, box, box.minX, box.maxX, box.minZ, box.maxZ, 1.35);
      }

      npcPlotCollisionGrid.clear();
      for (const plot of state.kavlingPlots) {
        if (plot.mergedInto) continue;
        const halfWidth = Math.max(plot.w || 0, plot.spanW || 0) / 2;
        const halfDepth = Math.max(plot.d || 0, plot.spanD || 0) / 2;
        const cos = Math.cos(-(plot.rot || 0));
        const sin = Math.sin(-(plot.rot || 0));
        const extentX = Math.abs(cos) * halfWidth + Math.abs(sin) * halfDepth;
        const extentZ = Math.abs(sin) * halfWidth + Math.abs(cos) * halfDepth;
        const entry = { plot, halfWidth, halfDepth, cos, sin };
        addNpcCollisionGridEntry(
          npcPlotCollisionGrid,
          entry,
          plot.x - extentX,
          plot.x + extentX,
          plot.z - extentZ,
          plot.z + extentZ,
          1.35
        );
      }
    }

    // Cache only low, solid environment geometry. Road planes and scenery instancing stay walkable;
    // house plots use their own rotated bounds so their doors can be handled intentionally.
    function cacheNpcEnvironmentCollisionBoxes() {
      npcEnvironmentCollisionBoxes.length = 0;
      scene.updateMatrixWorld(true);
      scene.traverse((object) => {
        if (!object.isMesh || object.isInstancedMesh || !object.geometry || object.visible === false) return;
        let insideKosBlock = false;
        for (let parent = object; parent; parent = parent.parent) {
          if (parent.visible === false || parent.userData?.npcCollisionIgnore || parent.userData?.npcPlotId || parent.userData?.blockId) return;
          if (parent.userData?.npcBlockArchitecture) insideKosBlock = true;
        }
        if (insideKosBlock && !object.userData?.npcCollisionWall) return;
        object.geometry.computeBoundingBox?.();
        const box = new THREE.Box3().setFromObject(object);
        const size = box.getSize(new THREE.Vector3());
        if (size.y < 0.34 || size.x > 28 || size.z > 28 || box.max.y < 0.20 || box.min.y > 2.45) return;
        npcEnvironmentCollisionBoxes.push({
          minX: box.min.x, maxX: box.max.x, minY: box.min.y, maxY: box.max.y,
          minZ: box.min.z, maxZ: box.max.z
        });
      });
      rebuildNpcCollisionSpatialIndex();
    }

    function markNpcCollisionWall(mesh) {
      mesh.userData.npcCollisionWall = true;
      return mesh;
    }

    function isSecurityPostDoorwayTransit(actor, from, to) {
      if (!actor?.isStaff) return false;
      const inDoor = (p) => p && p.x >= 7.85 && p.x <= 9.75 && p.z >= 6.26 && p.z <= 7.34;
      return inDoor(from) || inDoor(to);
    }

    function isNpcGroundStepBlocked(actor, from, to, allowedPlotId = null, mover = actor?.mesh) {
      const isVehicleMover = mover !== actor?.mesh;
      const bodyRadius = isVehicleMover ? 0.62 : isRoomDoorwayTransit(from, to, state.rooms) ? 0.30 : 0.34;
      const effectiveBodyRadius = !isVehicleMover && isSecurityPostDoorwayTransit(actor, from, to) ? 0.24 : bodyRadius;
      const bodyBottom = Math.min(from.y || 0, to.y || 0) + 0.08;
      const bodyTop = bodyBottom + 1.62;
      const distance = Math.hypot(to.x - from.x, to.z - from.z);
      const startYaw = isVehicleMover ? mover.rotation?.y || 0 : 0;
      const targetYaw = isVehicleMover && distance > 0.001
        ? Math.atan2(to.x - from.x, to.z - from.z)
        : startYaw;
      const yawDelta = Math.atan2(Math.sin(targetYaw - startYaw), Math.cos(targetYaw - startYaw));
      const steps = Math.max(1, Math.ceil(distance / 0.22), Math.ceil(Math.abs(yawDelta) / (Math.PI / 18)));
      const startVehicleFootprint = isVehicleMover
        ? createVehicleFootprint(from.x, from.z, startYaw, 1.2, 0.58)
        : null;
      for (let step = 1; step <= steps; step++) {
        const progress = step / steps;
        const x = from.x + (to.x - from.x) * progress;
        const z = from.z + (to.z - from.z) * progress;
        const vehicleFootprint = isVehicleMover
          ? createVehicleFootprint(x, z, startYaw + yawDelta * progress, 1.2, 0.58)
          : null;
        const cellKey = `${Math.floor(x / NPC_COLLISION_GRID_CELL_SIZE)},${Math.floor(z / NPC_COLLISION_GRID_CELL_SIZE)}`;
        const nearbyBoxes = npcEnvironmentCollisionGrid.get(cellKey) || [];
        for (let i = 0; i < nearbyBoxes.length; i++) {
          const box = nearbyBoxes[i];
          if (box.maxY <= bodyBottom || box.minY >= bodyTop) continue;
          if (vehicleFootprint) {
            if (vehicleFootprintIntersectsAabb(vehicleFootprint, box, 0.08)) {
              const startedInside = vehicleFootprintIntersectsAabb(startVehicleFootprint, box, 0.08);
              const boxCenterX = (box.minX + box.maxX) / 2;
              const boxCenterZ = (box.minZ + box.maxZ) / 2;
              const startDistance = Math.hypot(from.x - boxCenterX, from.z - boxCenterZ);
              const endDistance = Math.hypot(x - boxCenterX, z - boxCenterZ);
              if (!startedInside || endDistance <= startDistance + 0.015) return true;
              break;
            }
            continue;
          }
          const minX = box.minX - effectiveBodyRadius, maxX = box.maxX + effectiveBodyRadius;
          const minZ = box.minZ - effectiveBodyRadius, maxZ = box.maxZ + effectiveBodyRadius;
          if (x > minX && x < maxX && z > minZ && z < maxZ) {
            const startedInside = from.x > minX && from.x < maxX && from.z > minZ && from.z < maxZ;
            const boxCenterX = (minX + maxX) / 2;
            const boxCenterZ = (minZ + maxZ) / 2;
            const startDistance = Math.hypot(from.x - boxCenterX, from.z - boxCenterZ);
            const endDistance = Math.hypot(to.x - boxCenterX, to.z - boxCenterZ);
            if (!startedInside || endDistance <= startDistance + 0.015) return true;
            break; // The NPC was already clipped by a prior route; allow it to step out.
          }
        }
        const nearbyPlots = npcPlotCollisionGrid.get(cellKey) || [];
        for (let i = 0; i < nearbyPlots.length; i++) {
          const entry = nearbyPlots[i];
          const plot = entry.plot;
          if (plot.id === allowedPlotId) continue;
          if (vehicleFootprint) {
            const plotFootprint = createVehicleFootprint(plot.x, plot.z, -(plot.rot || 0), entry.halfDepth, entry.halfWidth);
            if (vehicleFootprintsOverlap(vehicleFootprint, plotFootprint, 0.08)) return true;
            continue;
          }
          const dx = x - plot.x;
          const dz = z - plot.z;
          const localX = dx * entry.cos - dz * entry.sin;
          const localZ = dx * entry.sin + dz * entry.cos;
          if (Math.abs(localX) < entry.halfWidth + bodyRadius && Math.abs(localZ) < entry.halfDepth + bodyRadius) return true;
        }
        if (actor?.isTenant && !isTenantAllowedAtSecurityPost(actor) && !isVehicleMover) {
          const pad = bodyRadius;
          const minX = SECURITY_POST_RESTRICTED_ZONE.minX - pad;
          const maxX = SECURITY_POST_RESTRICTED_ZONE.maxX + pad;
          const minZ = SECURITY_POST_RESTRICTED_ZONE.minZ - pad;
          const maxZ = SECURITY_POST_RESTRICTED_ZONE.maxZ + pad;
          if (x > minX && x < maxX && z > minZ && z < maxZ) {
            const startedInside = from.x > minX && from.x < maxX && from.z > minZ && from.z < maxZ;
            if (!startedInside) return true;
            const centerX = (minX + maxX) / 2;
            const centerZ = (minZ + maxZ) / 2;
            if (Math.hypot(x - centerX, z - centerZ) <= Math.hypot(from.x - centerX, from.z - centerZ) + 0.015) return true;
          }
        }
        if (isNonTenantNpc(actor)) {
          for (const box of KOS_EXCLUSION_BOXES) {
            const pad = bodyRadius;
            const minX = box.minX - pad, maxX = box.maxX + pad;
            const minZ = box.minZ - pad, maxZ = box.maxZ + pad;
            if (x <= minX || x >= maxX || z <= minZ || z >= maxZ) continue;
            const startedInside = from.x > minX && from.x < maxX && from.z > minZ && from.z < maxZ;
            if (!startedInside) return true;
            const centerX = (minX + maxX) / 2;
            const centerZ = (minZ + maxZ) / 2;
            if (Math.hypot(x - centerX, z - centerZ) <= Math.hypot(from.x - centerX, from.z - centerZ) + 0.015) return true;
          }
        }
      }
      if (mover !== actor?.mesh) {
        const movingStartFootprint = createVehicleFootprint(from.x, from.z, startYaw, 1.2, 0.58);
        const movingEndFootprint = createVehicleFootprint(to.x, to.z, targetYaw, 1.2, 0.58);
        const overlapsOtherVehicle = (position, yaw, halfLength, halfWidth) => {
          const otherFootprint = createVehicleFootprint(position.x, position.z, yaw, halfLength, halfWidth);
          const overlapsAtStart = vehicleFootprintsOverlap(movingStartFootprint, otherFootprint, 0.08);
          if (!vehicleFootprintsOverlap(movingEndFootprint, otherFootprint, 0.08)) return false;
          const beforeGap = Math.hypot(from.x - position.x, from.z - position.z);
          const afterGap = Math.hypot(to.x - position.x, to.z - position.z);
          return !overlapsAtStart || afterGap < beforeGap - 0.015;
        };
        for (const vehicle of state.vehicles || []) {
          if (overlapsOtherVehicle(
            vehicle.mesh.position,
            (vehicle.mesh.rotation?.y || 0) + (vehicle.isCar ? Math.PI / 2 : 0),
            vehicle.isCar ? 2.2 : 0.72,
            vehicle.isCar ? 0.90 : 0.58
          )) return true;
        }
        for (const rider of state.kampungRiders || []) {
          if (overlapsOtherVehicle(rider.mesh.position, rider.mesh.rotation?.y || 0, 1.0, 0.58)) return true;
        }
        for (const npc of state.npcs || []) {
          if (npc === actor || !npc.motoGroup) continue;
          if (overlapsOtherVehicle(npc.motoGroup.position, npc.motoGroup.rotation?.y || 0, 1.2, 0.58)) return true;
        }
      }
      return false;
    }

    const findNpcObstacleDetour = createNpcObstacleDetourPlanner({
      THREE,
      isNpcGroundStepBlocked
    });

    function tryRerouteNpcWithoutTeleport(actor, target, allowedPlotId = null, mover = actor?.mesh) {
      if (!actor || !target || !mover?.position) return false;
      const waypoints = findNpcObstacleDetour(actor, mover.position.clone(), target, allowedPlotId, mover);
      if (waypoints && waypoints.length > 0) {
        actor.npcObstacleDetour = {
          targetX: target.x,
          targetZ: target.z,
          allowedPlotId,
          mover,
          waypoints
        };
        actor.pathBlockedTime = 0;
        return true;
      }
      return false;
    }

    function moveNpcTowardPoint(actor, target, dt, speed = actor.speed, allowedPlotId = null, mover = actor.mesh) {
      const position = mover.position;
      const isVehicleMover = mover !== actor?.mesh;
      const tokenActorKey = actor?.isFoodCourier ? 'courier' : (isVehicleMover ? 'vehicle' : 'pedestrian');
      syncMovementTokenProgress(actor, {
        kind: isVehicleMover ? 'vehicle' : 'pedestrian',
        actorKey: tokenActorKey,
        nowSec: movementTokenClockSec,
        pos: position,
        minProgress: isVehicleMover ? 0.16 : 0.10,
        onExpire: () => {
          actor.npcObstacleDetour = null;
          actor.pathBlockedTime = 0;
          actor.stuckTimer = 0;
          actor.cleanupStuckTimer = 0;
          actor.leavingStuckTime = 0;
          if (actor.lastPos && actor.mesh?.position) actor.lastPos.copy(actor.mesh.position);
          tryRerouteNpcWithoutTeleport(actor, target, allowedPlotId, mover);
        }
      });
      const dx = target.x - position.x;
      const dz = target.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.16) {
        const endpoint = { x: target.x, y: target.y, z: target.z };
        if (!isNpcGroundStepBlocked(actor, position, endpoint, allowedPlotId, mover)) {
          position.x = target.x;
          position.z = target.z;
          actor.npcObstacleDetour = null;
          actor.pathBlockedTime = 0;
          actor.npcPathTarget = null;
          position.y += (target.y - position.y) * Math.min(1, dt * 8);
          return true;
        }
      }

      if (!actor.npcPathTarget ||
          Math.hypot(actor.npcPathTarget.x - target.x, actor.npcPathTarget.z - target.z) > 0.2) {
        actor.npcPathTarget = { x: target.x, z: target.z };
        actor.pathBlockedTime = 0;
      }

      const detour = actor.npcObstacleDetour;
      if (detour && (
        detour.mover !== mover ||
        detour.allowedPlotId !== allowedPlotId ||
        Math.hypot(detour.targetX - target.x, detour.targetZ - target.z) > 0.2
      )) {
        actor.npcObstacleDetour = null;
        actor.pathBlockedTime = 0;
      }

      if (actor.npcObstacleDetour?.waypoints.length) {
        const waypoint = actor.npcObstacleDetour.waypoints[0];
        const detourDx = waypoint.x - position.x;
        const detourDz = waypoint.z - position.z;
        const detourDistance = Math.hypot(detourDx, detourDz);
        if (detourDistance < 0.16) {
          actor.npcObstacleDetour.waypoints.shift();
          if (!actor.npcObstacleDetour.waypoints.length) actor.npcObstacleDetour = null;
          return false;
        }
        const detourStep = Math.min(detourDistance, speed * dt);
        const detourFrom = position.clone();
        const detourTo = {
          x: position.x + detourDx / detourDistance * detourStep,
          y: waypoint.y,
          z: position.z + detourDz / detourDistance * detourStep
        };
        if (isNpcGroundStepBlocked(actor, detourFrom, detourTo, allowedPlotId, mover)) {
          actor.npcObstacleDetour = null;
          actor.pathBlockedTime = (actor.pathBlockedTime || 0) + dt;
        } else {
          position.x = detourTo.x;
          position.z = detourTo.z;
          position.y += (waypoint.y - position.y) * Math.min(1, dt * 8);
          mover.rotation.y = Math.atan2(detourTo.x - detourFrom.x, detourTo.z - detourFrom.z);
          return false;
        }
      }

      const step = Math.min(distance, speed * dt);
      const directionX = dx / distance;
      const directionZ = dz / distance;
      const sideX = -directionZ;
      const sideZ = directionX;
      // Keep the passing side consistent so two NPCs walking toward each other
      // choose opposite world-space sides instead of mirroring into a deadlock.
      const side = 1;
      const detourStep = step * 0.72;
      const direct = { x: position.x + directionX * step, z: position.z + directionZ * step };
      const candidates = mover !== actor?.mesh ? [direct] : [
        direct,
        { x: position.x + directionX * step * 0.7 + sideX * detourStep, z: position.z + directionZ * step * 0.7 + sideZ * detourStep },
        { x: position.x + sideX * detourStep, z: position.z + sideZ * detourStep },
        { x: position.x + directionX * step * 0.7 - sideX * detourStep, z: position.z + directionZ * step * 0.7 - sideZ * detourStep },
        { x: position.x - sideX * detourStep, z: position.z - sideZ * detourStep },
        { x: position.x + directionX * step, z: position.z },
        { x: position.x, z: position.z + directionZ * step }
      ];
      const from = position.clone();
      const next = candidates.find((candidate) => !isNpcGroundStepBlocked(actor, from, { ...candidate, y: target.y }, allowedPlotId, mover));
      if (!next) {
        actor.pathBlockedTime = (actor.pathBlockedTime || 0) + dt;
        if (actor.pathBlockedTime >= 0.35) {
          const waypoints = findNpcObstacleDetour(actor, from, target, allowedPlotId, mover);
          actor.pathBlockedTime = 0;
          if (waypoints.length) {
            actor.npcObstacleDetour = {
              targetX: target.x,
              targetZ: target.z,
              allowedPlotId,
              mover,
              waypoints
            };
          }
        }
        return false;
      }
      position.x = next.x;
      position.z = next.z;
      position.y += (target.y - position.y) * Math.min(1, dt * 8);
      mover.rotation.y = Math.atan2(next.x - from.x, next.z - from.z);
      const remainingDistance = Math.hypot(target.x - position.x, target.z - position.z);
      if (remainingDistance >= distance - 0.015) actor.pathBlockedTime = (actor.pathBlockedTime || 0) + dt;
      else actor.pathBlockedTime = 0;
      if (actor.pathBlockedTime >= 0.35) {
        const waypoints = findNpcObstacleDetour(actor, position.clone(), target, allowedPlotId, mover);
        actor.pathBlockedTime = 0;
        if (waypoints.length) {
          actor.npcObstacleDetour = {
            targetX: target.x,
            targetZ: target.z,
            allowedPlotId,
            mover,
            waypoints
          };
        }
      }
      return remainingDistance < 0.03;
    }
    function isSafeForTree(x, z, pad = 2.0) {
      for (let i = 0; i < protectedRoadRects.length; i++) {
        const r = protectedRoadRects[i];
        if (x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad) return false;
      }
      return true;
    }

    function renderSecurityPost() {
      if (!securityPostUpgradeGroup) return;
      const oldBulbs = securityPostUpgradeGroup.userData.lampBulbs || [];
      for (const oldMat of oldBulbs) {
        const idx = streetLampBulbs.indexOf(oldMat);
        if (idx !== -1) streetLampBulbs.splice(idx, 1);
      }
      for (const child of [...securityPostUpgradeGroup.children]) {
        securityPostUpgradeGroup.remove(child);
        const disposeObject = (o) => {
          o.geometry?.dispose?.();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.filter((m) => m && !Object.values(MAT).includes(m)).forEach((m) => {
            m.map?.dispose?.();
            m.dispose?.();
          });
        };
        if (child.traverse) child.traverse(disposeObject);
        else disposeObject(child);
      }
      securityPostDoorPivot = null;
      securityPostUpgradeGroup.userData.lampBulbs = [];
      securityPostUpgradeGroup.userData.cctvHeads = [];
      securityPostUpgradeGroup.userData.recLedMats = [];
      securityPostUpgradeGroup.userData.sirenMat = null;
      securityPostUpgradeGroup.userData.sirenLight = null;
      securityPostUpgradeGroup.userData.ledTrimMats = [];
      securityRebarMeshes.forEach((mesh) => { mesh.visible = state.securityLevel === 0; });
      if (securitySandMesh) securitySandMesh.visible = state.securityLevel === 0;

      const addMesh = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0, parent = securityPostUpgradeGroup) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };

      if (state.securityLevel >= 1) {
        // Level 1: Dinding permanen, jendela kaca menghadap gerbang, pintu samping, meja jaga, atap & papan POS SECURITY
        const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
        const roofColor = state.securityLevel >= 3 ? 0x0f766e : state.securityLevel === 2 ? 0x1e40af : 0x1e3a8a;
        const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.42, metalness: 0.28 });
        const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.48, roughness: 0.08, metalness: 0.45 });
        const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.4 });
        // Dinding belakang & kiri-kanan bawah
        addMesh(new THREE.BoxGeometry(2.45, 2.05, 0.14), plasterMat, 0, 1.15, -1.04);
        addMesh(new THREE.BoxGeometry(0.14, 2.05, 2.15), plasterMat, -1.16, 1.15, 0);
        addMesh(new THREE.BoxGeometry(0.14, 1.0, 2.15), plasterMat, 1.16, 0.62, 0);
        addMesh(new THREE.BoxGeometry(0.14, 0.35, 2.15), plasterMat, 1.16, 2.0, 0);
        addMesh(new THREE.BoxGeometry(0.06, 0.78, 1.85), winMat, 1.16, 1.48, 0);
        // Dinding depan dengan bukaan pintu kanan (lebih lega agar NPC Security tidak terjepit)
        addMesh(new THREE.BoxGeometry(1.34, 1.02, 0.14), plasterMat, -0.49, 0.63, 1.04);
        addMesh(new THREE.BoxGeometry(1.34, 0.36, 0.14), plasterMat, -0.49, 2.0, 1.04);
        addMesh(new THREE.BoxGeometry(0.06, 0.76, 1.16), winMat, -0.49, 1.48, 1.04, 0, Math.PI / 2, 0);
        addMesh(new THREE.BoxGeometry(1.03, 0.36, 0.14), plasterMat, 0.68, 2.0, 1.04);
        // Meja jaga & kursi (abaikan kolisi agar satpam bebas bergerak di dalam pos sempit)
        const deskMesh = addMesh(new THREE.BoxGeometry(0.72, 0.08, 1.05), MAT.wood, 0.65, 0.85, -0.90);
        deskMesh.userData.npcCollisionIgnore = true;
        const chairMesh = addMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), MAT.steel, 0.12, 0.34, -0.90);
        chairMesh.userData.npcCollisionIgnore = true;
        // Pintu berengsel dapat dibuka agar Satpam melewati bukaan, bukan menembus dinding.
        securityPostDoorPivot = new THREE.Group();
        securityPostDoorPivot.position.set(0.22, 0.12, 1.04);
        securityPostDoorPivot.userData.npcCollisionIgnore = true;
        const securityDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.72, 0.06), MAT.woodDark);
        securityDoorLeaf.position.set(0.42, 0.86, 0);
        securityDoorLeaf.castShadow = true;
        securityPostDoorPivot.add(securityDoorLeaf);
        securityPostUpgradeGroup.add(securityPostDoorPivot);
        // Atap overhang modern
        addMesh(new THREE.BoxGeometry(3.25, 0.18, 2.95), roofMat, 0, 2.26, 0);
        addMesh(new THREE.BoxGeometry(3.32, 0.08, 3.02), MAT.trimWhite, 0, 2.38, 0);
        // Papan nama POS SECURITY resolusi tinggi
        const pc = document.createElement('canvas'); pc.width = 512; pc.height = 128;
        const pg = pc.getContext('2d');
        pg.fillStyle = state.securityLevel >= 3 ? '#022c22' : '#0f172a'; pg.fillRect(0, 0, 512, 128);
        pg.strokeStyle = state.securityLevel >= 3 ? '#34d399' : state.securityLevel === 2 ? '#38bdf8' : '#10b981';
        pg.lineWidth = 10; pg.strokeRect(6, 6, 500, 116);
        pg.fillStyle = state.securityLevel >= 3 ? '#a7f3d0' : '#6ee7b7';
        pg.font = '900 50px Inter, sans-serif'; pg.textAlign = 'center';
        pg.fillText('POS SECURITY', 256, state.securityLevel >= 2 ? 68 : 80);
        if (state.securityLevel >= 2) {
          pg.fillStyle = state.securityLevel >= 3 ? '#fde047' : '#7dd3fc';
          pg.font = '800 24px Inter, sans-serif';
          pg.fillText(state.securityLevel >= 3 ? 'COMMAND CENTER • CCTV 24 JAM' : 'AREA DIAWASI CCTV 24 JAM', 256, 106);
        }
        const pTex = new THREE.CanvasTexture(pc); pTex.colorSpace = THREE.SRGBColorSpace;
        if (typeof MAX_TEX_ANISO !== 'undefined') pTex.anisotropy = MAX_TEX_ANISO;
        addMesh(
          new THREE.BoxGeometry(2.15, 0.52, 0.08),
          new THREE.MeshStandardMaterial({
            map: pTex,
            emissive: state.securityLevel >= 3 ? 0x059669 : 0x064e3b,
            emissiveIntensity: state.securityLevel >= 3 ? 0.55 : 0.28
          }),
          0, 2.70, 1.28
        );
        // Lis plint gelap bagian bawah pos
        addMesh(new THREE.BoxGeometry(2.56, 0.16, 2.26), trimDarkMat, 0, 0.16, 0);
        // Lampu teras pos
        const lMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfef08a, emissiveIntensity: 0.45 });
        addMesh(new THREE.SphereGeometry(0.11, 10, 8), lMat, 1.28, 2.15, 1.22);
        streetLampBulbs.push(lMat);
        securityPostUpgradeGroup.userData.lampBulbs.push(lMat);
      }

      if (state.securityLevel >= 2) {
        // Level 2: 2 kamera CCTV aktif memindai + lampu indikator merah + lampu sorot parkiran + AC outdoor + layar CCTV + plakat
        const camMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.6 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.35 });
        addMesh(new THREE.BoxGeometry(3.38, 0.08, 0.08), stripeMat, 0, 2.34, 1.52);
        addMesh(new THREE.BoxGeometry(0.08, 0.08, 3.06), stripeMat, 1.66, 2.34, 0);

        // Kamera CCTV berartikulasi (bisa menoleh memindai gerbang & parkiran)
        const mountCamera = (mx, my, mz, baseYaw) => {
          addMesh(new THREE.CylinderGeometry(0.032, 0.038, 0.44, 8), MAT.steel, mx, my - 0.18, mz);
          const head = new THREE.Group();
          head.position.set(mx, my + 0.04, mz);
          head.userData.baseYaw = baseYaw;
          head.rotation.y = baseYaw;
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.19), camMat);
          body.position.set(0.12, 0, 0);
          body.rotation.z = -0.22;
          const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85 }));
          lens.rotation.z = Math.PI / 2; lens.position.set(0.30, -0.04, 0);
          const ledMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4 });
          const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), ledMat);
          recLed.position.set(0.28, 0.055, 0.08);
          head.add(body, lens, recLed);
          securityPostUpgradeGroup.add(head);
          securityPostUpgradeGroup.userData.cctvHeads.push(head);
          securityPostUpgradeGroup.userData.recLedMats.push(ledMat);
        };
        mountCamera(1.52, 2.34, 1.25, -0.45);
        mountCamera(-1.38, 2.34, 0.85, -2.35);

        // Lampu sorot keamanan mengarah ke area gerbang & parkiran
        const spotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 0.9 });
        addMesh(new THREE.BoxGeometry(0.52, 0.16, 0.24), spotMat, 1.48, 2.45, 0.05);
        addMesh(new THREE.BoxGeometry(0.52, 0.16, 0.24), spotMat, -0.25, 2.45, -1.42);
        streetLampBulbs.push(spotMat);
        securityPostUpgradeGroup.userData.lampBulbs.push(spotMat);

        // Unit AC outdoor di dinding kiri pos
        addMesh(new THREE.BoxGeometry(0.24, 0.44, 0.62), MAT.trimWhite, -1.34, 1.65, -0.25);
        addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12), MAT.steel, -1.46, 1.65, -0.25, 0, 0, Math.PI / 2);

        // Layar monitor CCTV tunggal di dalam pos
        const monMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x38bdf8, emissiveIntensity: 0.72 });
        addMesh(new THREE.BoxGeometry(0.08, 0.38, 0.56), monMat, 0.72, 1.18, -0.62);
      }

      if (state.securityLevel >= 3) {
        // Level 3: Kanopi 2 tingkat modern + LED perimeter emerald + Command Center multi-monitor + panel surya + menara antena + sirine darurat berputar
        const canopyTopMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.55 });
        const solarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.18, metalness: 0.85, emissive: 0x0c4a6e, emissiveIntensity: 0.18 });
        addMesh(new THREE.BoxGeometry(3.62, 0.14, 3.30), canopyTopMat, 0, 2.52, 0);
        // Panel surya di atap
        [-0.82, 0.82].forEach((sx) => {
          addMesh(new THREE.BoxGeometry(1.22, 0.06, 1.55), solarMat, sx, 2.74, -0.15, -0.16, 0, 0);
        });
        // Strip LED emerald terang mengelilingi kanopi
        const ledTrim = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x34d399, emissiveIntensity: 1.15 });
        addMesh(new THREE.BoxGeometry(3.68, 0.08, 0.09), ledTrim, 0, 2.48, 1.66);
        addMesh(new THREE.BoxGeometry(3.68, 0.08, 0.09), ledTrim, 0, 2.48, -1.66);
        addMesh(new THREE.BoxGeometry(0.09, 0.08, 3.36), ledTrim, 1.84, 2.48, 0);
        addMesh(new THREE.BoxGeometry(0.09, 0.08, 3.36), ledTrim, -1.84, 2.48, 0);
        securityPostUpgradeGroup.userData.ledTrimMats.push(ledTrim);

        // Multi-monitor Command Center di dalam pos
        const cmdMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x38bdf8, emissiveIntensity: 0.95 });
        addMesh(new THREE.BoxGeometry(0.08, 0.44, 0.86), cmdMat, 0.82, 1.24, -0.10);
        addMesh(new THREE.BoxGeometry(0.08, 0.34, 0.44), cmdMat, 0.78, 1.66, -0.35);

        // Dome CCTV PTZ di atas kanopi + tiang antena komunikasi keamanan
        addMesh(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 }), 1.52, 2.44, -1.32, Math.PI, 0, 0);
        addMesh(new THREE.CylinderGeometry(0.025, 0.04, 1.65, 8), MAT.chrome, -1.48, 3.34, -1.25);
        addMesh(new THREE.SphereGeometry(0.075, 8, 8), ledTrim, -1.48, 4.18, -1.25);

        // Sirine / beacon darurat yang menyala & berkedip cepat saat ada maling
        const sirineMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.65 });
        addMesh(new THREE.CylinderGeometry(0.13, 0.16, 0.28, 12), sirineMat, 1.42, 2.72, 1.32);
        const sirenLight = new THREE.PointLight(0xef4444, 0, 14, 1.8);
        sirenLight.visible = false;
        sirenLight.position.set(1.42, 2.95, 1.32);
        securityPostUpgradeGroup.add(sirenLight);
        securityPostUpgradeGroup.userData.sirenMat = sirineMat;
        securityPostUpgradeGroup.userData.sirenLight = sirenLight;
      }
    }

    function updateSecurityPostEffects(tSec = performance.now() * 0.001) {
      if (!securityPostUpgradeGroup || state.securityLevel < 2) return;
      const heads = securityPostUpgradeGroup.userData.cctvHeads || [];
      heads.forEach((head, idx) => {
        const base = Number(head.userData?.baseYaw) || 0;
        head.rotation.y = base + Math.sin(tSec * 0.9 + idx * 1.9) * 0.42;
      });
      const recMats = securityPostUpgradeGroup.userData.recLedMats || [];
      const blink = Math.sin(tSec * 4.2) > 0 ? 1.8 : 0.25;
      recMats.forEach((m) => { m.emissiveIntensity = blink; });

      const sirenMat = securityPostUpgradeGroup.userData.sirenMat;
      const sirenLight = securityPostUpgradeGroup.userData.sirenLight;
      const alert = Boolean(
        state.activeThief
        || state.npcs?.some((n) => n.isPreman && ['waiting', 'confronting', 'retaliating'].includes(n.premanPhase))
      );
      if (sirenMat) {
        if (alert) {
          const flash = Math.sin(tSec * 18) > 0;
          sirenMat.color.setHex(flash ? 0xef4444 : 0x38bdf8);
          sirenMat.emissive.setHex(flash ? 0xef4444 : 0x38bdf8);
          sirenMat.emissiveIntensity = 2.8;
        } else {
          sirenMat.color.setHex(0xef4444);
          sirenMat.emissive.setHex(0xef4444);
          sirenMat.emissiveIntensity = 0.45 + Math.sin(tSec * 2.2) * 0.25;
        }
      }
      if (sirenLight) {
        sirenLight.intensity = alert ? (Math.sin(tSec * 18) > 0 ? 9 : 2.5) : 0;
        sirenLight.visible = alert;
        if (alert) sirenLight.color.setHex(Math.sin(tSec * 18) > 0 ? 0xef4444 : 0x38bdf8);
      }
    }

    function setSecurityPostDoorOpen(isOpen) {
      if (!securityPostDoorPivot) return;
      securityPostDoorPivot.rotation.y = isOpen ? Math.PI / 2 : 0;
    }

    function renderPortalGate() {
      if (!portalGroup) return;
      for (const child of [...portalGroup.children]) {
        portalGroup.remove(child);
        if (child.traverse) child.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
        else child.geometry?.dispose();
      }
      portalArmGroup = null;
      portalLedMat = null;
      if (state.portalLevel <= 0) return;

      const isAuto = state.portalLevel >= 2;
      // Tiang pivot di sisi kiri gerbang (X: 11.75, Z: 9.7) membentang 6.45m menuju pilar kanan
      const baseX = 11.78, baseZ = 9.70;
      const cabColor = isAuto ? 0xf97316 : 0x1e293b;
      const cabMat = new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.35, metalness: 0.45 });
      const cab = new THREE.Mesh(
        isAuto ? new THREE.BoxGeometry(0.54, 1.25, 0.46) : new THREE.BoxGeometry(0.30, 1.12, 0.30),
        cabMat
      );
      cab.position.set(baseX, isAuto ? 0.625 : 0.56, baseZ);
      cab.castShadow = true;
      portalGroup.add(cab);

      if (isAuto) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.10, 0.50), MAT.ceramicWhite);
        cap.position.set(baseX, 1.28, baseZ); portalGroup.add(cap);
        portalLedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.1 });
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.52), portalLedMat);
        led.position.set(baseX, 1.05, baseZ); portalGroup.add(led);
        // Strip kuning stop di depan gerbang (tanpa tiang hitam di trotoar).
        const stopLine = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        stopLine.rotation.x = -Math.PI / 2; stopLine.position.set(GATE_CENTER_X, 0.052, baseZ + 0.95); portalGroup.add(stopLine);
      }

      // Tiang sandaran ujung kanan
      const restPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), isAuto ? MAT.ceramicWhite : MAT.steel);
      restPost.position.set(18.22, 0.475, baseZ); portalGroup.add(restPost);

      // Lengan palang pintu bergaris (kuning-hitam manual / merah-putih otomatis)
      const armPivot = new THREE.Group();
      armPivot.position.set(baseX, 0.98, baseZ + 0.02);
      const armLen = 6.45;
      const segs = 10;
      const segW = armLen / segs;
      const cA = new THREE.MeshStandardMaterial({ color: isAuto ? 0xffffff : 0xfacc15, roughness: 0.35, emissive: isAuto ? 0x111111 : 0x000000 });
      const cB = new THREE.MeshStandardMaterial({ color: isAuto ? 0xef4444 : 0x0f172a, roughness: 0.4 });
      for (let i = 0; i < segs; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.11, 0.07), i % 2 === 0 ? cA : cB);
        seg.position.set(segW * (i + 0.5), 0, 0);
        seg.castShadow = true;
        armPivot.add(seg);
      }
      if (!isAuto) {
        // Pemberat (counterweight) & gagang/tuas manual pengangkat palang di sisi kiri (dekat pos security)
        const cw = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.22), MAT.steel);
        cw.position.set(-0.32, 0, 0); armPivot.add(cw);
        const leverStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), MAT.steel);
        leverStem.position.set(-0.56, 0.22, 0); leverStem.rotation.z = 0.22; armPivot.add(leverStem);
        const leverGrip = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 0.08), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }));
        leverGrip.position.set(-0.63, 0.48, 0); armPivot.add(leverGrip);
        // Tiang kait pengunci manual di tiang pivot
        const lockBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.14), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
        lockBox.position.set(baseX - 0.18, 0.78, baseZ + 0.05); portalGroup.add(lockBox);
      }
      armPivot.rotation.z = state.portalCurrentAngle || 0;
      // Palang bergerak; collision cache statisnya akan tetap tertutup sesudah animasi mengangkat.
      armPivot.userData.npcCollisionIgnore = true;
      portalGroup.add(armPivot);
      portalArmGroup = armPivot;
    }

    function createHipRoofMesh(hx, hz, ridgeHalf, h, mat) {
      const geo = new THREE.BufferGeometry();
      const rh = Math.max(0.05, Math.min(hx - 0.1, ridgeHalf));
      const p = [
        -hx, 0, hz,   hx, 0, hz,    rh, h, 0,
        -hx, 0, hz,   rh, h, 0,    -rh, h, 0,
         hx, 0,-hz,  -hx, 0,-hz,   -rh, h, 0,
         hx, 0,-hz,  -rh, h, 0,     rh, h, 0,
        -hx, 0,-hz,  -hx, 0, hz,   -rh, h, 0,
         hx, 0, hz,   hx, 0,-hz,    rh, h, 0
      ];
      const u = [
        0,0, 4,0, 3.2,2,  0,0, 3.2,2, 0.8,2,
        0,0, 4,0, 3.2,2,  0,0, 3.2,2, 0.8,2,
        0,0, 2,0, 1,2,
        0,0, 2,0, 1,2
      ];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }

    function buildEnvironment() {
      setStatus('Membangun Komplek Kos, Perkampungan, Sawah & Gunung...', 52);
      protectedRoadRects.length = 0;

      registerRoadRect(KAMPUNG_MAP_BOUNDS.minX, KAMPUNG_MAP_BOUNDS.maxX, 9.6, 22.8);
      KAMPUNG_V_ROADS.forEach((rx) => registerRoadRect(rx - KAMPUNG_ROAD_W / 2, rx + KAMPUNG_ROAD_W / 2, -111.4, 12.7));
      registerRoadRect(KAMPUNG_CENTER_V_ROAD - KAMPUNG_ROAD_W / 2, KAMPUNG_CENTER_V_ROAD + KAMPUNG_ROAD_W / 2, -111.4, -33.4);
      KAMPUNG_H_ROADS.forEach((rz) => registerRoadRect(KAMPUNG_MAP_BOUNDS.minX, KAMPUNG_MAP_BOUNDS.maxX, rz - KAMPUNG_ROAD_W / 2, rz + KAMPUNG_ROAD_W / 2));

      // Dasar pelataran kampung (diisi penuh kavling kampung tanpa canvas kosong tersisa)
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(154, 124.1), MAT.kampungBase);
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(1.0, -0.10, -49.35);
      ground.receiveShadow = true;
      scene.add(ground);

      // Dasar tanah sawah selatan
      const sawahGround = new THREE.Mesh(new THREE.PlaneGeometry(154, 145), MAT.soil);
      sawahGround.rotation.x = -Math.PI / 2;
      sawahGround.position.set(1.0, -0.095, 93);
      sawahGround.receiveShadow = true;
      scene.add(sawahGround);

      // Halaman conblock komplek kos
      const yard = new THREE.Mesh(new THREE.BoxGeometry(44.0, 0.14, 42.7), MAT.conblock);
      yard.position.set(1.0, -0.03, -11.85);
      yard.receiveShadow = true;
      scene.add(yard);

      // Marka parkir mobil kanan depan (parkiran motor dibuat dinamis per blok sesuai jumlah kamar)
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.8 });
      for (let i = 0; i <= 5; i++) {
        const cMark = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.10), lineMat);
        cMark.rotation.x = -Math.PI / 2; cMark.position.set(18.8, 0.045, -6.2 + i * 2.8); scene.add(cMark);
      }

      // Calon pos jaga setengah jadi di dekat gerbang
      securityPostGroup = new THREE.Group();
      securityPostGroup.position.set(8.0, 0.04, 7.45);
      securityPostGroup.rotation.y = Math.PI / 2;
      securityPostUpgradeGroup = new THREE.Group();
      const pjFloor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.4), MAT.concrete);
      pjFloor.position.y = 0.06; securityPostGroup.add(pjFloor);
      const pjBrick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 2.2), MAT.brick);
      pjBrick.position.set(-1.18, 0.72, 0); pjBrick.castShadow = true; securityPostGroup.add(pjBrick);
      securityRebarMeshes.length = 0;
      [[-1.18, -1.08], [-1.18, 1.08], [1.18, -1.08], [1.18, 1.08]].forEach(([cx, cz]) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.65, 0.22), MAT.concrete);
        col.position.set(cx, 0.82, cz); securityPostGroup.add(col);
        for (let r = 0; r < 2; r++) {
          const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 5), MAT.rebar);
          rb.position.set(cx + (r - 0.5) * 0.08, 1.9, cz);
          securityPostGroup.add(rb);
          securityRebarMeshes.push(rb);
        }
      });
      securitySandMesh = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.35, 10), new THREE.MeshStandardMaterial({ color: 0xc8b48c, roughness: 0.96 }));
      securitySandMesh.position.set(0.2, 0.24, 0.2); securityPostGroup.add(securitySandMesh);
      securityPostGroup.add(securityPostUpgradeGroup);
      scene.add(securityPostGroup);
      const securityHit = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 4.0, 3.0),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      securityHit.position.set(8.0, 2.0, 7.45);
      securityHit.userData.securityPost = true;
      securityHit.userData.npcCollisionIgnore = true;
      scene.add(securityHit);
      securityPostClickables.push(securityHit);
      portalGroup = new THREE.Group();
      scene.add(portalGroup);
      renderSecurityPost();
      renderPortalGate();

      // Apron landai gerbang & grill drainase
      const apron = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.12, 3.4), MAT.conblock);
      apron.position.set(GATE_CENTER_X, -0.02, 11.15); apron.receiveShadow = true; scene.add(apron);
      const grill = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.05, 0.42), MAT.steel);
      grill.position.set(GATE_CENTER_X, 0.04, 12.48); scene.add(grill);

      // Garis penunjuk gang tengah di antara kolom blok kos kiri & kanan
      const gangLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 });
      [-1.55, 1.55].forEach((ox) => {
        const gLine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 35.0), gangLineMat);
        gLine.rotation.x = -Math.PI / 2;
        gLine.position.set(GANG_CENTER_X + ox, 0.045, -13.0);
        scene.add(gLine);
      });

      // Pagar & tembok keliling komplek kos
      const wallBaseH = 0.85;
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 43.1), MAT.wall);
      wallL.position.set(-21.2, 1.1, -11.85); wallL.castShadow = true; wallL.receiveShadow = true; scene.add(wallL);
      const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 43.1), MAT.wall);
      wallR.position.set(23.2, 1.1, -11.85); wallR.castShadow = true; wallR.receiveShadow = true; scene.add(wallR);
      const wallN = new THREE.Mesh(new THREE.BoxGeometry(44.7, 2.2, 0.32), MAT.wall);
      wallN.position.set(1.0, 1.1, -33.4); wallN.castShadow = true; wallN.receiveShadow = true; scene.add(wallN);

      // Tembok depan + pagar besi (terbuka di area gerbang X: 11.2 .. 18.8)
      // Sisakan akses bersih di sisi kiri gerbang menuju Pos Security; panel gelap tidak menutup jalur kendaraan.
      const fWallL = new THREE.Mesh(new THREE.BoxGeometry(32.4, wallBaseH, 0.32), MAT.wall);
      fWallL.position.set(-5.0, wallBaseH / 2, 9.7); fWallL.castShadow = true; fWallL.receiveShadow = true; scene.add(fWallL);
      const fRailL = new THREE.Mesh(new THREE.BoxGeometry(32.2, 0.95, 0.08), MAT.steel);
      fRailL.position.set(-5.0, wallBaseH + 0.50, 9.7); scene.add(fRailL);
      for (let px = -20.5; px <= 10.5; px += 4.5) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 0.45), MAT.trimWhite);
        pil.position.set(px, 1.05, 9.7); pil.castShadow = true; scene.add(pil);
      }

      const fWallR = new THREE.Mesh(new THREE.BoxGeometry(4.4, wallBaseH, 0.32), MAT.wall);
      fWallR.position.set(21.0, wallBaseH / 2, 9.7); fWallR.castShadow = true; scene.add(fWallR);
      const fRailR = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 0.08), MAT.steel);
      fRailR.position.set(21.0, wallBaseH + 0.50, 9.7); scene.add(fRailR);

      // Pilar gerbang utama, daun pagar terbuka, & papan nama KOS SEJAHTERA
      [11.2, 18.8].forEach((gx) => {
        const gPil = new THREE.Mesh(new THREE.BoxGeometry(0.68, 3.6, 0.68), MAT.stone);
        gPil.position.set(gx, 1.8, 9.7); gPil.castShadow = true; scene.add(gPil);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.20, 0.84), MAT.trimWhite);
        cap.position.set(gx, 3.7, 9.7); scene.add(cap);
      });
      const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.36, 0.52), MAT.steel);
      gateBeam.position.set(GATE_CENTER_X, 3.65, 9.7); gateBeam.castShadow = true; scene.add(gateBeam);

      const gc = document.createElement('canvas'); gc.width = 512; gc.height = 112;
      kosSignContext = gc.getContext('2d');
      kosSignTexture = new THREE.CanvasTexture(gc);
      kosSignTexture.colorSpace = THREE.SRGBColorSpace;
      updateKosSignboard(state.kosName);
      const signBox = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.15, 0.16),
        new THREE.MeshStandardMaterial({ map: kosSignTexture, emissive: 0x332700, emissiveIntensity: 0.25 })
      );
      signBox.position.set(GATE_CENTER_X, 3.85, 9.95); scene.add(signBox);

      // Baliho besar sewa iklan di depan kos (sisi kiri gerbang, menghadap jalan raya)
      (() => {
        const adGroup = new THREE.Group();
        adGroup.userData.npcCollisionIgnore = true;
        adGroup.userData.frontAdBillboard = true;
        const adCanvas = document.createElement('canvas');
        adCanvas.width = 1024;
        adCanvas.height = 512;
        const actx = adCanvas.getContext('2d');
        if (actx) {
          const grad = actx.createLinearGradient(0, 0, 1024, 512);
          grad.addColorStop(0, '#0f172a');
          grad.addColorStop(0.55, '#1e3a8a');
          grad.addColorStop(1, '#0f766e');
          actx.fillStyle = grad;
          actx.fillRect(0, 0, 1024, 512);
          actx.strokeStyle = '#facc15';
          actx.lineWidth = 22;
          actx.strokeRect(18, 18, 988, 476);
          actx.fillStyle = 'rgba(250, 204, 21, 0.16)';
          actx.fillRect(64, 58, 896, 86);
          actx.fillStyle = '#fde047';
          actx.textAlign = 'center';
          actx.textBaseline = 'middle';
          actx.font = 'bold 42px Inter, sans-serif';
          actx.fillText('MEDIA PROMOSI STRATEGIS', 512, 102);
          actx.fillStyle = '#ffffff';
          actx.font = '900 76px Inter, sans-serif';
          actx.fillText('Pasang Iklan disini', 512, 245);
          actx.fillStyle = '#facc15';
          actx.fillRect(140, 326, 744, 114);
          actx.fillStyle = '#0f172a';
          actx.font = '900 58px Inter, sans-serif';
          actx.fillText('Hub : 08515-6688-232', 512, 384);
        }
        const adTex = new THREE.CanvasTexture(adCanvas);
        adTex.colorSpace = THREE.SRGBColorSpace;
        adTex.anisotropy = MAX_TEX_ANISO;

        const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.35 });
        const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
        const faceMat = new THREE.MeshStandardMaterial({
          map: adTex,
          emissive: 0x1e293b,
          emissiveMap: adTex,
          emissiveIntensity: 0.42,
          roughness: 0.48
        });
        const frame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 0.32), frameMat);
        frame.position.set(0, 4.6, 0);
        frame.castShadow = true;
        adGroup.add(frame);

        const faceFront = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 2.92), faceMat);
        faceFront.position.set(0, 4.6, 0.18);
        adGroup.add(faceFront);

        const faceBack = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 2.92), faceMat);
        faceBack.position.set(0, 4.6, -0.18);
        faceBack.rotation.y = Math.PI;
        adGroup.add(faceBack);

        // Tiang monopole tunggal kokoh agar saat disorong menghadap kamera tidak menyentuh gapura, pagar, maupun parkiran
        const monopole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.0, 12), postMat);
        monopole.position.set(0, 1.5, 0);
        monopole.castShadow = true;
        adGroup.add(monopole);
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.11, 12), frameMat);
        flange.position.set(0, 2.95, 0);
        adGroup.add(flange);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.20, 0.62), frameMat);
        base.position.set(0, 0.10, 0);
        adGroup.add(base);

        [-1.9, 0, 1.9].forEach((lx) => {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.72), postMat);
          arm.position.set(lx, 6.22, 0.38);
          adGroup.add(arm);
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.22), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
          lamp.position.set(lx, 6.18, 0.68);
          adGroup.add(lamp);
        });
        // Pojok kiri depan di dalam area kos (bersih dari gapura x=-23.2, tembok barat x=-21.2, pagar z=9.7, dan parkiran Blok A)
        adGroup.position.set(-16.5, 0.02, 7.65);
        adGroup.rotation.y = 0.45;
        scene.add(adGroup);
      })();

      // Menara toren air di sudut belakang kanan (selaras dengan KOS_EXCLUSION_BOXES)
      const tower = new THREE.Group();
      tower.position.set(20.6, 0, -30.5);
      [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.4, 0.14), MAT.steel);
        leg.position.set(lx, 2.2, lz); leg.castShadow = true; tower.add(leg);
      });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.75), MAT.steel);
      deck.position.y = 4.4; deck.castShadow = true; tower.add(deck);
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 1.55, 16),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 })
      );
      tank.position.y = 5.25; tank.castShadow = true; tower.add(tank);
      const tankCap = new THREE.Mesh(
        new THREE.ConeGeometry(0.74, 0.32, 16),
        new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.4 })
      );
      tankCap.position.y = 6.18; tower.add(tankCap);
      scene.add(tower);

      // Jalan Raya Utama (di selatan komplek kos, utara saluran irigasi)
      const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(154, 7.9), roadMat);
      mainRoad.rotation.x = -Math.PI / 2;
      mainRoad.position.set(1.0, 0.0, 16.5);
      mainRoad.receiveShadow = true;
      scene.add(mainRoad);

      // Trotoar utara Jalan Raya + kanstin hitam-putih + jalur pemandu kuning (terbuka di gerbang)
      const buildSidewalkSpan = (minX, maxX) => {
        const w = maxX - minX;
        const cx = (minX + maxX) / 2;
        const sw = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 2.7), MAT.sidewalk);
        sw.position.set(cx, 0.02, 11.15); sw.receiveShadow = true; scene.add(sw);
        const ks = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.20), MAT.kanstin);
        ks.position.set(cx, 0.03, 12.50); ks.receiveShadow = true; scene.add(ks);
        const tac = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.22), MAT.tactile);
        tac.rotation.x = -Math.PI / 2;
        tac.position.set(cx, 0.096, 11.95); scene.add(tac);
      };
      buildSidewalkSpan(-76, 10.5);
      buildSidewalkSpan(19.5, 78);

      // Lampu jalan raya di sepanjang trotoar (menghindari bukaan gerbang & jalan kampung)
      // Dua titik lampu tepat di tengah akses depan kompleks dihilangkan agar jalur kendaraan tetap lega.
      const lampSpots = [-68, -42, -16, -2, 34, 58, 70];
      const activeStreetLightSpots = new Set([-16, -2, 34]);
      lampSpots.forEach((lx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 7), MAT.steel);
        pole.position.set(lx, 2.7, 12.18); pole.castShadow = true; scene.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 1.35), MAT.steel);
        arm.position.set(lx, 5.32, 12.82); scene.add(arm);
        const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd27d, emissiveIntensity: 0.0 });
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.56), bulbMat);
        head.position.set(lx, 5.24, 13.42); scene.add(head);
        streetLampBulbs.push(bulbMat);
        if (activeStreetLightSpots.has(lx)) {
          const light = new THREE.PointLight(0xffdca8, 0, 40, 1.35);
          light.visible = false;
          light.position.set(lx, 5.05, 13.42);
          scene.add(light);
          streetLampLights.push(light);
        }
      });
    }

    function computeKavlingPrice(variant, twoStory, x, z) {
      const baseRanges = {
        pelana:  [70_000_000, 110_000_000],
        limasan: [80_000_000, 125_000_000],
        betawi:  [90_000_000, 135_000_000],
        warung:  [105_000_000, 145_000_000],
        joglo:   [115_000_000, 155_000_000],
        tingkat: [130_000_000, 175_000_000]
      };
      const range = baseRanges[variant] || (twoStory ? [120_000_000, 170_000_000] : [60_000_000, 120_000_000]);
      // Rumah dekat jalan utama / komplek kos sedikit lebih bernilai
      const distKos = Math.hypot(x - 1.0, z + 10.0);
      const locBonus = distKos < 40 ? 1.12 : distKos < 70 ? 1.0 : 0.88;
      const raw = rand(range[0], range[1]) * locBonus;
      return Math.min(MAX_KAVLING_PURCHASE_PRICE, Math.round(raw / 5_000_000) * 5_000_000);
    }

    function markRandomUrgentKavlingSale() {
      if (Math.random() >= URGENT_KAVLING_SALE_CHANCE) return;
      const candidates = state.kavlingPlots.filter((plot) => plot.status === 'owned_npc');
      if (candidates.length === 0) return;
      const plot = pick(candidates);
      const discount = rand(0.72, 0.82);
      plot.urgentSale = true;
      plot.urgentExpiresDay = state.day + 3;
      plot.askingPrice = Math.max(5_000_000, Math.floor((plot.marketPrice * discount) / 5_000_000) * 5_000_000);
      plot.minPrice = Math.min(
        plot.askingPrice,
        Math.round((plot.askingPrice * rand(plot.personality.minPct, plot.personality.maxPct)) / 5_000_000) * 5_000_000
      );
      plot.lastOwnerMsg = `🚨 Dijual BU! Saya butuh dana cepat. Harga pasaran Rp ${fmtRp(plot.marketPrice)}, saya lepas hanya Rp ${fmtRp(plot.askingPrice)}.`;
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 96;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Tidak dapat membuat penanda kavling dijual BU.');
      context.fillStyle = '#047857';
      context.beginPath();
      context.roundRect(4, 4, 312, 88, 20);
      context.fill();
      context.strokeStyle = '#a7f3d0';
      context.lineWidth = 6;
      context.stroke();
      context.fillStyle = '#ffffff';
      context.font = 'bold 38px Inter, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('DIJUAL BU', 160, 49);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
      marker.position.set(plot.x, plot.twoStory ? 8.0 : 5.4, plot.z);
      marker.scale.set(5.4, 1.62, 1);
      marker.renderOrder = 10;
      scene.add(marker);
      plot.urgentMarker = marker;
    }

    function restoreUrgentSaleMarker(plot) {
      if (!plot || !plot.urgentSale) return;
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 96;
      const context = canvas.getContext('2d');
      if (!context) return;
      context.fillStyle = '#047857';
      context.beginPath();
      context.roundRect(4, 4, 312, 88, 20);
      context.fill();
      context.strokeStyle = '#a7f3d0';
      context.lineWidth = 6;
      context.stroke();
      context.fillStyle = '#ffffff';
      context.font = 'bold 38px Inter, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('DIJUAL BU', 160, 49);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
      marker.position.set(plot.x, plot.twoStory ? 8.0 : 5.4, plot.z);
      marker.scale.set(5.4, 1.62, 1);
      marker.renderOrder = 10;
      scene.add(marker);
      plot.urgentMarker = marker;
    }

    function createKavlingFoundationMesh(w = 7.4, d = 6.4, labelText = 'FONDASI KAVLING') {
      const g = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), MAT.concrete);
      slab.position.set(0, 0.12, 0); slab.receiveShadow = true; slab.castShadow = true; g.add(slab);
      const backBrick = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 1.0, 0.22), MAT.brick);
      backBrick.position.set(0, 0.68, -d / 2 + 0.18); backBrick.castShadow = true; g.add(backBrick);
      const sideBrick = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.78, d * 0.55), MAT.brick);
      sideBrick.position.set(-w / 2 + 0.18, 0.58, -d * 0.16); g.add(sideBrick);

      [[-w / 2 + 0.25, -d / 2 + 0.25], [w / 2 - 0.25, -d / 2 + 0.25], [-w / 2 + 0.25, d / 2 - 0.25], [w / 2 - 0.25, d / 2 - 0.25]].forEach(([cx, cz]) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 0.24), MAT.concrete);
        col.position.set(cx, 0.84, cz); col.castShadow = true; g.add(col);
        for (let r = 0; r < 2; r++) {
          const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 5), MAT.rebar);
          rb.position.set(cx + (r - 0.5) * 0.08, 1.9, cz); g.add(rb);
        }
      });

      const sand = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.52, 10), new THREE.MeshStandardMaterial({ color: 0xd0be96, roughness: 0.96 }));
      sand.position.set(-1.1, 0.48, 0.4); g.add(sand);
      const grav = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0x737882, roughness: 0.96 }));
      grav.position.set(1.2, 0.40, -0.3); g.add(grav);
      const tarp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.62), MAT.tarp);
      tarp.position.set(0.9, 0.34, 1.2); g.add(tarp);
      const bricks = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.52), MAT.brick);
      bricks.position.set(-1.4, 0.44, -1.2); g.add(bricks);

      // Papan penanda fondasi milik player
      const pc = document.createElement('canvas'); pc.width = 256; pc.height = 88;
      const pg = pc.getContext('2d');
      pg.fillStyle = '#0f172a'; pg.fillRect(0, 0, 256, 88);
      pg.strokeStyle = '#38bdf8'; pg.lineWidth = 6; pg.strokeRect(4, 4, 248, 80);
      pg.fillStyle = '#38bdf8'; pg.font = 'bold 26px Inter, sans-serif'; pg.textAlign = 'center';
      pg.fillText(labelText, 128, 38);
      pg.fillStyle = '#fde047'; pg.font = '600 18px Inter, sans-serif';
      pg.fillText('Milik Juragan • Klik Upgrade', 128, 66);
      const pTex = new THREE.CanvasTexture(pc); pTex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 0.08), new THREE.MeshStandardMaterial({ map: pTex }));
      sign.position.set(0, 1.35, d / 2 - 0.15); g.add(sign);
      return g;
    }

    const createBuiltFacilityMesh = createBuiltFacilityMeshFactory({ THREE, MAT, buildMotorcycleMesh, createHipRoofMesh, streetLampBulbs });

    // Pool material jendela & rumah kampung ringan untuk efisiensi FPS
    const _kampungWinPool = [];
    function getKampungWinMat() {
      if (_kampungWinPool.length < 3) {
        const m = makeKampungWindowMat();
        _kampungWinPool.push(m);
        kampungWindowMats.push(m);
      }
      return _kampungWinPool[Math.floor(Math.random() * _kampungWinPool.length)];
    }

    const _kampungWallColors = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xf1f5f9, 0xede9fe, 0xffedd5];
    const _kampungRoofColors = [0x9a3412, 0x7c2d12, 0x475569, 0x166534, 0x991b1b, 0x0369a1];
    const _liteWallMats = _kampungWallColors.map((c) => {
      const m = new THREE.MeshStandardMaterial({
        color: c,
        map: texLiteFacade,
        emissive: 0xffd27d,
        emissiveMap: texLiteFacadeEmissive,
        emissiveIntensity: 0.0,
        roughness: 0.85
      });
      kampungWindowMats.push(m);
      return m;
    });
    const _liteRoofMats = _kampungRoofColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 }));
    const _housePorchBulbGeo = new THREE.SphereGeometry(0.13, 6, 6);
    const _housePorchBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd27d, emissiveIntensity: 0.0, roughness: 0.25 });
    houseLampMats.push(_housePorchBulbMat);
    const _houseGlowPoolTex = makeCanvasTex(128, 128, (g, w, h) => {
      const grad = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
      grad.addColorStop(0.45, 'rgba(251, 191, 36, 0.28)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      g.clearRect(0, 0, w, h);
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    }, 1, 1, true);
    const _houseGlowPoolGeo = new THREE.PlaneGeometry(5.6, 4.6);
    const _houseGlowPoolMat = new THREE.MeshBasicMaterial({
      map: _houseGlowPoolTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
    houseGlowMats.push(_houseGlowPoolMat);
    const _porchBulbTransforms = [];
    const _porchGlowTransforms = [];
    const _porchDummy = new THREE.Object3D();
    let _housePorchBulbsInst = null;
    let _housePorchGlowsInst = null;
    function attachHousePorchNightLight(mesh, detailed = false, isTwoStory = false) {
      const rot = mesh.rotation?.y || 0;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const px = mesh.position?.x || 0;
      const pz = mesh.position?.z || 0;
      const pushLocal = (list, lx, ly, lz, sx = 1, sy = 1) => {
        list.push({
          x: px + lx * cos + lz * sin,
          y: ly,
          z: pz - lx * sin + lz * cos,
          rot,
          sx,
          sy
        });
      };
      pushLocal(_porchBulbTransforms, detailed ? -0.95 : -0.9, 2.38, detailed ? 2.58 : 2.48);
      pushLocal(_porchGlowTransforms, 0, 0.08, detailed ? 3.55 : 3.25, detailed ? 1.18 : 1.0, detailed ? 1.15 : 1.0);
      if (isTwoStory) {
        pushLocal(_porchBulbTransforms, 0, 4.78, 2.56);
      }
    }
    function buildHousePorchNightLightInstances() {
      if (_housePorchBulbsInst) {
        scene.remove(_housePorchBulbsInst);
        _housePorchBulbsInst = null;
      }
      if (_housePorchGlowsInst) {
        scene.remove(_housePorchGlowsInst);
        _housePorchGlowsInst = null;
      }
      if (_porchBulbTransforms.length > 0) {
        _housePorchBulbsInst = new THREE.InstancedMesh(_housePorchBulbGeo, _housePorchBulbMat, _porchBulbTransforms.length);
        _housePorchBulbsInst.castShadow = false;
        _housePorchBulbsInst.receiveShadow = false;
        _housePorchBulbsInst.frustumCulled = false;
        _housePorchBulbsInst.userData.npcCollisionIgnore = true;
        _porchDummy.rotation.order = 'XYZ';
        for (let i = 0; i < _porchBulbTransforms.length; i++) {
          const item = _porchBulbTransforms[i];
          _porchDummy.position.set(item.x, item.y, item.z);
          _porchDummy.rotation.set(0, item.rot, 0);
          _porchDummy.scale.set(item.sx, item.sy, 1);
          _porchDummy.updateMatrix();
          _housePorchBulbsInst.setMatrixAt(i, _porchDummy.matrix);
        }
        _housePorchBulbsInst.visible = false;
        _housePorchBulbsInst.instanceMatrix.needsUpdate = true;
        scene.add(_housePorchBulbsInst);
      }
      if (_porchGlowTransforms.length > 0) {
        _housePorchGlowsInst = new THREE.InstancedMesh(_houseGlowPoolGeo, _houseGlowPoolMat, _porchGlowTransforms.length);
        _housePorchGlowsInst.castShadow = false;
        _housePorchGlowsInst.receiveShadow = false;
        _housePorchGlowsInst.frustumCulled = false;
        _housePorchGlowsInst.renderOrder = 2;
        _housePorchGlowsInst.userData.npcCollisionIgnore = true;
        _porchDummy.rotation.order = 'YXZ';
        for (let i = 0; i < _porchGlowTransforms.length; i++) {
          const item = _porchGlowTransforms[i];
          _porchDummy.position.set(item.x, item.y, item.z);
          _porchDummy.rotation.set(-Math.PI / 2, item.rot, 0);
          _porchDummy.scale.set(item.sx, item.sy, 1);
          _porchDummy.updateMatrix();
          _housePorchGlowsInst.setMatrixAt(i, _porchDummy.matrix);
        }
        _housePorchGlowsInst.visible = false;
        _housePorchGlowsInst.instanceMatrix.needsUpdate = true;
        scene.add(_housePorchGlowsInst);
      }
    }
    // Shared geometry agar 400+ kavling kampung & 56 gapura tetap enteng (FPS tinggi)
    const _liteBodyGeo1 = new THREE.BoxGeometry(6.0, 2.7, 4.8);
    const _liteBodyGeo2 = new THREE.BoxGeometry(6.0, 5.2, 4.8);
    let _liteRoofGeo1 = null, _liteRoofGeo2 = null;
    const _liteHitGeo1 = new THREE.BoxGeometry(8.0, 4.2, 7.0);
    const _liteHitGeo2 = new THREE.BoxGeometry(8.0, 6.8, 7.0);
    const _gapAccentMats = GAPURA_ACCENTS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
    const _gapPillarGeo = new THREE.BoxGeometry(0.32, 3.6, 0.32);
    const _gapBaseGeo = new THREE.BoxGeometry(0.46, 0.52, 0.46);
    const _gapCapGeo = new THREE.BoxGeometry(0.48, 0.16, 0.48);
    const _gapBeamGeo = new THREE.BoxGeometry(4.42, 0.28, 0.38);
    const _gapSignGeo = new THREE.BoxGeometry(3.85, 0.86, 0.18);
    const _gapRoofTopGeo = new THREE.BoxGeometry(4.78, 0.12, 0.72);
    const _gapLampGeo = new THREE.SphereGeometry(0.11, 6, 6);
    let _gapSharedLampMat = null;

    function createGapuraMesh(kpName, accentIdx = 0, rtNum = 1, rwNum = 1) {
      const g = new THREE.Group();
      const accMat = _gapAccentMats[accentIdx % _gapAccentMats.length];
      if (!_gapSharedLampMat) {
        _gapSharedLampMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd27d, emissiveIntensity: 0.0 });
        streetLampBulbs.push(_gapSharedLampMat);
      }
      // Dua tiang kiri & kanan di luar lebar jalan kampung 4.0m (aman dari tembok kos)
      [-1.98, 1.98].forEach((px) => {
        const base = new THREE.Mesh(_gapBaseGeo, MAT.stone); base.position.set(px, 0.26, 0); g.add(base);
        const pil = new THREE.Mesh(_gapPillarGeo, MAT.trimWhite); pil.position.set(px, 1.8, 0); g.add(pil);
        const cap = new THREE.Mesh(_gapCapGeo, accMat); cap.position.set(px, 3.62, 0); g.add(cap);
        const lamp = new THREE.Mesh(_gapLampGeo, _gapSharedLampMat); lamp.position.set(px, 3.84, 0); g.add(lamp);
      });
      // Balok lintang & atap miring gapura
      const beam = new THREE.Mesh(_gapBeamGeo, accMat); beam.position.set(0, 3.55, 0); g.add(beam);
      const roofTop = new THREE.Mesh(_gapRoofTopGeo, MAT.roof); roofTop.position.set(0, 4.46, 0); g.add(roofTop);

      // Papan nama kampung dua sisi (depan & belakang mudah dibaca)
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const ctx = c.getContext('2d');
      const hex = '#' + GAPURA_ACCENTS[accentIdx % GAPURA_ACCENTS.length].toString(16).padStart(6, '0');
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = hex; ctx.fillRect(0, 0, 512, 18); ctx.fillRect(0, 110, 512, 18);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 6; ctx.strokeRect(8, 14, 496, 100);
      ctx.fillStyle = '#fde047'; ctx.font = 'bold 20px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`SELAMAT DATANG • RT 0${rtNum} / RW 0${rwNum}`, 256, 44);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 44px Inter, sans-serif';
      ctx.fillText(kpName, 256, 94);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0x1e293b, emissiveIntensity: 0.25 });
      const sign = new THREE.Mesh(_gapSignGeo, [accMat, accMat, accMat, accMat, faceMat, faceMat]);
      sign.position.set(0, 4.0, 0); g.add(sign);
      return g;
    }

    let _warungSignTex = null;
    function getWarungSignTex() {
      if (_warungSignTex) return _warungSignTex;
      const wc = document.createElement('canvas'); wc.width = 256; wc.height = 64;
      const wg = wc.getContext('2d');
      wg.fillStyle = '#0f766e'; wg.fillRect(0, 0, 256, 64);
      wg.fillStyle = '#fde047'; wg.font = 'bold 28px Inter, sans-serif'; wg.textAlign = 'center';
      wg.fillText('WARUNG WARGA', 128, 42);
      _warungSignTex = new THREE.CanvasTexture(wc);
      _warungSignTex.colorSpace = THREE.SRGBColorSpace;
      return _warungSignTex;
    }

    function createKampungHouse(variant = 'limasan') {
      const g = new THREE.Group();
      const wallCol = pick(_kampungWallColors);
      const roofCol = pick(_kampungRoofColors);
      const wMat = new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.86 });
      const rMat = new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.64 });
      const winMat = getKampungWinMat();

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.22, 6.0), MAT.concrete);
      plinth.position.y = 0.11; plinth.receiveShadow = true; g.add(plinth);

      if (variant === 'tingkat') {
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.75, 5.2), wMat);
        b1.position.set(0, 1.55, -0.15); b1.castShadow = true; b1.receiveShadow = true; g.add(b1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.55, 4.4), wMat);
        b2.position.set(0, 4.2, -0.55); b2.castShadow = true; g.add(b2);
        const balc = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.16, 1.1), MAT.trimWhite);
        balc.position.set(0, 3.0, 2.05); g.add(balc);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.72, 0.08), MAT.steel);
        rail.position.set(0, 3.44, 2.54); g.add(rail);
        const roof = createHipRoofMesh(3.45, 2.55, 1.5, 1.45, rMat);
        roof.position.set(0, 5.48, -0.55); g.add(roof);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 0.08), MAT.wood);
        door.position.set(-1.3, 1.22, 2.48); g.add(door);
        [-1.3, 1.3].forEach((wx) => {
          const wTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 0.08), winMat);
          wTop.position.set(wx, 4.25, 1.68); g.add(wTop);
        });
        const wBot = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 0.08), winMat);
        wBot.position.set(1.25, 1.65, 2.48); g.add(wBot);
        return g;
      }

      if (variant === 'joglo') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.7, 4.8), MAT.wall);
        body.position.set(0, 1.55, -0.35); body.castShadow = true; g.add(body);
        [-2.4, -0.8, 0.8, 2.4].forEach((px) => {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 0.18), MAT.woodDark);
          p.position.set(px, 1.44, 2.42); p.castShadow = true; g.add(p);
        });
        const rLow = createHipRoofMesh(3.55, 3.05, 1.4, 1.15, MAT.roof);
        rLow.position.set(0, 2.86, -0.05); g.add(rLow);
        const rTop = createHipRoofMesh(1.9, 1.5, 0.55, 1.35, MAT.roof);
        rTop.position.set(0, 3.72, -0.2); g.add(rTop);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.08), MAT.woodDark);
        door.position.set(0, 1.24, 2.08); g.add(door);
        [-1.85, 1.85].forEach((wx) => {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.08), winMat);
          win.position.set(wx, 1.62, 2.08); g.add(win);
        });
        return g;
      }

      if (variant === 'warung') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(6.3, 2.85, 5.0), wMat);
        body.position.set(0, 1.64, -0.35); body.castShadow = true; g.add(body);
        const roof = createHipRoofMesh(3.5, 2.85, 1.3, 1.35, rMat);
        roof.position.set(0, 3.06, -0.35); g.add(roof);
        const aw = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 1.45), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
        aw.position.set(0, 2.48, 2.65); aw.rotation.x = 0.25; aw.castShadow = true; g.add(aw);
        const banner = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 0.08), new THREE.MeshStandardMaterial({ map: getWarungSignTex() }));
        banner.position.set(0, 2.75, 2.9); g.add(banner);
        const showcase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.55), winMat);
        showcase.position.set(-1.1, 0.78, 2.15); g.add(showcase);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 0.08), MAT.wood);
        door.position.set(1.4, 1.22, 2.18); g.add(door);
        return g;
      }

      if (variant === 'betawi') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(6.1, 2.8, 4.9), wMat);
        body.position.set(0, 1.62, -0.25); body.castShadow = true; g.add(body);
        const roof = createHipRoofMesh(3.45, 2.9, 1.2, 1.55, rMat);
        roof.position.set(0, 3.02, -0.1); g.add(roof);
        const fascia = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.22, 0.12), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }));
        fascia.position.set(0, 2.92, 2.68); g.add(fascia);
        const fenceL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.88, 0.14), MAT.wood);
        fenceL.position.set(-2.0, 0.66, 2.82); g.add(fenceL);
        const fenceR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.88, 0.14), MAT.wood);
        fenceR.position.set(2.0, 0.66, 2.82); g.add(fenceR);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.0, 0.08), MAT.woodDark);
        door.position.set(-1.1, 1.22, 2.22); g.add(door);
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.15, 0.08), winMat);
        win.position.set(1.2, 1.64, 2.22); g.add(win);
        return g;
      }

      // Default: 'limasan' & 'pelana'
      const body = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.75, 4.9), wMat);
      body.position.set(0, 1.58, -0.2); body.castShadow = true; body.receiveShadow = true; g.add(body);
      if (variant === 'pelana') {
        const slopeL = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 3.35), rMat);
        slopeL.position.set(0, 3.52, 1.15); slopeL.rotation.x = 0.45; slopeL.castShadow = true; g.add(slopeL);
        const slopeR = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 3.35), rMat);
        slopeR.position.set(0, 3.52, -1.55); slopeR.rotation.x = -0.45; slopeR.castShadow = true; g.add(slopeR);
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 0.28), MAT.brick);
        ridge.position.set(0, 4.24, -0.2); g.add(ridge);
      } else {
        const roof = createHipRoofMesh(3.45, 2.95, 1.45, 1.55, rMat);
        roof.position.set(0, 2.96, -0.2); g.add(roof);
      }
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 0.08), MAT.wood);
      door.position.set(-1.15, 1.22, 2.28); g.add(door);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.1, 0.08), winMat);
      win.position.set(1.15, 1.62, 2.28); g.add(win);
      return g;
    }

    function createLiteKampungHouse(twoStory = false) {
      const g = new THREE.Group();
      const wMat = pick(_liteWallMats);
      const rMat = pick(_liteRoofMats);
      if (!_liteRoofGeo1) {
        _liteRoofGeo1 = createHipRoofMesh(3.35, 2.75, 1.25, 1.45, rMat).geometry;
        _liteRoofGeo2 = createHipRoofMesh(3.35, 2.75, 1.25, 1.35, rMat).geometry;
      }
      const h = twoStory ? 5.2 : 2.7;
      const body = new THREE.Mesh(twoStory ? _liteBodyGeo2 : _liteBodyGeo1, wMat);
      body.position.set(0, h / 2 + 0.05, 0);
      body.receiveShadow = true;
      g.add(body);
      const roof = new THREE.Mesh(twoStory ? _liteRoofGeo2 : _liteRoofGeo1, rMat);
      roof.position.set(0, h + 0.05, 0);
      roof.receiveShadow = true;
      g.add(roof);
      return g;
    }

    const _householdWinGeo = new THREE.PlaneGeometry(0.72, 0.54);
    const _householdWinDayMat = new THREE.MeshStandardMaterial({ color: 0x51422d, emissive: 0xffc56b, emissiveIntensity: 0.22, roughness: 0.75 });
    const _householdWinDuskMat = new THREE.MeshStandardMaterial({ color: 0x51422d, emissive: 0xffc56b, emissiveIntensity: 0.45, roughness: 0.75 });
    const _householdWinNightMat = new THREE.MeshStandardMaterial({ color: 0x51422d, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.85 });
    function addHouseholdActivityWindow(mesh, detailed) {
      const windowMesh = new THREE.Mesh(_householdWinGeo, _householdWinDayMat);
      windowMesh.position.set(1.25, 1.62, detailed ? 2.53 : 2.03);
      windowMesh.visible = false;
      windowMesh.userData.npcCollisionIgnore = true;
      mesh.add(windowMesh);
      return windowMesh;
    }

    function buildKampungNeighborhood() {
      const variants = ['limasan', 'pelana', 'tingkat', 'joglo', 'warung', 'betawi'];
      state.kavlingPlots = [];
      kavlingClickables.length = 0;
      _porchBulbTransforms.length = 0;
      _porchGlowTransforms.length = 0;

      KAMPUNG_V_ROADS.forEach((rx) => {
        const vRoad = new THREE.Mesh(new THREE.PlaneGeometry(KAMPUNG_ROAD_W, 124.1), MAT.kampungRoad);
        vRoad.rotation.x = -Math.PI / 2;
        vRoad.position.set(rx, 0.005, -49.35);
        vRoad.receiveShadow = true;
        scene.add(vRoad);

        // Apron penyambung jalan kampung ke Jalan Raya di atas trotoar
        const apronK = new THREE.Mesh(new THREE.BoxGeometry(KAMPUNG_ROAD_W + 0.4, 0.12, 3.0), MAT.kampungRoad);
        apronK.position.set(rx, 0.036, 11.15);
        apronK.receiveShadow = true;
        scene.add(apronK);

        // Lampu jalan kampung di sudut persimpangan utama
        [-35.4, 9.2].forEach((lz) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 4.4, 6), MAT.steel);
          pole.position.set(rx + KAMPUNG_ROAD_W / 2 - 0.18, 2.2, lz);
          scene.add(pole);
          const bMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd27d, emissiveIntensity: 0.0 });
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bMat);
          bulb.position.set(rx + KAMPUNG_ROAD_W / 2 - 0.18, 4.45, lz);
          scene.add(bulb);
          streetLampBulbs.push(bMat);
          if (Math.abs(rx - 1) <= 26 && lz === 9.2) {
            const roadLight = new THREE.PointLight(0xffdfb2, 0, 22, 1.6);
            roadLight.visible = false;
            roadLight.position.set(rx + KAMPUNG_ROAD_W / 2 - 0.18, 4.15, lz);
            scene.add(roadLight);
            kampungRoadLights.push(roadLight);
          }
        });
      });

      // Jalan kampung tengah berakhir di batas belakang wilayah aktif.
      const cRoad = new THREE.Mesh(new THREE.PlaneGeometry(KAMPUNG_ROAD_W, 78.0), MAT.kampungRoad);
      cRoad.rotation.x = -Math.PI / 2;
      cRoad.position.set(KAMPUNG_CENTER_V_ROAD, 0.006, -72.4);
      cRoad.receiveShadow = true;
      scene.add(cRoad);

      // Jalan kampung melintang yang menghubungkan semua deretan kavling
      KAMPUNG_H_ROADS.forEach((rz) => {
        const hRoad = new THREE.Mesh(new THREE.PlaneGeometry(153.6, KAMPUNG_ROAD_W), MAT.kampungRoad);
        hRoad.rotation.x = -Math.PI / 2;
        hRoad.position.set(1.0, 0.008, rz);
        hRoad.receiveShadow = true;
        scene.add(hRoad);
      });

      buildKampungRoadBoundaries();

      // Pasang GAPURA dengan nama kampung unik di setiap depan gang & sambungan jalan kampung!
      let gapIdx = 0;
      const placeGapura = (gx, gz, rotY) => {
        const gName = GAPURA_NAMES[gapIdx % GAPURA_NAMES.length];
        const rt = (gapIdx % 9) + 1;
        const rw = (Math.floor(gapIdx / 4) % 8) + 1;
        const gap = createGapuraMesh(gName, gapIdx, rt, rw);
        gap.position.set(gx, 0, gz);
        gap.rotation.y = rotY;
        scene.add(gap);
        gapIdx++;
      };
      // Gapura di mulut jalan kampung yang tersambung ke Jalan Raya Utama
      KAMPUNG_V_ROADS.forEach((rx) => placeGapura(rx, 10.15, 0));
      KAMPUNG_H_ROADS.forEach((rz) => placeGapura(KAMPUNG_CENTER_V_ROAD, rz - 2.6, Math.PI));

      let sourcePlotIndex = 0;
      const addPlot = (x, z, rot, detailed, vIdx = 0, forceVariant = null, zoneKey = 'z_misc') => {
        const stablePlotNum = ++sourcePlotIndex;
        if (!isInsideKampungMap(x, z) || isInsideKampungAlunAlun(x, z)) return;
        const variant = forceVariant || (detailed ? variants[vIdx % variants.length] : 'lite');
        const twoStory = variant === 'tingkat' || (!detailed && Math.random() < 0.25);
        const h = detailed
          ? createKampungHouse(variant)
          : createLiteKampungHouse(twoStory);
        h.position.set(x, 0, z); h.rotation.y = rot; scene.add(h);
        attachHousePorchNightLight(h, detailed, twoStory);
        const householdWindow = addHouseholdActivityWindow(h, detailed);

        const pId = uid('kav');
        h.userData.npcPlotId = pId;
        const pers = pick(OWNER_PERSONALITIES);
        const isF = Math.random() < 0.45;
        const ownerName = `${pick(isF ? OWNER_PREFIX_F : OWNER_PREFIX_M)} ${pick(isF ? FIRST_NAMES_F : FIRST_NAMES_M)}`;
        const ask = computeKavlingPrice(variant, twoStory, x, z);
        const minPrice = Math.min(ask, Math.round((ask * rand(pers.minPct, pers.maxPct)) / 5_000_000) * 5_000_000);
        const w = 7.4, d = 6.4;

        const hitMesh = new THREE.Mesh(twoStory ? _liteHitGeo2 : _liteHitGeo1, new THREE.MeshBasicMaterial({ visible: false }));
        hitMesh.position.set(x, twoStory ? 3.4 : 2.1, z);
        hitMesh.rotation.y = rot;
        hitMesh.userData.plotId = pId;
        scene.add(hitMesh);
        kavlingClickables.push(hitMesh);

        const variantLabel = {
          limasan: 'Rumah Limasan', pelana: 'Rumah Pelana', tingkat: 'Rumah 2 Lantai',
          joglo: 'Rumah Joglo', warung: 'Ruko / Warung', betawi: 'Rumah Betawi',
          lite: twoStory ? 'Rumah 2 Lantai' : 'Rumah Kampung'
        }[variant] || 'Rumah Kampung';

        state.kavlingPlots.push({
          id: pId,
          num: stablePlotNum,
          zoneKey, x, z, rot, w, d, variant, variantLabel, twoStory,
          ownerName, personality: pers,
          originalAsk: ask, marketPrice: ask, askingPrice: ask, minPrice, urgentSale: false,
          attemptsLeft: pers.attempts, maxAttempts: pers.attempts, lockedToday: false,
          lastOwnerMsg: `Rumah ${variantLabel} ini ditawarkan Rp ${fmtRp(ask)}. Silakan ajukan penawaran.`,
          status: 'owned_npc', // 'owned_npc' | 'foundation' | 'building' | 'built'
          builtType: null, buildLeft: 0,
          spanW: w, spanD: d, mergedIds: [], mergedInto: null,
          householdWindow,
          householdActivity: 'menyiapkan aktivitas pagi',
          householdActivityHour: -1,
          householdActivityDay: -1,
          householdOffset: Math.floor(rand(0, 24)),
          mesh: h, hitMesh
        });
      };

      const sideStrips = [
        { cx: -160.7, det: false }, { cx: -135.7, det: false },
        { cx: -110.7, det: false }, { cx:  -85.7, det: false }, { cx: -60.7, det: true }, { cx: -35.7, det: true },
        { cx:   37.7, det: true  }, { cx:   62.7, det: true  }, { cx:  87.7, det: false }, { cx: 112.7, det: false },
        { cx:  137.7, det: false }, { cx:  162.7, det: false }
      ];
      let vc = 0;
      sideStrips.forEach((st) => {
        const zKey = `strip_${st.cx}`;
        const isNearLeft = st.cx === -35.7;
        const isNearRight = st.cx === 37.7;
        addPlot(st.cx - 5.1, 3.6, 0, st.det, vc++, isNearRight ? 'warung' : null, zKey);
        addPlot(st.cx + 5.1, 3.6, 0, st.det, vc++, isNearLeft ? 'warung' : null, zKey);
        [-6.6, -17.0, -27.4].forEach((rz) => {
          addPlot(st.cx - 4.8, rz, -Math.PI / 2, st.det && Math.abs(st.cx) < 42, vc++, null, zKey);
          addPlot(st.cx + 4.8, rz,  Math.PI / 2, st.det && Math.abs(st.cx) < 42, vc++, null, zKey);
        });
      });

      const backCols = [
        { xs: [-165.8, -155.6], det: false }, { xs: [-140.8, -130.6], det: false },
        { xs: [-115.8, -105.6], det: false }, { xs: [ -90.8,  -80.6], det: false }, { xs: [-65.8, -55.6], det: false },
        { xs: [ -40.8,  -30.6], det: true  }, { xs: [ -15.8,   -6.4], det: true  }, { xs: [  8.4,  17.8], det: true  },
        { xs: [  32.6,   42.8], det: true  }, { xs: [  57.6,   67.8], det: false }, { xs: [ 82.6,  92.8], det: false },
        { xs: [ 107.6,  117.8], det: false }, { xs: [ 132.6,  142.8], det: false }, { xs: [157.6, 167.8], det: false }
      ];
      const backRows = [
        { z:  -42.8, rot: 0,       allowDet: true,  pair: 0 }, { z:  -53.0, rot: Math.PI, allowDet: false, pair: 0 },
        { z:  -67.8, rot: 0,       allowDet: false, pair: 1 }, { z:  -78.0, rot: Math.PI, allowDet: false, pair: 1 },
        { z:  -92.6, rot: 0,       allowDet: false, pair: 2 }, { z: -102.2, rot: Math.PI, allowDet: false, pair: 2 },
        { z: -116.8, rot: 0,       allowDet: false, pair: 3 }, { z: -127.0, rot: Math.PI, allowDet: false, pair: 3 },
        { z: -141.8, rot: 0,       allowDet: false, pair: 4 }, { z: -152.0, rot: Math.PI, allowDet: false, pair: 4 },
        { z: -166.8, rot: 0,       allowDet: false, pair: 5 }, { z: -177.0, rot: Math.PI, allowDet: false, pair: 5 },
        { z: -192.0, rot: 0,       allowDet: false, pair: 6 }
      ];
      backCols.forEach((col, cIdx) => backRows.forEach((row) => col.xs.forEach((hx) => addPlot(hx, row.z, row.rot, col.det && row.allowDet, vc++, null, `back_${cIdx}_${row.pair}`))));

      // Gunakan 3 lampu perimeter berjangkauan luas agar rumah kavling kiri, kanan, dan belakang tetap terang tanpa membebani shader.
      [
        [-35.7, 3.8, -8.0],
        [37.7, 3.8, -8.0],
        [1.0, 3.8, -42.5]
      ].forEach(([lx, ly, lz]) => {
        if (kampungHouseLights.length >= 3) return;
        const houseLight = new THREE.PointLight(0xffd996, 0, 36, 1.35);
        houseLight.visible = false;
        houseLight.position.set(lx, ly, lz);
        scene.add(houseLight);
        kampungHouseLights.push(houseLight);
      });
      buildHousePorchNightLightInstances();

      markRandomUrgentKavlingSale();
      buildKampungAlunAlun();
      buildKampungParkedMotos();
      buildKampungTrees();
      buildNightStreetVendors();
    }

    function buildKampungRoadBoundaries() {
      const halfRoad = KAMPUNG_ROAD_W / 2;
      const curbHeight = 0.16;
      const curbWidth = 0.20;
      const intersectionClearance = halfRoad + 0.35;

      const addCurb = (axis, fixed, start, end) => {
        const length = end - start;
        if (length < 0.6) return;
        const middle = (start + end) / 2;
        const curb = new THREE.Mesh(
          axis === 'z'
            ? new THREE.BoxGeometry(curbWidth, curbHeight, length)
            : new THREE.BoxGeometry(length, curbHeight, curbWidth),
          MAT.kanstin
        );
        curb.position.set(axis === 'z' ? fixed : middle, curbHeight / 2, axis === 'z' ? middle : fixed);
        curb.receiveShadow = true;
        scene.add(curb);
      };

      const addCurbRuns = (axis, fixed, start, end, intersections) => {
        let cursor = start;
        const gaps = intersections
          .filter((point) => point >= start - intersectionClearance && point <= end + intersectionClearance)
          .map((point) => [Math.max(start, point - intersectionClearance), Math.min(end, point + intersectionClearance)])
          .sort((a, b) => a[0] - b[0]);
        gaps.forEach(([gapStart, gapEnd]) => {
          if (gapStart > cursor) addCurb(axis, fixed, cursor, gapStart);
          cursor = Math.max(cursor, gapEnd);
        });
        if (cursor < end) addCurb(axis, fixed, cursor, end);
      };

      const sideRoadEnds = [
        ...KAMPUNG_V_ROADS.map((x) => ({ x, minZ: KAMPUNG_MAP_BOUNDS.minZ, maxZ: 9.4 })),
        { x: KAMPUNG_CENTER_V_ROAD, minZ: KAMPUNG_MAP_BOUNDS.minZ, maxZ: -33.4 }
      ];
      sideRoadEnds.forEach(({ x, minZ, maxZ }) => {
        [-1, 1].forEach((side) => {
          addCurbRuns('z', x + side * halfRoad, minZ, maxZ, KAMPUNG_H_ROADS);
        });
      });

      KAMPUNG_H_ROADS.forEach((z) => {
        [-1, 1].forEach((side) => {
          addCurbRuns(
            'x',
            z + side * halfRoad,
            KAMPUNG_MAP_BOUNDS.minX,
            KAMPUNG_MAP_BOUNDS.maxX,
            [...KAMPUNG_V_ROADS, KAMPUNG_CENTER_V_ROAD]
          );
        });
      });
    }

    function buildKampungAlunAlun() {
      const { minX, maxX, minZ, maxZ, centerX, centerZ } = KAMPUNG_ALUN_ALUN;
      const roadHalf = KAMPUNG_ROAD_W / 2;
      const depth = maxZ - minZ;
      [
        { x: minX + (centerX - roadHalf - minX) / 2, width: centerX - roadHalf - minX },
        { x: centerX + roadHalf + (maxX - centerX - roadHalf) / 2, width: maxX - centerX - roadHalf }
      ].forEach(({ x, width }) => {
        const paving = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), MAT.sidewalk);
        paving.rotation.x = -Math.PI / 2;
        paving.position.set(x, 0.022, centerZ);
        paving.receiveShadow = true;
        scene.add(paving);
      });

      const grass = new THREE.MeshStandardMaterial({ color: 0x477b3d, roughness: 0.94 });
      const soil = new THREE.MeshStandardMaterial({ color: 0x72553a, roughness: 0.95 });
      const shrub = new THREE.MeshStandardMaterial({ color: 0x2f6b38, roughness: 0.9 });
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a35, roughness: 0.82 });
      const steel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.55 });

      [-12.0, 14.0].forEach((x) => {
        const bedBase = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.22, 12.4), MAT.stone);
        bedBase.position.set(x, 0.13, centerZ);
        scene.add(bedBase);
        const earth = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.12, 12.0), soil);
        earth.position.set(x, 0.29, centerZ);
        scene.add(earth);
        const lawn = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.08, 11.8), grass);
        lawn.position.set(x, 0.39, centerZ);
        lawn.receiveShadow = true;
        scene.add(lawn);
        [-2.2, 0, 2.2].forEach((offset) => {
          const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 1), shrub);
          plant.position.set(x + offset, 0.75, centerZ + (offset === 0 ? -3.4 : 3.4));
          plant.scale.y = 0.72;
          plant.castShadow = true;
          scene.add(plant);
        });

        [-6.8, 6.8].forEach((zOff) => {
          const bench = new THREE.Group();
          const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.42), wood);
          seat.position.y = 0.58;
          bench.add(seat);
          const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 0.12), wood);
          back.position.set(0, 0.86, -0.16);
          bench.add(back);
          [-0.58, 0.58].forEach((lx) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.34), steel);
            leg.position.set(lx, 0.29, 0);
            bench.add(leg);
          });
          bench.position.set(x, 0, centerZ + zOff);
          bench.traverse((part) => { if (part.isMesh) part.castShadow = true; });
          scene.add(bench);
        });
      });

      const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xffd78a, emissiveIntensity: 0 });
      // Kosongkan dua sudut depan plaza agar tiang tidak berdiri di jalur lintas tengah.
      [[-19.1, minZ + 2.8], [21.1, minZ + 2.8]].forEach(([x, z]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 4.2, 8), MAT.steel);
        pole.position.set(x, 2.1, z);
        pole.castShadow = true;
        scene.add(pole);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), lampMat);
        head.position.set(x, 4.25, z);
        scene.add(head);
        const light = new THREE.PointLight(0xffdfae, 0, 15, 1.7);
        light.visible = false;
        light.position.set(x, 4.1, z);
        scene.add(light);
        streetLampBulbs.push(lampMat);
        kampungRoadLights.push(light);
      });

      const signTexture = makeCanvasTex(640, 160, (ctx, width, height) => {
        ctx.fillStyle = '#174b35'; ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = '#f4d277'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, width - 16, height - 16);
        ctx.fillStyle = '#fff8df'; ctx.font = '900 54px Inter, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ALUN-ALUN', width / 2, height / 2);
      }, 1, 1, true);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.08), new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.75, side: THREE.DoubleSide }));
      sign.position.set(maxX - 2.9, 2.35, centerZ);
      sign.rotation.y = -Math.PI / 2;
      sign.castShadow = true;
      scene.add(sign);
      [-0.72, 0.72].forEach((offset) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.45, 0.12), MAT.bamboo);
        post.position.set(maxX - 2.9, 1.22, centerZ + offset);
        scene.add(post);
      });
    }

    function buildNightStreetVendors() {
      const canopyTexture = makeCanvasTex(512, 256, (ctx, width, height) => {
        ctx.fillStyle = '#b51f25';
        ctx.fillRect(0, 0, width, height);
        for (let x = 0; x < width; x += 128) {
          ctx.fillStyle = '#fff1d3';
          ctx.fillRect(x + 42, 0, 42, height);
        }
        ctx.fillStyle = '#8f171d';
        ctx.fillRect(0, height - 18, width, 18);
      }, 1, 1, true);

      const makeBannerTexture = (title, menu, food) => {
        const canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 160;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f9e6a7'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, 628, 148);
        if (food === 'lele') {
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.ellipse(72, 81, 34, 16, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(101, 81); ctx.lineTo(128, 62); ctx.lineTo(128, 100); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(53, 77, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3; ctx.beginPath();
          ctx.moveTo(38, 73); ctx.lineTo(30, 69); ctx.moveTo(38, 79); ctx.lineTo(29, 79); ctx.moveTo(38, 85); ctx.lineTo(30, 90); ctx.stroke();
        } else {
          ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(72, 69, 36, 0, Math.PI); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(39, 72); ctx.lineTo(105, 72); ctx.stroke();
          ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(72, 63, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 5; ctx.beginPath();
          ctx.moveTo(56, 118); ctx.quadraticCurveTo(48, 106, 57, 98); ctx.moveTo(75, 120); ctx.quadraticCurveTo(66, 108, 75, 99); ctx.moveTo(94, 118); ctx.quadraticCurveTo(85, 106, 94, 98); ctx.stroke();
        }
        ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 58px Arial';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(title, 378, 55, 485);
        ctx.fillStyle = '#176b36'; ctx.font = 'bold 25px Arial';
        ctx.fillText(menu, 378, 116, 485);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
      };

      const makeVendor = ({ name, x, title, menu, food }) => {
        const group = new THREE.Group();
        group.position.set(x, 0, 10.03);
        const fabric = new THREE.MeshStandardMaterial({ map: canopyTexture, roughness: 0.9, side: THREE.DoubleSide });
        const trim = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.82 });
        const wood = new THREE.MeshStandardMaterial({ color: 0x57351f, roughness: 0.78 });
        const metal = new THREE.MeshStandardMaterial({ color: 0x30363a, metalness: 0.7, roughness: 0.36 });
        const warmGlow = new THREE.MeshStandardMaterial({ color: 0xffcf83, emissive: 0xff8a26, emissiveIntensity: 1.15, roughness: 0.45 });

        // Bentuk tenda kaki lima sama untuk kedua lapak: kanopi terpal merah-putih,
        // tiang rangka, dan spanduk terang di sisi trotoar yang menghadap jalan.
        const roof = createHipRoofMesh(1.55, 1.05, 1.15, 0.42, fabric);
        roof.position.set(0, 2.06, 0); group.add(roof);
        [-1.45, 1.45].forEach((px) => {
          [-0.96, 0.96].forEach((pz) => {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.08, 8), trim);
            pole.position.set(px, 1.04, pz); pole.castShadow = true; group.add(pole);
          });
        });
        const frontValance = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.20, 0.08), trim);
        frontValance.position.set(0, 1.99, 1.02); group.add(frontValance);
        const rearCurtain = new THREE.Mesh(new THREE.BoxGeometry(2.88, 1.05, 0.06), fabric);
        rearCurtain.position.set(0, 1.50, -0.98); group.add(rearCurtain);

        const cartBody = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.56, 0.82), wood);
        cartBody.position.set(0, 0.59, 0.31); cartBody.castShadow = true; cartBody.receiveShadow = true; group.add(cartBody);
        const cartFront = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.30, 0.035), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.72 }));
        cartFront.position.set(0, 0.58, 0.735); group.add(cartFront);
        const cartStripe = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.075, 0.045), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.62 }));
        cartStripe.position.set(0, 0.58, 0.76); group.add(cartStripe);
        const counter = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.13, 1.0), metal);
        counter.position.set(0, 0.95, 0.31); counter.castShadow = true; group.add(counter);
        [-0.9, 0.9].forEach((px) => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), MAT.woodDark);
          wheel.rotation.x = Math.PI / 2; wheel.position.set(px, 0.27, 0.03); wheel.castShadow = true; group.add(wheel);
        });

        const banner = new THREE.Mesh(
          new THREE.PlaneGeometry(2.70, 0.54),
          new THREE.MeshStandardMaterial({ map: makeBannerTexture(title, menu, food), roughness: 0.82, emissive: 0x3b1f0d, emissiveIntensity: 0.15, side: THREE.DoubleSide })
        );
        banner.position.set(0, 1.67, 1.075); group.add(banner);

        if (food === 'nasi') {
          const wok = new THREE.Mesh(new THREE.SphereGeometry(0.51, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), metal);
          wok.scale.y = 0.48; wok.position.set(0, 1.10, 0.31); wok.castShadow = true; group.add(wok);
          const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.32, 0.12, 14), warmGlow);
          burner.position.set(0, 0.99, 0.31); group.add(burner);
          const spatula = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.035), MAT.steel);
          spatula.position.set(0.58, 1.22, 0.3); spatula.rotation.z = -0.48; group.add(spatula);
          const gasTank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.48, 12), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.62 }));
          gasTank.position.set(-0.78, 0.32, -0.28); group.add(gasTank);
        } else {
          const grill = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.15, 0.56), metal);
          grill.position.set(0, 1.08, 0.31); group.add(grill);
          for (let i = -4; i <= 4; i++) {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.55), MAT.steel);
            bar.position.set(i * 0.13, 1.17, 0.31); group.add(bar);
          }
          [-0.32, 0.32].forEach((px) => {
            const fish = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ color: 0xb76b34, roughness: 0.76 }));
            fish.scale.set(1.45, 0.45, 0.52); fish.position.set(px, 1.21, 0.31); fish.rotation.z = -0.12; group.add(fish);
          });
          const ember = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.10, 0.26), warmGlow);
          ember.position.set(0, 0.96, 0.31); group.add(ember);
        }

        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), warmGlow);
        lantern.position.set(0.98, 1.86, 0.73); group.add(lantern);
        const light = new THREE.PointLight(0xffb35d, 1.5, 8, 1.8);
        light.position.set(0.98, 1.80, 0.73); group.add(light);

        const vendor = createRealisticHuman({
          name,
          role: food === 'nasi' ? 'Penjual Nasi Goreng' : 'Penjual Pecel Lele',
          job: food === 'nasi' ? 'Memasak nasi goreng' : 'Membakar pecel lele',
          room: '-', shirt: '#b45309', skin: '#c98f68',
          cap: true, capColor: 0x7f1d1d, activity: 'cook', mood: 92
        });
        const clickIndex = clickables.indexOf(vendor.hitMesh);
        if (clickIndex !== -1) clickables.splice(clickIndex, 1);
        vendor.hitMesh.userData.npc = null;
        vendor.mesh.position.set(0, 0.09, -0.68);
        vendor.mesh.rotation.y = 0;
        vendor.mesh.userData.streetVendor = true;
        group.add(vendor.mesh);
        scene.add(group);

        const hour = getDayMinutes(state.gameMinutes) / 60;
        const open = hour >= 18 || hour < 3.5;
        group.visible = open;
        light.visible = open;
        state.streetVendors.push({ group, vendor, light, open });
      };

      state.streetVendors = [];
      makeVendor({ name: 'Pak Rudi', x: -34, title: 'NASI GORENG', menu: 'NASI | MIE GORENG | REBUS', food: 'nasi' });
      makeVendor({ name: 'Pak Sumarno', x: 39.5, title: 'PECEL LELE LAMONGAN', menu: 'LELE | AYAM | TAHU | TEMPE', food: 'lele' });
    }

    function updateNightStreetVendors(dt) {
      if (!state.streetVendors?.length) return;
      const hour = getDayMinutes(state.gameMinutes) / 60;
      const open = hour >= 18 || hour < 3.5;
      for (const stall of state.streetVendors) {
        if (stall.open !== open) {
          stall.open = open;
          stall.group.visible = open;
          if (stall.light) stall.light.visible = open;
        }
        if (open) animateHuman(stall.vendor, dt);
      }
    }

    function updateKampungHouseholdActivity() {
      const hour = Math.floor(getDayMinutes(state.gameMinutes) / 60);
      for (const plot of state.kavlingPlots) {
        if (plot.householdActivityHour === hour && plot.householdActivityDay === state.day) continue;
        plot.householdActivityHour = hour;
        plot.householdActivityDay = state.day;
        if (hour < 5) plot.householdActivity = 'beristirahat';
        else if (hour < 8) plot.householdActivity = 'menyiapkan sarapan dan berangkat';
        else if (hour < 12) plot.householdActivity = 'bekerja atau mengurus rumah';
        else if (hour < 14) plot.householdActivity = 'makan siang';
        else if (hour < 18) plot.householdActivity = 'bersih-bersih dan aktivitas rumah';
        else if (hour < 21) plot.householdActivity = 'memasak dan berkumpul';
        else plot.householdActivity = 'istirahat malam';

        const daytime = hour >= 6 && hour < 18;
        const nightTime = hour >= 18 || hour < 5.5;
        const activeWindow = nightTime || ((plot.num * 7 + state.day + plot.householdOffset) % 5 !== 0);
        if (plot.householdWindow) {
          plot.householdWindow.visible = activeWindow;
          plot.householdWindow.material = nightTime
            ? _householdWinNightMat
            : daytime
              ? _householdWinDayMat
              : _householdWinDuskMat;
        }
      }
    }

    function overlapsAnyKampungPlot(x, z, pad = 1.0) {
      for (let i = 0; i < state.kavlingPlots.length; i++) {
        const p = state.kavlingPlots[i];
        const dx = x - p.x, dz = z - p.z;
        const c = Math.cos(-p.rot), s = Math.sin(-p.rot);
        const lx = Math.abs(dx * c - dz * s);
        const lz = Math.abs(dx * s + dz * c);
        if (lx < p.w * 0.5 + pad && lz < p.d * 0.5 + pad) return true;
      }
      return false;
    }

    function buildKampungParkedMotos() {
      const plots = state.kavlingPlots;
      const count = plots.length;
      if (count === 0) return;

      const bodyGeo = new THREE.BoxGeometry(0.42, 0.42, 1.32);
      const seatGeo = new THREE.BoxGeometry(0.34, 0.14, 0.70);
      const stemGeo = new THREE.BoxGeometry(0.14, 0.60, 0.15);
      const wheelGeo = new THREE.TorusGeometry(0.23, 0.062, 6, 10);
      wheelGeo.rotateY(Math.PI / 2);
      const barGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.58, 5);
      barGeo.rotateZ(Math.PI / 2);

      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

      const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
      const seats = new THREE.InstancedMesh(seatGeo, darkMat, count);
      const stems = new THREE.InstancedMesh(stemGeo, bodyMat, count);
      const bars = new THREE.InstancedMesh(barGeo, MAT.steel, count);
      const wFront = new THREE.InstancedMesh(wheelGeo, darkMat, count);
      const wRear = new THREE.InstancedMesh(wheelGeo, darkMat, count);
      bodies.receiveShadow = true;

      const palette = [0xdc2626, 0x0f172a, 0x0284c7, 0x16a34a, 0xd97706, 0x64748b, 0x7c3aed, 0xf8fafc];
      const dummy = new THREE.Object3D();
      const tmpV = new THREE.Vector3();
      const cObj = new THREE.Color();

      const setLocalPart = (inst, idx, p, sideOff, fwdOff, parkRot, lx, ly, lz, rx = 0) => {
        const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
        const mx = p.x + sideOff * cr + fwdOff * sr;
        const mz = p.z - sideOff * sr + fwdOff * cr;
        const fullRot = p.rot + parkRot;
        const c2 = Math.cos(fullRot), s2 = Math.sin(fullRot);
        tmpV.set(mx + lx * c2 + lz * s2, ly, mz - lx * s2 + lz * c2);
        dummy.position.copy(tmpV);
        dummy.rotation.set(rx, fullRot, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      };

      plots.forEach((p, idx) => {
        const side = (idx % 2 === 0 ? 1 : -1) * 2.15;
        const fwd = 2.92; // tepat di halaman depan rumah kavling (di dalam batas kavling)
        const parkYaw = (idx % 3 === 0 ? 0.18 : -0.15) + Math.PI * 0.08;
        cObj.setHex(palette[idx % palette.length]);
        setLocalPart(bodies, idx, p, side, fwd, parkYaw, 0, 0.56, -0.04);
        bodies.setColorAt(idx, cObj);
        setLocalPart(seats, idx, p, side, fwd, parkYaw, 0, 0.78, -0.18);
        setLocalPart(stems, idx, p, side, fwd, parkYaw, 0, 0.80, 0.44, -0.22);
        stems.setColorAt(idx, cObj);
        setLocalPart(bars, idx, p, side, fwd, parkYaw, 0, 1.09, 0.40);
        setLocalPart(wFront, idx, p, side, fwd, parkYaw, 0, 0.25, 0.55);
        setLocalPart(wRear, idx, p, side, fwd, parkYaw, 0, 0.25, -0.56);
        p.motoIdx = idx;
      });

      [bodies, seats, stems, bars, wFront, wRear].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        scene.add(inst);
      });
      kampungParkedMotos = { bodies, seats, stems, bars, wFront, wRear };
    }

    function hideKampungParkedMoto(plot) {
      if (!kampungParkedMotos || plot?.motoIdx === undefined || plot.motoIdx < 0) return;
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      Object.values(kampungParkedMotos).forEach((inst) => {
        inst.setMatrixAt(plot.motoIdx, zero);
        inst.instanceMatrix.needsUpdate = true;
      });
    }

    function buildKampungTrees() {
      // Kumpulkan kandidat titik hijau aman di celah antar rumah kampung & strip taman (strictly bebas jalan!)
      const candidates = [];
      const sideStripXs = [-160.7, -135.7, -110.7, -85.7, -60.7, -35.7, 37.7, 62.7, 87.7, 112.7, 137.7, 162.7];
      sideStripXs.forEach((cx) => {
        [-1.3, -11.8, -22.2].forEach((tz) => {
          candidates.push([cx, tz]);
          candidates.push([cx - 10.0, tz]);
          candidates.push([cx + 10.0, tz]);
        });
      });

      // Jalur hijau di antara barisan belakang kavling yang saling membelakangi
      const backGreenZs = [-47.9, -72.9, -97.4, -121.9, -146.9, -171.9];
      for (let x = -170; x <= 172; x += 10.4) {
        backGreenZs.forEach((gz) => {
          if (Math.random() < 0.72) candidates.push([x + rand(-1.1, 1.1), gz + rand(-0.35, 0.35)]);
        });
      }

      // Filter ketat: jauh dari jalan kampung/raya, jauh dari komplek kos, dan tidak menembus rumah!
      const valid = [];
      for (let i = 0; i < candidates.length; i++) {
        const [tx, tz] = candidates[i];
        if (!isInsideKampungMap(tx, tz)) continue;
        // Jarak aman dari semua jalan (KAMPUNG_V_ROADS, CENTER, H_ROADS, main road) >= 1.85m
        if (!isSafeForTree(tx, tz, 1.85)) continue;
        // Tidak masuk ke komplek kos
        if (tx > KOS_COMPLEX_BOUNDS.minX - 2.2 && tx < KOS_COMPLEX_BOUNDS.maxX + 2.2 &&
            tz > KOS_COMPLEX_BOUNDS.minZ - 2.2 && tz < KOS_COMPLEX_BOUNDS.maxZ + 2.2) continue;
        // Tidak menembus rumah kavling mana pun
        if (overlapsAnyKampungPlot(tx, tz, 1.05)) continue;
        // Jaga jarak antar pohon agar tidak menumpuk
        let tooClose = false;
        for (let j = 0; j < valid.length; j++) {
          if (Math.hypot(tx - valid[j][0], tz - valid[j][1]) < 4.0) { tooClose = true; break; }
        }
        if (tooClose) continue;
        valid.push([tx, tz]);
      }

      if (valid.length === 0) return;

      const trunkTex = makeCanvasTex(128, 128, (g, w, h) => {
        const rnd = makeRng(4401);
        g.fillStyle = '#5c4028'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          g.fillStyle = i % 2 ? 'rgba(38,24,12,0.28)' : 'rgba(130,96,60,0.18)';
          g.fillRect(rnd() * w, 0, 1 + rnd() * 3, h);
        }
      }, 1, 2, false);
      const leafTex = makeCanvasTex(128, 128, (g, w, h) => {
        const rnd = makeRng(4402);
        g.fillStyle = '#d9f99d'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 160; i++) {
          g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.26)' : i % 3 === 1 ? 'rgba(20,83,45,0.22)' : 'rgba(132,204,22,0.22)';
          g.beginPath(); g.arc(rnd() * w, rnd() * h, 4 + rnd() * 8, 0, Math.PI * 2); g.fill();
        }
      }, 1, 1, false);
      const trunkGeo = new THREE.CylinderGeometry(0.09, 0.19, 2.9, 8);
      const branchGeo = new THREE.CylinderGeometry(0.028, 0.075, 1.65, 5);
      const leafGeo = new THREE.IcosahedronGeometry(0.78, 1);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: trunkTex, roughness: 0.94 });
      const branchMat = new THREE.MeshStandardMaterial({ color: 0x4f3825, roughness: 0.92 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: leafTex, roughness: 0.86 });

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, valid.length);
      const branches = new THREE.InstancedMesh(branchGeo, branchMat, valid.length * 4);
      const crowns = new THREE.InstancedMesh(leafGeo, leafMat, valid.length * 10);
      branches.castShadow = false;
      crowns.castShadow = false;

      const greens = [0x15803d, 0x16a34a, 0x166534, 0x3f6212, 0x0f766e, 0x4d7c0f];
      const dummy = new THREE.Object3D();
      const cObj = new THREE.Color();
      const upAxis = new THREE.Vector3(0, 1, 0);
      const branchDirection = new THREE.Vector3();
      let branchIndex = 0;
      let crownIndex = 0;

      valid.forEach(([tx, tz], i) => {
        const sc = rand(0.82, 1.24);
        dummy.position.set(tx, 1.42 * sc, tz);
        dummy.rotation.set(0, rand(0, Math.PI * 2), 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        const crownColor = new THREE.Color(pick(greens));
        for (let limb = 0; limb < 4; limb++) {
          const angle = (limb / 4) * Math.PI * 2 + rand(-0.32, 0.32);
          const reach = rand(0.68, 0.96) * sc;
          branchDirection.set(Math.cos(angle) * reach, rand(0.30, 0.62), Math.sin(angle) * reach).normalize();
          dummy.position.set(tx + branchDirection.x * 0.34, 2.02 * sc, tz + branchDirection.z * 0.34);
          dummy.quaternion.setFromUnitVectors(upAxis, branchDirection);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          branches.setMatrixAt(branchIndex++, dummy.matrix);

          dummy.position.set(tx + branchDirection.x * 1.0, 2.62 * sc + branchDirection.y * 0.36, tz + branchDirection.z * 1.0);
          dummy.rotation.set(rand(-0.45, 0.45), angle, rand(-0.45, 0.45));
          dummy.scale.set(rand(0.62, 0.88) * sc, rand(0.82, 1.16) * sc, rand(0.54, 0.78) * sc);
          dummy.updateMatrix();
          crowns.setMatrixAt(crownIndex, dummy.matrix);
          cObj.copy(crownColor).offsetHSL(rand(-0.018, 0.018), rand(-0.05, 0.05), rand(-0.08, 0.08));
          crowns.setColorAt(crownIndex++, cObj);
        }
        for (let top = 0; top < 6; top++) {
          const angle = (top / 6) * Math.PI * 2 + rand(-0.25, 0.25);
          const radius = rand(0.18, 0.72) * sc;
          dummy.position.set(tx + Math.cos(angle) * radius, rand(3.12, 3.78) * sc, tz + Math.sin(angle) * radius);
          dummy.rotation.set(rand(-0.5, 0.5), angle, rand(-0.5, 0.5));
          dummy.scale.set(rand(0.50, 0.78) * sc, rand(0.62, 0.92) * sc, rand(0.45, 0.72) * sc);
          dummy.updateMatrix();
          crowns.setMatrixAt(crownIndex, dummy.matrix);
          cObj.copy(crownColor).offsetHSL(rand(-0.02, 0.02), rand(-0.04, 0.04), rand(-0.06, 0.08));
          crowns.setColorAt(crownIndex++, cObj);
        }
      });

      [trunks, branches, crowns].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        scene.add(inst);
      });
      kampungTreesGroup = { trunks, branches, crowns };
    }

    function getPurchasedPlotsCount() {
      return state.kavlingPlots.filter((p) => p.status !== 'owned_npc').length;
    }

    function closeAllSideCards() {
      document.getElementById('npc-card')?.classList.add('hidden');
      document.getElementById('block-card')?.classList.add('hidden');
      document.getElementById('kavling-card')?.classList.add('hidden');
      document.getElementById('security-card')?.classList.add('hidden');
      state.selectedNpc = null;
      state.blockCardOpen = false;
      state.selectedPlotId = null;
    }

    function focusPlot(plotId, openCard = true) {
      let plot = state.kavlingPlots.find((p) => p.id === plotId);
      if (!plot) return;
      if (plot.mergedInto) plot = state.kavlingPlots.find((p) => p.id === plot.mergedInto) || plot;
      state.followNpc = null;
      if (state.mode === 'walk') {
        state.mode = 'orbit';
        document.getElementById('lbl-cam-mode').textContent = 'Orbit';
        document.getElementById('walk-hint').classList.add('hidden');
      }
      const target = new THREE.Vector3(plot.x, 0.8, plot.z);
      state.camGoalTarget = target.clone();
      state.camGoalPos = target.clone().add(getResponsiveCamOffset());
      if (openCard) updateKavlingCard(plot);
    }

    function purchasePlot(plotId, agreedPrice, paymentMethod = state.paymentMethods.plot) {
      const plot = state.kavlingPlots.find((p) => p.id === plotId);
      if (!plot || plot.status !== 'owned_npc') return;
      const purchasePrice = Math.min(agreedPrice, MAX_KAVLING_PURCHASE_PRICE);
      const goldCost = calculateGoldCost(purchasePrice, GOLD_PRICE_RATES_PERCENT.plot);
      if (!payWithCashOrGold(paymentMethod, purchasePrice, goldCost, `Beli Kavling #${plot.num} (${plot.variantLabel} - ${plot.ownerName})`)) return;
      if (plot.urgentMarker) {
        scene.remove(plot.urgentMarker);
        plot.urgentMarker.material.map?.dispose();
        plot.urgentMarker.material.dispose();
      }
      hideKampungParkedMoto(plot);
      if (plot.mesh) scene.remove(plot.mesh);
      const fnd = createKavlingFoundationMesh(plot.w, plot.d, `KAVLING #${plot.num}`);
      fnd.position.set(plot.x, 0, plot.z);
      fnd.rotation.y = plot.rot;
      scene.add(fnd);
      plot.mesh = fnd;
      plot.status = 'foundation';
      plot.lastOwnerMsg = 'Transaksi lunas! Rumah sudah dibongkar menjadi fondasi siap bangun.';
      if (plot.hitMesh) {
        scene.remove(plot.hitMesh);
        const idx = kavlingClickables.indexOf(plot.hitMesh);
        if (idx !== -1) kavlingClickables.splice(idx, 1);
      }
      const newHit = new THREE.Mesh(new THREE.BoxGeometry(plot.w + 0.6, 2.4, plot.d + 0.6), new THREE.MeshBasicMaterial({ visible: false }));
      newHit.position.set(plot.x, 1.2, plot.z); newHit.rotation.y = plot.rot; newHit.userData.plotId = plot.id;
      scene.add(newHit); plot.hitMesh = newHit; kavlingClickables.push(newHit);

      const bought = getPurchasedPlotsCount();
      audio.cash();
      showToast(`🎉 Kavling #${plot.num} resmi dibeli! Total milik: ${bought} rumah.`, 'success');
      if (bought === 1) addGroupMessage('Sistem', '🎉 Rumah kampung pertama dibeli! Kamu sudah bisa membangun Warung Sembako (Rp 65.000.000,-).', 'system');
      if (bought === 2) addGroupMessage('Sistem', '🎉 2 rumah kampung sudah dimiliki! Jika 2 rumah sejajar kanan-kiri, kamu bisa bangun Minimarket Indomart / Alfa!', 'system');
      if (bought === 4) addGroupMessage('Sistem', '🎉 4 rumah kampung sudah dimiliki! Pembangunan Mushola Lingkungan (Rp 350.000.000,-) resmi terbuka!', 'system');
      if (bought === 20) addGroupMessage('Sistem', '🎉 20 rumah kampung sudah dimiliki! Lapangan Padel, Futsal, & Mini Soccer resmi terbuka!', 'system');
      updateHUD();
      updateKavlingCard(plot);
      renderPhoneIfOpen();
    }

    function submitPlotNegotiation(plotId, rawOffer) {
      const plot = state.kavlingPlots.find((p) => p.id === plotId);
      if (!plot || plot.status !== 'owned_npc') return;
      const offer = Math.round(Number(rawOffer) || 0);
      if (offer <= 0) { showToast('Masukkan nominal penawaran yang valid.', 'warn'); return; }
      if (plot.lockedToday) {
        showToast(`${plot.ownerName} sedang tidak mau ditawar lagi hari ini. Coba besok!`, 'warn');
        return;
      }
      if (offer >= plot.askingPrice) {
        purchasePlot(plot.id, plot.askingPrice);
        return;
      }
      plot.attemptsLeft -= 1;

      if (offer < plot.askingPrice * 0.66) {
        plot.lockedToday = true;
        plot.lastOwnerMsg = `"Waduh, tawaran Rp ${fmtRp(offer)} terlalu jauh di bawah pasaran! Maaf belum minat jual dulu hari ini."`;
        audio.warn();
        showToast(`${plot.ownerName} menolak keras tawaran terlalu rendah!`, 'danger');
        updateKavlingCard(plot);
        return;
      }

      if (offer >= plot.minPrice) {
        const ratio = (offer - plot.minPrice) / Math.max(1, plot.askingPrice - plot.minPrice);
        const acceptChance = Math.min(0.95, 0.35 + ratio * 0.58 + (plot.urgentSale ? 0.15 : 0));
        if (Math.random() < acceptChance) {
          plot.askingPrice = offer;
          plot.lastOwnerMsg = `"Oke deal di Rp ${fmtRp(offer)} ya Pak/Bu! Langsung saya serahkan kuncinya."`;
          purchasePlot(plot.id, offer);
          return;
        }
        // Counter-offer turun sedikit
        const newAsk = Math.max(offer, Math.round((plot.askingPrice - (plot.askingPrice - offer) * plot.personality.counterStep) / 1_000_000) * 1_000_000);
        plot.askingPrice = newAsk;
        plot.lastOwnerMsg = `"Belum lepas di Rp ${fmtRp(offer)}. Bagaimana kalau Rp ${fmtRp(newAsk)}? Itu sudah saya turunkan."`;
        audio.wa();
        showToast(`${plot.ownerName} memberi harga tawar balik Rp ${fmtRp(newAsk)}`, 'info');
      } else {
        plot.lastOwnerMsg = `"Maaf Pak/Bu, Rp ${fmtRp(offer)} belum masuk. Paling mentok saya lepas di kisaran lebih tinggi dari itu."`;
        audio.warn();
        showToast(`Penawaran ditolak oleh ${plot.ownerName}.`, 'warn');
      }

      if (plot.attemptsLeft <= 0) {
        plot.lockedToday = true;
        plot.lastOwnerMsg += ' (Kesempatan nego hari ini habis, silakan coba esok hari atau beli di harga saat ini.)';
      }
      updateKavlingCard(plot);
    }

    function findSideBySidePairPlot(basePlot) {
      // Cari tepat 1 fondasi milik player yang sejajar kanan-kiri (bukan depan-belakang / melintasi jalan)
      const isFacingNS = Math.abs(Math.sin(basePlot.rot)) < 0.5;
      const matches = state.kavlingPlots.filter((p) => {
        if (p.id === basePlot.id || p.zoneKey !== basePlot.zoneKey || p.status !== 'foundation' || p.mergedInto) return false;
        if (Math.abs(Math.cos(p.rot - basePlot.rot)) < 0.9) return false;
        if (isFacingNS) {
          return Math.abs(p.z - basePlot.z) < 0.8 && Math.abs(p.x - basePlot.x) >= 7.0 && Math.abs(p.x - basePlot.x) <= 13.5;
        }
        return Math.abs(p.x - basePlot.x) < 0.8 && Math.abs(p.z - basePlot.z) >= 7.0 && Math.abs(p.z - basePlot.z) <= 13.5;
      });
      if (matches.length === 0) return null;
      matches.sort((a, b) => Math.hypot(a.x - basePlot.x, a.z - basePlot.z) - Math.hypot(b.x - basePlot.x, b.z - basePlot.z));
      return matches[0];
    }

    function findMergeableAdjacentPlots(basePlot) {
      // Cari fondasi milik player berdampingan di blok yang sama (tanpa melintasi jalan kampung!)
      return state.kavlingPlots.filter((p) =>
        p.id !== basePlot.id &&
        p.zoneKey === basePlot.zoneKey &&
        p.status === 'foundation' &&
        !p.mergedInto &&
        Math.hypot(p.x - basePlot.x, p.z - basePlot.z) <= 15.2
      ).slice(0, 3);
    }

    function startUpgradeKavling(plotId, type, paymentMethod = state.paymentMethods.facility) {
      const plot = state.kavlingPlots.find((p) => p.id === plotId);
      const cfg = KAVLING_UPGRADES[type];
      if (!plot || !cfg || plot.status !== 'foundation' || plot.mergedInto) return;
      const bought = getPurchasedPlotsCount();
      if (bought < cfg.reqBought) {
        showToast(`Syarat belum cukup! Perlu minimal ${cfg.reqBought} rumah dibeli (saat ini ${bought}).`, 'warn');
        return;
      }
      let pairPlot = null;
      if (cfg.reqPair) {
        pairPlot = findSideBySidePairPlot(plot);
        if (!pairPlot) {
          showToast(`Untuk ${cfg.name}, beli 1 kavling lagi yang sejajar kanan-kiri di blok yang sama!`, 'warn');
          return;
        }
      }
      const goldCost = calculateGoldCost(cfg.cost, GOLD_PRICE_RATES_PERCENT.facility);
      if (!payWithCashOrGold(paymentMethod, cfg.cost, goldCost, `Bangun ${cfg.name} (Kavling #${plot.num})`)) return;
      plot.status = 'building';
      plot.builtType = type;
      plot.staffHired = false;
      plot.buildLeft = cfg.buildSec;

      // Untuk minimarket (Indomart / Alfa), gabungkan tepat 2 kavling sejajar kanan-kiri menghadap jalan!
      if (cfg.reqPair && pairPlot) {
        pairPlot.mergedInto = plot.id;
        plot.mergedIds.push(pairPlot.id);
        if (pairPlot.mesh) scene.remove(pairPlot.mesh);
        pairPlot.mesh = null;
        if (pairPlot.hitMesh) {
          scene.remove(pairPlot.hitMesh);
          const idx = kavlingClickables.indexOf(pairPlot.hitMesh);
          if (idx !== -1) kavlingClickables.splice(idx, 1);
          pairPlot.hitMesh = null;
        }
        const dist = Math.hypot(pairPlot.x - plot.x, pairPlot.z - plot.z);
        plot.x = (plot.x + pairPlot.x) / 2;
        plot.z = (plot.z + pairPlot.z) / 2;
        plot.spanW = Math.max(14.0, dist + plot.w);
        plot.spanD = plot.d + 0.6;
      } else if (['padel', 'futsal', 'minisoccer'].includes(type)) {
        // Untuk lapangan olahraga, gabungkan otomatis fondasi berdampingan di zona sama agar arena lebih lega
        let minX = plot.x - plot.w / 2, maxX = plot.x + plot.w / 2;
        let minZ = plot.z - plot.d / 2, maxZ = plot.z + plot.d / 2;
        const neighbors = findMergeableAdjacentPlots(plot);
        if (neighbors.length > 0) {
          neighbors.forEach((np) => {
            minX = Math.min(minX, np.x - np.w / 2); maxX = Math.max(maxX, np.x + np.w / 2);
            minZ = Math.min(minZ, np.z - np.d / 2); maxZ = Math.max(maxZ, np.z + np.d / 2);
            np.mergedInto = plot.id;
            plot.mergedIds.push(np.id);
            if (np.mesh) scene.remove(np.mesh);
            np.mesh = null;
          });
          plot.x = (minX + maxX) / 2;
          plot.z = (minZ + maxZ) / 2;
          plot.rot = 0;
          plot.spanW = Math.min(18.6, maxX - minX);
          plot.spanD = Math.min(19.6, maxZ - minZ);
        } else {
          plot.spanW = 7.8; plot.spanD = 9.0;
        }
      } else {
        plot.spanW = plot.w; plot.spanD = plot.d;
      }

      rebuildNpcCollisionSpatialIndex();
      audio.build();
      showToast(`🏗️ Pembangunan ${cfg.name} dimulai (${cfg.buildSec} detik)!`, 'info');
      updateHUD();
      updateKavlingCard(plot);
      renderPhoneIfOpen();
    }

    function finishUpgradeKavling(plot) {
      const cfg = KAVLING_UPGRADES[plot.builtType];
      if (!cfg) return;
      plot.status = 'built';
      plot.buildLeft = 0;
      plot.staffHired = false;
      if (plot.mesh) scene.remove(plot.mesh);
      const bMesh = createBuiltFacilityMesh(plot.builtType, plot.spanW, plot.spanD);
      bMesh.position.set(plot.x, 0, plot.z);
      bMesh.rotation.y = plot.rot;
      bMesh.userData.npcPlotId = plot.id;
      scene.add(bMesh);
      plot.mesh = bMesh;
      ensureKavlingBusinessVisitors(plot);

      if (plot.hitMesh) {
        scene.remove(plot.hitMesh);
        const idx = kavlingClickables.indexOf(plot.hitMesh);
        if (idx !== -1) kavlingClickables.splice(idx, 1);
      }
      const newHit = new THREE.Mesh(new THREE.BoxGeometry(plot.spanW + 0.4, 4.2, plot.spanD + 0.4), new THREE.MeshBasicMaterial({ visible: false }));
      newHit.position.set(plot.x, 2.1, plot.z); newHit.rotation.y = plot.rot; newHit.userData.plotId = plot.id;
      scene.add(newHit); plot.hitMesh = newHit; kavlingClickables.push(newHit);

      state.reputation = Math.min(5.0, +(state.reputation + cfg.repAdd).toFixed(2));
      audio.cash();
      showToast(`🎉 ${cfg.name} selesai dibangun. Rekrut pekerja untuk mulai membuka usaha.`, 'success');
      addGroupMessage('Sistem', `${cfg.icon} ${cfg.name} di Kavling #${plot.num} selesai dibangun dan masih tutup. Usaha buka setelah pekerja direkrut.`, 'system');
      updateHUD();
      if (state.selectedPlotId === plot.id) updateKavlingCard(plot);
      renderPhoneIfOpen();
    }

    function getFacilityWorldPoint(plot, localX, localZ, y = 0.08) {
      const c = Math.cos(plot.rot || 0);
      const s = Math.sin(plot.rot || 0);
      return new THREE.Vector3(plot.x + localX * c + localZ * s, y, plot.z - localX * s + localZ * c);
    }

    function getBusinessDoorLocalX(plot) {
      if (plot.builtType === 'warung') return Math.min(2.55, plot.spanW / 2 - 0.72);
      if (plot.builtType === 'indomart' || plot.builtType === 'alfa') return -Math.min(1.1, plot.spanW * 0.08);
      return 0;
    }

    function getBusinessDoorLocalZ(plot) {
      if (plot.builtType === 'warung') {
        const depth = Math.min(5.6, plot.spanD - 0.8);
        return depth / 2 - 0.29;
      }
      if (plot.builtType === 'indomart' || plot.builtType === 'alfa') {
        const depth = Math.max(4.4, plot.spanD - 2.0);
        return -0.65 + depth / 2 + 0.15;
      }
      if (plot.builtType === 'mushola') return Math.min(5.8, plot.spanD - 0.8) / 2 - 0.10;
      return Math.max(7.6, plot.spanD - 0.8) / 2;
    }

    function getBusinessCustomerPoint(plot, npc) {
      const slots = [-0.32, -0.16, 0, 0.16, 0.32];
      const identity = String(npc?.name || npc?.id || 'warga');
      let hash = 0;
      for (let index = 0; index < identity.length; index++) hash = (hash * 31 + identity.charCodeAt(index)) >>> 0;
      const maxOffset = Math.max(0, plot.spanW / 2 - 0.85);
      const slotIndex = Number.isInteger(npc?.businessQueueSlot) ? npc.businessQueueSlot : hash % slots.length;
      const localX = Math.max(-maxOffset, Math.min(maxOffset, slots[slotIndex % slots.length] * plot.spanW));
      return getFacilityWorldPoint(plot, localX, plot.spanD / 2 + 1.25, 0.08);
    }

    function reserveBusinessCustomerSlot(plot, npc) {
      const slots = plot.activeCustomerSlots ||= Array(5).fill(null);
      const freeIndex = slots.findIndex((customer) => !customer || customer === npc);
      if (freeIndex < 0) return false;
      slots[freeIndex] = npc;
      npc.businessQueueSlot = freeIndex;
      return true;
    }

    function releaseBusinessCustomerSlot(npc) {
      if (!Number.isInteger(npc?.businessQueueSlot) || !npc.businessVisit?.plotId) return;
      const plot = state.kavlingPlots.find((item) => item.id === npc.businessVisit.plotId);
      if (plot?.activeCustomerSlots?.[npc.businessQueueSlot] === npc) plot.activeCustomerSlots[npc.businessQueueSlot] = null;
      delete npc.businessQueueSlot;
    }

    function createFacilityVisitor(plot, index, count, activity = 'idle') {
      const female = index % 2 === 1;
      const visitor = createRealisticHuman({
        name: `${pick(female ? FIRST_NAMES_F : FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
        role: 'Pengunjung Usaha', room: KAVLING_UPGRADES[plot.builtType]?.name || 'Usaha Kampung',
        job: 'Warga sekitar', gender: female ? 'F' : 'M', shirt: pick(SHIRT_COLORS),
        skin: pick(SKIN_TONES), hijab: female && Math.random() < 0.55,
        activity, isTenant: false
      });
      const clickIdx = clickables.indexOf(visitor.hitMesh);
      if (clickIdx !== -1) clickables.splice(clickIdx, 1);
      visitor.hitMesh.userData.npc = null;
      visitor.mesh.visible = false;
      visitor.facilityIndex = index;
      visitor.facilityCount = count;
      visitor.businessPlotId = plot.id;
      visitor.facilityPhase = 'waiting';
      visitor.facilityTimer = 0;
      visitor.nextFacilityVisit = state.simSeconds + rand(15, 110) + index * 32;
      visitor.speed = 1.6;
      const doorX = getBusinessDoorLocalX(plot);
      const doorZ = getBusinessDoorLocalZ(plot);
      visitor.mesh.position.copy(getFacilityWorldPoint(plot, doorX, doorZ + 0.95, 0.08));
      scene.add(visitor.mesh);
      return visitor;
    }

    function ensureKavlingBusinessVisitors(plot) {
      if (!plot || plot.status !== 'built' || !plot.staffHired || !KAVLING_UPGRADES[plot.builtType]) return;
      const type = plot.builtType;
      const isSport = ['padel', 'futsal', 'minisoccer'].includes(type);
      const isGathering = type === 'mushola' || isSport;
      if (!plot.businessWorker) {
        const worker = createFacilityVisitor(plot, 0, 1, 'shop');
        worker.name = `${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`;
        worker.role = 'Pekerja Usaha';
        worker.job = KAVLING_UPGRADES[type].name;
        worker.businessEmployee = true;
        worker.businessPlotId = plot.id;
        worker.mesh.visible = true;
        worker.speed = 1.2;
        worker.currentActivityLabel = 'Menjaga usaha';
        const doorX = getBusinessDoorLocalX(plot);
        const doorZ = getBusinessDoorLocalZ(plot);
        worker.mesh.position.copy(getFacilityWorldPoint(plot, doorX, doorZ + 0.95, 0.08));
        const insideZ = ['warung', 'indomart', 'alfa'].includes(type) ? plot.spanD / 2 - 2.3 : 0;
        worker.businessInteriorPoint = getFacilityWorldPoint(plot, doorX, insideZ, 0.08);
        worker.walkQueue = [
          getFacilityWorldPoint(plot, doorX, doorZ - 0.72, 0.08),
          worker.businessInteriorPoint.clone()
        ];
        worker.mesh.rotation.y = (plot.rot || 0) + Math.PI;
        plot.businessWorker = worker;
      }
      if (!isGathering || plot.businessActors) return;
      const count = type === 'mushola' ? 3 : 4;
      plot.businessActors = Array.from({ length: count }, (_, index) => createFacilityVisitor(plot, index, count, isSport ? 'game' : 'idle'));
      // Padel/futsal are open courts; the only NPC allowed through an enclosed shop is its worker.
      if (isSport) plot.businessActors.forEach((actor) => { actor.facilityOpenAccess = true; });
      if (isSport) {
        plot.nextBusinessSaleAt = state.simSeconds + rand(80, 140);
        plot.businessActors.forEach((actor, index) => {
          actor.mesh.visible = true;
          const paddle = new THREE.Group();
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.30, 0.045), new THREE.MeshStandardMaterial({ color: index % 2 ? 0x38bdf8 : 0xf97316, roughness: 0.45 }));
          head.position.y = -0.12;
          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.19, 7), MAT.woodDark);
          handle.position.y = -0.34;
          paddle.add(head, handle);
          actor.sportsPaddle = paddle;
          actor.armR.add(paddle);
          paddle.visible = type === 'padel';
          actor.activity = 'jog';
          actor.sportTarget = getFacilityWorldPoint(plot, (index % 2 ? 1 : -1) * plot.spanW * 0.22, (index < 2 ? -1 : 1) * plot.spanD * 0.22, 0.34);
          actor.mesh.position.copy(actor.sportTarget);
          actor.sportPause = 0;
          actor.hideGameProp = true;
        });
        const ballMaterial = new THREE.MeshStandardMaterial({
          color: type === 'padel' ? 0xd9f549 : 0xf8fafc,
          roughness: 0.55,
          emissive: type === 'padel' ? 0x718513 : 0x111827,
          emissiveIntensity: 0.15
        });
        plot.businessBall = new THREE.Mesh(new THREE.SphereGeometry(type === 'padel' ? 0.13 : 0.19, 12, 10), ballMaterial);
        plot.businessBall.position.copy(getFacilityWorldPoint(plot, 0, 0, 0.5));
        plot.businessBall.castShadow = true;
        scene.add(plot.businessBall);
      }
    }

    function clearKavlingBusinessVisitors(plot) {
      if (plot.businessActors) {
        plot.businessActors.forEach((actor) => {
          if (actor.hitMesh) {
            const index = clickables.indexOf(actor.hitMesh);
            if (index !== -1) clickables.splice(index, 1);
          }
          if (actor.mesh?.parent) actor.mesh.parent.remove(actor.mesh);
        });
      }
      if (plot.businessWorker?.mesh?.parent) plot.businessWorker.mesh.parent.remove(plot.businessWorker.mesh);
      if (plot.businessBall?.parent) plot.businessBall.parent.remove(plot.businessBall);
      plot.businessActors = null;
      plot.businessWorker = null;
      plot.businessBall = null;
      delete plot.nextBusinessSaleAt;
    }

    function getKavlingBusinessTransactionAmount(type) {
      const ranges = {
        warung: [14_000, 26_000], indomart: [65_000, 125_000], alfa: [65_000, 130_000],
        mushola: [1_000, 2_000], padel: [210_000, 290_000], futsal: [270_000, 370_000],
        minisoccer: [500_000, 650_000]
      };
      const [min, max] = ranges[type] || [10_000, 25_000];
      return Math.round(rand(min, max) / 1_000) * 1_000;
    }

    function showBusinessTransactionBubble(plot, amount) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      const x = 10, y = 10, w = 492, h = 108, r = 32;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
      const bg = ctx.createLinearGradient(0, 0, 512, 128);
      bg.addColorStop(0, '#052e24'); bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(52, 211, 153, 0.95)'; ctx.stroke();
      ctx.fillStyle = '#6ee7b7'; ctx.font = '800 24px Inter, Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('KOSBANK', 256, 39);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 38px Inter, Arial, sans-serif';
      ctx.fillText(`+Rp ${fmtRp(amount)}`, 256, 82);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
      const sprite = new THREE.Sprite(material);
      const isTall = plot.builtType === 'mushola' || plot.builtType === 'minisoccer';
      sprite.position.set(plot.x, isTall ? 7.0 : ['padel', 'futsal'].includes(plot.builtType) ? 5.8 : 4.8, plot.z);
      sprite.scale.set(5.6, 1.4, 1);
      sprite.renderOrder = 30;
      scene.add(sprite);
      businessTransactionBubbles.push({ sprite, texture, material, life: 2.8, startY: sprite.position.y });
    }

    function recordKavlingBusinessTransaction(plot, amount, action) {
      if (!plot || plot.status !== 'built' || !plot.staffHired || !Number.isSafeInteger(amount) || amount <= 0) return false;
      const name = KAVLING_UPGRADES[plot.builtType]?.name || 'Usaha';
      recordTransaction(amount, `${action} — ${name} Kavling #${plot.num}`, 'income', 'rev');
      showBusinessTransactionBubble(plot, amount);
      updateHUD();
      renderPhoneIfOpen(true);
      return true;
    }

    function updateBusinessTransactionBubbles(dt) {
      for (let index = businessTransactionBubbles.length - 1; index >= 0; index--) {
        const bubble = businessTransactionBubbles[index];
        bubble.life -= dt;
        const elapsed = 2.8 - bubble.life;
        bubble.sprite.position.y = bubble.startY + Math.min(1.25, elapsed * 0.48);
        bubble.material.opacity = Math.min(1, bubble.life / 0.45);
        if (bubble.life > 0) continue;
        scene.remove(bubble.sprite);
        bubble.texture.dispose();
        bubble.material.dispose();
        businessTransactionBubbles.splice(index, 1);
      }
    }

    function getMusholaPrayerIndex(hour) {
      const windows = [[4.8, 5.5], [11.8, 13.1], [14.8, 16.0], [17.7, 19.0], [19.4, 21.4]];
      return windows.findIndex(([start, end]) => hour >= start && hour < end);
    }

    function isMusholaPrayerTime(hour) {
      return getMusholaPrayerIndex(hour) >= 0;
    }

    function moveFacilityVisitor(actor, target, dt, speed = actor.speed) {
      const allowedPlotId = actor.businessEmployee || actor.facilityOpenAccess ? actor.businessPlotId : null;
      return moveNpcTowardPoint(actor, target, dt, speed, allowedPlotId);
    }

    function updateKavlingBusinessVisitors(dt) {
      const hour = getDayMinutes(state.gameMinutes) / 60;
      state.kavlingPlots.forEach((plot) => {
        if (plot.status !== 'built') return;
        if (!plot.staffHired) {
          if (plot.businessWorker || plot.businessActors) clearKavlingBusinessVisitors(plot);
          return;
        }
        ensureKavlingBusinessVisitors(plot);
        const type = plot.builtType;
        const prayerActive = type === 'mushola' && getMusholaPrayerIndex(hour) >= 0;
        const workerOpen = type === 'mushola' ? prayerActive : type === 'warung' ? hour >= 6 && hour < 22 : hour >= 6 && hour < 23;
        if (plot.businessWorker) {
          plot.businessWorker.mesh.visible = workerOpen;
          if (workerOpen) {
            const worker = plot.businessWorker;
            if (worker.walkQueue?.length) {
              if (moveFacilityVisitor(worker, worker.walkQueue[0], dt, worker.speed || 1.2)) worker.walkQueue.shift();
              worker.activity = worker.walkQueue.length ? 'walk' : 'shop';
            } else worker.activity = 'shop';
            animateHuman(worker, dt);
          }
        }
        if (['warung', 'indomart', 'alfa'].includes(type)) return;
        const actors = plot.businessActors || [];
        if (!actors.length) return;

        if (type === 'mushola') {
          const prayerIndex = getMusholaPrayerIndex(hour);
          const prayerActive = prayerIndex >= 0;
          actors.forEach((actor, index) => {
            actor.mesh.visible = prayerActive;
            if (!prayerActive) return;
            const x = (index - 1) * 0.95;
            actor.mesh.position.copy(getFacilityWorldPoint(plot, x, plot.spanD / 2 + 1.15, 0.08));
            actor.mesh.rotation.y = (plot.rot || 0) + Math.PI;
            actor.activity = 'pray';
            animateHuman(actor, dt);
            const prayerKey = `${state.day}-${prayerIndex}`;
            if (actor.lastPrayerTransactionKey !== prayerKey) {
              actor.lastPrayerTransactionKey = prayerKey;
              const amount = getKavlingBusinessTransactionAmount(type);
              const action = `Infak sholat ke-${prayerIndex + 1} hari ${state.day} pengunjung ${index + 1}`;
              const transactionDescription = `${action} — ${KAVLING_UPGRADES[type].name} Kavling #${plot.num}`;
              const alreadyRecorded = state.transactions.some((transaction) => transaction?.desc === transactionDescription);
              if (!alreadyRecorded) recordKavlingBusinessTransaction(plot, amount, action);
            }
          });
          return;
        }

        if (['padel', 'futsal', 'minisoccer'].includes(type)) {
          const open = hour >= 6 && hour < 23;
          if (plot.businessBall) plot.businessBall.visible = open;
          actors.forEach((actor, index) => {
            actor.mesh.visible = open;
            if (!open) return;
            if (actor.sportPause > 0) {
              actor.sportPause = Math.max(0, actor.sportPause - dt);
              actor.activity = 'game';
            } else {
              if (!actor.sportTarget || moveFacilityVisitor(actor, actor.sportTarget, dt, 1.8)) {
                const x = (Math.random() * 2 - 1) * plot.spanW * 0.30;
                const z = (Math.random() * 2 - 1) * plot.spanD * 0.30;
                actor.sportTarget = getFacilityWorldPoint(plot, x, z, 0.34);
                actor.sportPause = rand(0.25, 0.7);
              }
              actor.activity = 'jog';
            }
            if (actor.sportsPaddle) actor.sportsPaddle.visible = type === 'padel';
            animateHuman(actor, dt);
          });
          if (plot.businessBall) {
            const first = actors[0].mesh.position;
            const second = actors[1].mesh.position;
            plot.businessBall.position.set((first.x + second.x) / 2, 0.48 + Math.abs(Math.sin(state.simSeconds * 0.04)) * 0.22, (first.z + second.z) / 2);
          }
          if (open && state.simSeconds >= (plot.nextBusinessSaleAt ?? 0)) {
            const amount = getKavlingBusinessTransactionAmount(type);
            recordKavlingBusinessTransaction(plot, amount, `Sewa lapangan — sesi olahraga`);
            plot.nextBusinessSaleAt = state.simSeconds + rand(160, 220);
          }
          return;
        }

      });
    }

    function resetDailyKavlingMood() {
      state.kavlingPlots.forEach((p) => {
        if (isUrgentSaleExpired(p.urgentSale, p.urgentExpiresDay, state.day)) {
          const nextFemale = Math.random() < 0.45;
          const nextOwnerName = `${pick(nextFemale ? OWNER_PREFIX_F : OWNER_PREFIX_M)} ${pick(nextFemale ? FIRST_NAMES_F : FIRST_NAMES_M)}`;
          if (!expireUrgentSale(p, state.day, nextOwnerName)) return;
          if (p.urgentMarker) {
            scene.remove(p.urgentMarker);
            p.urgentMarker.material.map?.dispose();
            p.urgentMarker.material.dispose();
            p.urgentMarker = null;
          }
          p.personality = pick(OWNER_PERSONALITIES);
          p.askingPrice = Math.min(MAX_KAVLING_PURCHASE_PRICE, Math.round((p.marketPrice * rand(0.96, 1.08)) / 5_000_000) * 5_000_000);
          p.minPrice = Math.min(p.askingPrice, Math.round((p.askingPrice * rand(p.personality.minPct, p.personality.maxPct)) / 5_000_000) * 5_000_000);
          p.attemptsLeft = p.personality.attempts;
          p.maxAttempts = p.personality.attempts;
          p.lastOwnerMsg = `Masa jual BU telah berakhir. Rumah kini dimiliki ${p.ownerName} dengan harga baru Rp ${fmtRp(p.askingPrice)}.`;
          addGroupMessage('Sistem', `Tawaran BU Kavling #${p.num} berakhir setelah 3 hari. Kepemilikan rumah beralih ke ${p.ownerName}.`, 'system');
          if (state.selectedPlotId === p.id) updateKavlingCard(p);
        }
        if (p.status === 'owned_npc') {
          p.lockedToday = false;
          p.attemptsLeft = p.maxAttempts;
        }
      });
    }

    function hireKavlingBusinessWorker(plotId) {
      const plot = state.kavlingPlots.find((item) => item.id === plotId);
      const cfg = plot && KAVLING_UPGRADES[plot.builtType];
      if (!plot || plot.status !== 'built' || !cfg || plot.staffHired) return false;
      if (state.money < cfg.workerHireCost) {
        showToast(`Kas KosBank belum cukup. Rekrut pekerja perlu Rp ${fmtRp(cfg.workerHireCost)}.`, 'warn');
        return false;
      }
      recordTransaction(-cfg.workerHireCost, `Rekrut pekerja ${cfg.name} Kavling #${plot.num}`, 'expense', 'capex');
      plot.staffHired = true;
      ensureKavlingBusinessVisitors(plot);
      showToast(`${cfg.name} buka. Pekerja sudah direkrut; gaji Rp ${fmtRp(cfg.workerMonthlySalary)} per bulan.`, 'success');
      if (state.selectedPlotId === plot.id) updateKavlingCard(plot);
      updateHUD();
      renderPhoneIfOpen();
      scheduleAutoSave();
      return true;
    }

    function updateKavlingCard(plot) {
      if (!plot) return;
      if (plot.mergedInto) plot = state.kavlingPlots.find((p) => p.id === plot.mergedInto) || plot;
      closeAllSideCards();
      if (window.innerWidth < 820 && state.phoneOpen) togglePhone(false);
      state.selectedPlotId = plot.id;

      const card = document.getElementById('kavling-card');
      const nameEl = document.getElementById('kav-card-name');
      const subEl = document.getElementById('kav-card-sub');
      const bodyEl = document.getElementById('kav-card-body');
      if (!card || !bodyEl) return;

      const bought = getPurchasedPlotsCount();
      nameEl.textContent = `Kavling #${plot.num} • ${plot.status === 'built' ? KAVLING_UPGRADES[plot.builtType].name : plot.variantLabel}`;

      if (plot.status === 'owned_npc') {
        subEl.textContent = plot.urgentSale
          ? `🚨 DIJUAL BU • Pemilik: ${plot.ownerName}`
          : `Pemilik: ${plot.ownerName} (${plot.personality.label})`;
        subEl.className = `text-[11px] ${plot.urgentSale ? 'text-emerald-300' : 'text-amber-300'} font-semibold`;
        const defaultOffer = Math.round((plot.askingPrice * 0.90) / 1_000_000) * 1_000_000;
        const purchasePrice = Math.min(plot.askingPrice, MAX_KAVLING_PURCHASE_PRICE);
        const purchaseGold = calculateGoldCost(purchasePrice, GOLD_PRICE_RATES_PERCENT.plot);
        bodyEl.innerHTML = `
          <div class="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-1">
            ${plot.urgentSale ? `<div class="flex justify-between text-emerald-200"><span>Harga Pasaran</span><span class="font-bold">Rp ${fmtRp(plot.marketPrice)}</span></div>` : ''}
            ${plot.urgentSale ? `<div class="flex justify-between text-rose-200"><span>Batas tawaran BU</span><span class="font-bold">sampai Hari ${plot.urgentExpiresDay} (${Math.max(0, plot.urgentExpiresDay - state.day)} hari)</span></div>` : ''}
            <div class="flex justify-between"><span class="text-slate-400">Harga Pemilik (maks. Rp 200 jt)</span><span class="font-extrabold text-emerald-300 tabular-nums">Rp ${fmtRp(Math.min(plot.askingPrice, MAX_KAVLING_PURCHASE_PRICE))}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Kesempatan Nego</span><span class="font-bold ${plot.lockedToday ? 'text-rose-400' : 'text-sky-300'}">${plot.lockedToday ? 'Tutup Hari Ini' : `${plot.attemptsLeft}× tersisa`}</span></div>
          </div>
          ${renderPaymentMethodSelector('plot')}
          <div class="flex justify-between gap-2 px-1 text-[10px]"><span class="text-slate-400">Biaya beli sesuai metode</span><b class="text-amber-200">${formatPaymentAmount(state.paymentMethods.plot, purchasePrice, purchaseGold)}</b></div>
          <p class="text-[10.5px] text-slate-200 bg-slate-800/70 rounded-xl p-2 border border-white/10 leading-relaxed">${plot.lastOwnerMsg}</p>
          <div class="space-y-1.5">
            <label class="text-[10px] text-slate-300 font-semibold block">Ajukan Harga Nego (Rp)</label>
            <input id="kav-offer-input" type="number" step="1000000" value="${defaultOffer}" class="w-full rounded-xl bg-slate-900 border border-white/15 px-3 py-1.5 text-xs font-bold text-white outline-none tabular-nums" />
            <div class="grid grid-cols-3 gap-1">
              <button data-pct="0.82" class="kav-pct py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200">-18%</button>
              <button data-pct="0.90" class="kav-pct py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-200">-10%</button>
              <button data-pct="0.95" class="kav-pct py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-200">-5%</button>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 pt-0.5">
            <button id="kav-nego-btn" ${plot.lockedToday ? 'disabled' : ''} class="game-btn py-2 rounded-xl text-[11px] font-extrabold ${plot.lockedToday ? 'bg-slate-700 text-slate-400' : 'bg-amber-400 hover:bg-amber-300 text-slate-950'}">Ajukan Nego</button>
            <button id="kav-buy-btn" class="game-btn py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold">Beli • ${formatPaymentAmount(state.paymentMethods.plot, purchasePrice, purchaseGold)}</button>
          </div>
          <div class="text-[10px] text-slate-400 text-center">Penawaran nego tetap dalam Rupiah; pembayaran mengikuti pilihan di atas. Rumah dimiliki: <b>${bought}</b> (1: Warung • 2 sejajar: Indomart/Alfa • 4: Mushola • 20: Arena)</div>
        `;
        bindPaymentMethodSelector(bodyEl, 'plot', () => updateKavlingCard(plot));
        bodyEl.querySelectorAll('.kav-pct').forEach((btn) => {
          btn.onclick = () => {
            const inp = document.getElementById('kav-offer-input');
            if (inp) inp.value = Math.round((plot.askingPrice * Number(btn.dataset.pct)) / 1_000_000) * 1_000_000;
          };
        });
        document.getElementById('kav-nego-btn').onclick = () => submitPlotNegotiation(plot.id, document.getElementById('kav-offer-input')?.value);
        document.getElementById('kav-buy-btn').onclick = () => purchasePlot(plot.id, plot.askingPrice);
      } else if (plot.status === 'foundation') {
        subEl.textContent = 'Fondasi Belum Jadi • Siap Upgrade';
        subEl.className = 'text-[11px] text-sky-300 font-semibold';
        const hasPair = Boolean(findSideBySidePairPlot(plot));
        bodyEl.innerHTML = `
          <div class="rounded-xl bg-sky-950/60 border border-sky-400/30 p-2 text-[10.5px] text-sky-100">
            Total rumah dibeli: <b>${bought}</b> • Pasangan sejajar: <b>${hasPair ? 'Ada ✓' : 'Belum'}</b>
          </div>
          ${renderPaymentMethodSelector('facility')}
          <div class="space-y-1.5">
            ${Object.entries(KAVLING_UPGRADES).map(([k, u]) => {
              const meetsCount = bought >= u.reqBought;
              const meetsPair = !u.reqPair || hasPair;
              const unlocked = meetsCount && meetsPair;
              const goldCost = calculateGoldCost(u.cost, GOLD_PRICE_RATES_PERCENT.facility);
              const priceLabel = formatPaymentAmount(state.paymentMethods.facility, u.cost, goldCost);
              const badgeTxt = u.reqPair ? (hasPair ? '2 Sejajar ✓' : 'Butuh 2 Sejajar') : `Syarat ${u.reqBought} Rmh`;
              return `
                <div class="rounded-xl bg-slate-800/80 border border-white/10 p-2 space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-extrabold text-white">${u.icon} ${u.name}</span>
                    <span class="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full ${unlocked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}">${badgeTxt}</span>
                  </div>
                  <p class="text-[9.5px] text-slate-300 leading-snug">${u.desc}</p>
                  <div class="flex items-center justify-between pt-0.5">
                    <span class="text-[10px] font-bold text-amber-300 tabular-nums">${priceLabel}</span>
                    <button data-kup="${k}" ${unlocked ? '' : 'disabled'} class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold ${unlocked ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950' : 'bg-slate-700 text-slate-400'}">Bangun</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        `;
        bindPaymentMethodSelector(bodyEl, 'facility', () => updateKavlingCard(plot));
        bodyEl.querySelectorAll('[data-kup]').forEach((b) => {
          b.onclick = () => startUpgradeKavling(plot.id, b.dataset.kup);
        });
      } else if (plot.status === 'building') {
        const cfg = KAVLING_UPGRADES[plot.builtType];
        subEl.textContent = `Konstruksi ${cfg.name} (${Math.ceil(plot.buildLeft)} dtk)`;
        subEl.className = 'text-[11px] text-amber-300 font-semibold';
        bodyEl.innerHTML = `<div class="rounded-xl bg-slate-800/80 border border-amber-400/30 p-3 text-center text-slate-200">Tukang sedang menyelesaikan <b>${cfg.icon} ${cfg.name}</b>...</div>`;
      } else {
        const cfg = KAVLING_UPGRADES[plot.builtType];
        subEl.textContent = plot.staffHired ? 'Buka • Milik Juragan' : 'Tutup • Belum ada pekerja';
        subEl.className = `text-[11px] ${plot.staffHired ? 'text-emerald-300' : 'text-amber-300'} font-semibold`;
        bodyEl.innerHTML = `
          <div class="rounded-xl ${plot.staffHired ? 'bg-emerald-950/60 border-emerald-400/35' : 'bg-amber-950/45 border-amber-400/35'} border p-3 space-y-1.5">
            <div class="font-extrabold text-sm text-white">${cfg.icon} ${cfg.name}</div>
            <p class="text-[10.5px] text-emerald-100/90">${cfg.desc}</p>
            ${plot.staffHired ? `
              <div class="border-t border-white/10 pt-1.5 flex justify-between gap-2"><span class="text-slate-300">Pekerja</span><span class="font-bold text-emerald-200">${plot.businessWorker?.name || '1 orang'} ✓</span></div>
              <div class="flex justify-between gap-2"><span class="text-slate-300">Gaji / Bulan</span><span class="font-bold text-amber-200">Rp ${fmtRp(cfg.workerMonthlySalary)}</span></div>
              <div class="flex justify-between gap-2"><span class="text-slate-300">Estimasi Pendapatan</span><span class="font-extrabold text-emerald-300 tabular-nums">+Rp ${fmtRp(cfg.monthlyRev)}/bln</span></div>
            ` : `
              <div class="border-t border-white/10 pt-1.5 text-[10.5px] text-amber-100">Usaha masih tutup. Rekrut satu pekerja untuk menerima pengunjung dan transaksi.</div>
              <div class="flex justify-between gap-2 text-[10px]"><span class="text-slate-300">Biaya rekrutmen</span><b class="text-amber-200">Rp ${fmtRp(cfg.workerHireCost)}</b></div>
              <div class="flex justify-between gap-2 text-[10px]"><span class="text-slate-300">Gaji bulanan</span><b class="text-amber-200">Rp ${fmtRp(cfg.workerMonthlySalary)}</b></div>
              <button id="kav-hire-worker-btn" class="game-btn mt-1 w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold">Rekrut Pekerja • Rp ${fmtRp(cfg.workerHireCost)}</button>
            `}
          </div>`;
        const hireButton = document.getElementById('kav-hire-worker-btn');
        if (hireButton) hireButton.onclick = () => hireKavlingBusinessWorker(plot.id);
      }
      card.classList.remove('hidden');
      syncHudSafeBounds();
    }

    function openMapModal() {
      renderMapModal();
      document.getElementById('map-modal')?.classList.remove('hidden');
    }
    function closeMapModal() {
      document.getElementById('map-modal')?.classList.add('hidden');
    }
    function renderMapModal() {
      const body = document.getElementById('map-modal-body');
      if (!body) return;
      body.innerHTML = MAPS_DATA.map((m) => `
        <div class="rounded-2xl bg-gradient-to-br ${m.gradient} border ${m.active ? 'border-emerald-400/60' : 'border-white/15 opacity-90'} p-3.5 flex flex-col justify-between gap-2.5">
          <div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-black text-white">${m.icon} ${m.name}</span>
              <span class="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${m.active ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40' : 'bg-amber-500/20 text-amber-200 border border-amber-400/35'}">${m.badge}</span>
            </div>
            <p class="text-[10.5px] text-slate-200/90 mt-2 leading-relaxed">${m.desc}</p>
          </div>
          <button data-map-id="${m.id}" class="game-btn w-full py-2 rounded-xl text-[11px] font-extrabold ${m.active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/10'}">
            ${m.active ? '✓ Sedang Dimainkan' : '🔒 Hadir di Next Update'}
          </button>
        </div>
      `).join('');
      body.querySelectorAll('[data-map-id]').forEach((btn) => {
        btn.onclick = () => {
          const m = MAPS_DATA.find((x) => x.id === btn.dataset.mapId);
          if (!m) return;
          if (m.active) closeMapModal();
          else showToast(`🗺️ Map ${m.name} akan hadir di Next Update!`, 'info');
        };
      });
    }

    function createRealisticRiceClumpGeometry() {
      const positions = [], tips = [], indices = [];
      let vOffset = 0;
      const bladeCount = 10, segs = 3;
      for (let b = 0; b < bladeCount; b++) {
        const angle = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.18;
        const dirX = Math.cos(angle), dirZ = Math.sin(angle);
        const perpX = -dirZ, perpZ = dirX;
        const len = 0.62 + (b % 3) * 0.14;
        const archOut = 0.28 + (b % 2) * 0.22;
        const baseW = 0.065;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const r = archOut * Math.pow(t, 1.25) + 0.04;
          const y = len * (t * 1.18 - 0.34 * t * t);
          const halfW = baseW * (1.0 - t * 0.85);
          positions.push(
            dirX * r - perpX * halfW, y, dirZ * r - perpZ * halfW,
            dirX * r + perpX * halfW, y, dirZ * r + perpZ * halfW
          );
          tips.push(t, t);
        }
        for (let s = 0; s < segs; s++) {
          const i0 = vOffset + s * 2;
          indices.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
        }
        vOffset += (segs + 1) * 2;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('aTip', new THREE.Float32BufferAttribute(tips, 1));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    function buildRiceFieldsAndMountains() {
      const ditch = new THREE.Mesh(new THREE.PlaneGeometry(154, 2.4), riverMat);
      ditch.rotation.x = -Math.PI / 2; ditch.position.set(1.0, -0.02, 21.8); scene.add(ditch);

      // Tanggul batu lurus tepi sungai agar batas aliran searah garis kanal semakin jelas
      [-1.24, 1.24].forEach((offZ) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(154, 0.16, 0.20), MAT.stone);
        curb.position.set(1.0, 0.04, 21.8 + offZ); curb.receiveShadow = true; scene.add(curb);
      });

      [-14, 18].forEach((bx) => {
        const br = new THREE.Group(); br.position.set(bx, 0.14, 21.8);
        for (let i = -3; i <= 3; i++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 6), MAT.bamboo);
          log.rotation.x = Math.PI / 2; log.position.set(i * 0.22, 0, 0); log.castShadow = true; br.add(log);
        }
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), MAT.bamboo);
        rail.rotation.x = Math.PI / 2; rail.position.set(-0.72, 0.78, 0); br.add(rail);
        scene.add(br);
      });

      const paddies = [
        { x: -34, z: 36, w: 32, d: 24, phase: 'harvest', cols: 24, rows: 13 },
        { x: -2,  z: 36, w: 30, d: 24, phase: 'lush',    cols: 24, rows: 13 },
        { x: 30,  z: 36, w: 32, d: 24, phase: 'young',   cols: 24, rows: 13 },
        { x: -16, z: 60, w: 66, d: 22, phase: 'water',   cols: 28, rows: 11 },
        { x: 34,  z: 60, w: 34, d: 22, phase: 'harvest', cols: 20, rows: 11 }
      ];
      const clumpGeo = createRealisticRiceClumpGeometry();
      const totalClumps = paddies.reduce((sum, p) => sum + p.cols * p.rows, 0);
      const riceInst = new THREE.InstancedMesh(clumpGeo, riceMat, totalClumps);
      const dummy = new THREE.Object3D();
      const colAttr = new THREE.Color();
      let idx = 0;

      paddies.forEach((p) => {
        const bund = new THREE.Mesh(new THREE.BoxGeometry(p.w + 1.0, 0.24, p.d + 1.0), MAT.bund);
        bund.position.set(p.x, 0.01, p.z); bund.receiveShadow = true; scene.add(bund);
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), (p.phase === 'water' || p.phase === 'young') ? waterMat : MAT.soil);
        sheet.rotation.x = -Math.PI / 2; sheet.position.set(p.x, 0.145, p.z); scene.add(sheet);

        for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
          const rx = p.x - p.w * 0.46 + (c / Math.max(1, p.cols - 1)) * p.w * 0.92 + rand(-0.14, 0.14);
          const rz = p.z - p.d * 0.46 + (r / Math.max(1, p.rows - 1)) * p.d * 0.92 + rand(-0.14, 0.14);
          const scY = p.phase === 'water' ? 0.38 : p.phase === 'young' ? 0.75 : p.phase === 'lush' ? 1.15 : 1.08;
          dummy.position.set(rx, 0.14, rz);
          dummy.rotation.y = Math.random() * Math.PI;
          dummy.scale.set(rand(0.9, 1.3), scY * rand(0.85, 1.18), rand(0.9, 1.3));
          dummy.updateMatrix();
          riceInst.setMatrixAt(idx, dummy.matrix);
          if (p.phase === 'harvest') colAttr.setRGB(rand(0.75, 0.88), rand(0.68, 0.78), rand(0.18, 0.25));
          else if (p.phase === 'lush') colAttr.setRGB(rand(0.24, 0.35), rand(0.56, 0.68), rand(0.16, 0.22));
          else if (p.phase === 'young') colAttr.setRGB(rand(0.38, 0.48), rand(0.68, 0.78), rand(0.24, 0.30));
          else colAttr.setRGB(rand(0.28, 0.36), rand(0.54, 0.62), rand(0.19, 0.25));
          riceInst.setColorAt(idx, colAttr);
          idx++;
        }
      });
      riceInst.instanceMatrix.needsUpdate = true;
      if (riceInst.instanceColor) riceInst.instanceColor.needsUpdate = true;
      scene.add(riceInst);

      // Saung bambu di sawah
      const saung = new THREE.Group(); saung.position.set(14, 0.14, 34);
      [[-1.3,-1.0],[1.3,-1.0],[-1.3,1.0],[1.3,1.0]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 6), MAT.bamboo);
        p.position.set(px, 1.18, pz); p.castShadow = true; saung.add(p);
      });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 2.4), MAT.bamboo); floor.position.y = 0.72; saung.add(floor);
      const sRoof = createHipRoofMesh(1.9, 1.6, 0.7, 1.45, MAT.thatch); sRoof.position.y = 2.32; saung.add(sRoof);
      const lMat = new THREE.MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xffb347, emissiveIntensity: 0.0 });
      const lant = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lMat); lant.position.set(0, 2.05, 0); saung.add(lant);
      streetLampBulbs.push(lMat);
      scene.add(saung);

      // Pohon kelapa berbatang beruas, pelepah menyirip, dan tandan buah di pematang sawah.
      const palmSpots = [[-48, 24.6], [-22, 24.5], [-4, 24.5], [12, 24.8], [34, 24.8], [56, 24.8], [-28, 48], [26, 52]];
      const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x76583c, roughness: 0.94 });
      const palmRibMat = new THREE.MeshStandardMaterial({ color: 0x809347, roughness: 0.88 });
      const palmCrownMat = new THREE.MeshStandardMaterial({ color: 0x426b32, roughness: 0.9 });
      const palmFruitMats = [
        new THREE.MeshStandardMaterial({ color: 0x527537, roughness: 0.82 }),
        new THREE.MeshStandardMaterial({ color: 0x8a7040, roughness: 0.94 })
      ];
      const palmScarMat = new THREE.MeshStandardMaterial({ color: 0x987351, roughness: 0.94 });

      function createPalmTrunkGeometry(height, leanX, leanZ) {
        const rings = 18, radial = 10;
        const positions = [], indices = [];
        const centers = [];
        for (let iy = 0; iy <= rings; iy++) {
          const t = iy / rings;
          const bend = t * t * (0.72 + 0.28 * t);
          const cx = leanX * bend, cz = leanZ * bend;
          const radius = 0.34 * (1 - t) + 0.135 * t;
          centers.push([cx, height * t, cz]);
          for (let ir = 0; ir < radial; ir++) {
            const a = (ir / radial) * Math.PI * 2;
            const variation = 1 + 0.035 * Math.sin(a * 3 + iy * 0.62);
            positions.push(cx + Math.cos(a) * radius * variation, height * t, cz + Math.sin(a) * radius * variation);
          }
        }
        for (let iy = 0; iy < rings; iy++) for (let ir = 0; ir < radial; ir++) {
          const a = iy * radial + ir;
          const b = iy * radial + (ir + 1) % radial;
          const c = (iy + 1) * radial + ir;
          const d = (iy + 1) * radial + (ir + 1) % radial;
          indices.push(a, c, b, b, c, d);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return { geometry, centers };
      }

      function createPalmFrondGeometry(length, seed) {
        const positions = [], colors = [], indices = [];
        const shades = [new THREE.Color(0x28623a), new THREE.Color(0x397844), new THREE.Color(0x4a8849)];
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 1; i <= 15; i++) {
            const t = i / 16;
            const y = length * t;
            const z = -length * 0.48 * Math.pow(t, 1.55);
            const span = length * 0.31 * Math.pow(Math.sin(Math.PI * t), 0.72) * (1 - 0.28 * t);
            const base = [0, y, z];
            const outer = [side * span * 0.64, y - span * 0.20, z - span * 0.07];
            const tip = [side * span, y - span * 0.56, z + span * 0.05];
            const inner = [side * span * 0.47, y - span * 0.43, z + span * 0.025];
            const first = positions.length / 3;
            positions.push(...base, ...outer, ...tip, ...inner);
            const color = shades[(i + seed + (side > 0 ? 1 : 0)) % shades.length];
            for (let v = 0; v < 4; v++) {
              const light = v === 2 ? 1.12 : 0.88 + (i % 3) * 0.06;
              colors.push(Math.min(1, color.r * light), Math.min(1, color.g * light), Math.min(1, color.b * light));
            }
            indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
          }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        return geometry;
      }

      palmSpots.forEach(([px, pz], idx) => {
        if (!isSafeForTree(px, pz, 1.7)) return;
        const h = rand(6.8, 9.2);
        const leanX = rand(-1.05, 1.05), leanZ = rand(-0.9, 0.9);
        const pg = new THREE.Group();
        const trunkData = createPalmTrunkGeometry(h, leanX, leanZ);
        const trunk = new THREE.Mesh(trunkData.geometry, trunkMat);
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        pg.add(trunk);

        // Scar melingkar tipis mengikuti lengkungan batang muda.
        for (let ring = 2; ring <= 15; ring++) {
          const t = ring / 18;
          const [cx, cy, cz] = trunkData.centers[ring];
          const radius = 0.34 * (1 - t) + 0.135 * t;
          const scar = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, 0.018, 4, 12), palmScarMat);
          scar.rotation.x = Math.PI / 2;
          scar.position.set(cx, cy, cz);
          pg.add(scar);
        }

        const top = new THREE.Group();
        top.position.set(leanX, h, leanZ);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), palmCrownMat);
        crown.scale.set(1, 0.8, 1);
        top.add(crown);
        for (let f = 0; f < 9; f++) {
          const length = rand(3.0, 4.1);
          const frond = new THREE.Group();
          const geometry = createPalmFrondGeometry(length, idx + f);
          const leaves = new THREE.Mesh(geometry, palmLeafMat);
          leaves.castShadow = true;
          frond.add(leaves);
          const ribCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0, 0.02, 0),
            new THREE.Vector3(0, length * 0.67, -length * 0.14),
            new THREE.Vector3(0, length, -length * 0.48)
          );
          const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.035, 5, false), palmRibMat);
          frond.add(rib);
          frond.rotation.y = (f / 9) * Math.PI * 2 + idx * 0.27;
          frond.rotation.x = -rand(0.92, 1.23);
          frond.rotation.z = rand(-0.08, 0.08);
          top.add(frond);
        }

        // Buah kelapa oval dengan tangkai kecil, bergerombol tepat di bawah mahkota.
        for (let fruit = 0; fruit < 4; fruit++) {
          const angle = fruit * (Math.PI * 2 / 4) + idx * 0.44;
          const radius = 0.25 + rand(0, 0.08);
          const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), palmFruitMats[(fruit + idx) % palmFruitMats.length]);
          coconut.scale.set(0.82, 1.12, 0.84);
          coconut.position.set(Math.cos(angle) * radius, -0.34 + (fruit % 2) * 0.08, Math.sin(angle) * radius);
          coconut.rotation.z = Math.cos(angle) * 0.22;
          coconut.castShadow = true;
          top.add(coconut);
        }
        pg.add(top);
        pg.position.set(px, 0, pz);
        scene.add(pg);
      });

      // Pegunungan vulkanik
      const mtnGeo = new THREE.PlaneGeometry(154, 100, 64, 28);
      mtnGeo.rotateX(-Math.PI / 2);
      const mp = mtnGeo.attributes.position;
      for (let i = 0; i < mp.count; i++) {
        const x = mp.getX(i), z = mp.getZ(i);
        const d1 = Math.hypot((x + 38) * 0.8, (z - 14) * 1.15);
        const d2 = Math.hypot(x * 0.72, (z - 18) * 1.05);
        const d3 = Math.hypot((x - 40) * 0.85, (z - 10) * 1.15);
        const peak = (Math.exp(-d1 * d1 / 1450) * 44) + (Math.exp(-d2 * d2 / 1850) * 58) + (Math.exp(-d3 * d3 / 1500) * 38);
        const ridge = Math.sin(x * 0.085 + z * 0.04) * Math.cos(z * 0.065) * 4.5;
        const crater = d2 < 9 ? (9 - d2) * 0.65 : 0;
        mp.setY(i, Math.max(0, peak + ridge * Math.min(1, peak / 20) - crater));
      }
      mtnGeo.computeVertexNormals();
      const mountains = new THREE.Mesh(mtnGeo, mountainMat); mountains.position.set(1, -1.2, 112); scene.add(mountains);

      // Burung beterbangan di langit sawah
      const birdGeo = new THREE.BoxGeometry(0.45, 0.04, 0.14);
      const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
      for (let i = 0; i < 8; i++) {
        const bg = new THREE.Group();
        const wl = new THREE.Mesh(birdGeo, birdMat); wl.position.x = -0.22;
        const wr = new THREE.Mesh(birdGeo, birdMat); wr.position.x = 0.22;
        bg.add(wl, wr);
        bg.position.set(rand(-35, 35), rand(16, 26), rand(22, 58));
        scene.add(bg);
        state.birds.push({ g: bg, wl, wr, speed: rand(3.5, 6.2), phase: rand(0, 10) });
      }
    }
