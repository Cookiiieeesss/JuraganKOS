import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Vector3 } from 'three';
import { loadGameSource } from './load-game-source.mjs';

const { combined: source, runtime: gameSource, facilities: facilityMesh, walkway: walkwaySource } = await loadGameSource();
const { createKampungBusinessWalkway, createNpcObstacleDetourPlanner } = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(walkwaySource)}`);
const kampungRoadXs = [-73.2, -48.2, -23.2, 1, 25.2, 50.2, 75.2];
const kampungRoadZs = [-35.4, -60.4, -85.4, -109.4];
const kampungMapBounds = { minX: -75.8, maxX: 77.8, minZ: -111.4, maxZ: 12.7 };
const kosCollisionBoxes = [
  { minX: -21.6, maxX: 23.6, minZ: -33.8, maxZ: 10.1 },
  { minX: 6.1, maxX: 9.1, minZ: 5.4, maxZ: 8.2 },
  { minX: 19.6, maxX: 21.6, minZ: -31.5, maxZ: -29.5 }
];

function isInsideKos(pos, pad = 0) {
  return kosCollisionBoxes.some((box) =>
    pos.x > box.minX - pad && pos.x < box.maxX + pad &&
    pos.z > box.minZ - pad && pos.z < box.maxZ + pad
  );
}

function createWalkway(isNpcGroundStepBlocked = () => false) {
  return createKampungBusinessWalkway({
    THREE: { Vector3 },
    KAMPUNG_V_ROADS: kampungRoadXs.filter((x) => x !== 1),
    KAMPUNG_H_ROADS: kampungRoadZs,
    KAMPUNG_CENTER_V_ROAD: 1,
    KAMPUNG_ROAD_W: 4,
    KAMPUNG_MAP_BOUNDS: kampungMapBounds,
    KOS_FRONTAGE_WALKWAY_Z: 12.15,
    isInsideKosExclusion: isInsideKos,
    isNpcGroundStepBlocked
  });
}

test('game source is grouped by feature folders and assembled through the runtime manifest', async () => {
  const { html, entry } = await loadGameSource();
  assert.match(html, /href="\.\/src\/styles\/game\.css"/);
  assert.match(html, /src="\.\/src\/game\/main\.js"/);
  assert.match(entry, /import 'virtual:juragan-kos-runtime'/);
  assert.match(gameSource, /function createBuiltFacilityMesh|createBuiltFacilityMeshFactory/);
  assert.match(facilityMesh, /export function createBuiltFacilityMeshFactory/);
  assert.match(walkwaySource, /export function createKampungBusinessWalkway/);
});

test('NPC ground movement checks static geometry and rotated plot footprints', () => {
  assert.match(source, /function cacheNpcEnvironmentCollisionBoxes\(\)/);
  assert.match(source, /function isNpcGroundStepBlocked\(actor, from, to, allowedPlotId = null, mover = actor\?\.mesh\)/);
  assert.match(source, /const hit = new THREE\.Mesh\(new THREE\.BoxGeometry\(0\.68, 1\.85, 0\.68/);
  assert.match(source, /const isVehicleMover = mover !== actor\?\.mesh/);
  assert.match(source, /const bodyRadius = isVehicleMover \? 0\.62 : isRoomDoorwayTransit\(from, to, state\.rooms\) \? 0\.30 : 0\.34/);
  assert.match(source, /if \(plot\.mergedInto\) continue/);
  assert.match(source, /if \(plot\.id === allowedPlotId\) continue/);
  assert.match(source, /vehicleFootprintIntersectsAabb\(vehicleFootprint, box, 0\.08\)/);
  assert.match(source, /vehicleFootprintsOverlap\(vehicleFootprint, plotFootprint, 0\.08\)/);
  assert.match(source, /function moveNpcTowardPoint\(actor, target, dt, speed = actor\.speed, allowedPlotId = null, mover = actor\.mesh\)/);
  assert.match(source, /cacheNpcEnvironmentCollisionBoxes\(\);\s*initNPCsAndTraffic\(\)/);
  assert.match(source, /function moveFacilityVisitor[\s\S]{0,220}actor\.businessEmployee \|\| actor\.facilityOpenAccess/);
  assert.match(source, /function updateVillagerBehavior[\s\S]{0,900}moveNpcTowardPoint\(v, tgt, dt, v\.speed\)/);
  assert.match(source, /const side = 1;\s*const detourStep = step \* 0\.72/);
  assert.ok(source.includes('const candidates = mover !== actor?.mesh ? [direct] : ['));
  assert.match(source, /sideX \* detourStep/);
  assert.match(source, /const overlapsOtherVehicle = \(position, yaw, halfLength, halfWidth\) =>/);
  assert.match(source, /vehicleFootprintsOverlap\(movingEndFootprint, otherFootprint, 0\.08\)/);
  assert.match(source, /for \(const vehicle of state\.vehicles \|\| \[\]\)/);
  assert.match(source, /for \(const npc of state\.npcs \|\| \[\]\)/);
  assert.match(source, /if \(isNonTenantNpc\(actor\)\) \{[\s\S]{0,450}KOS_EXCLUSION_BOXES/);
  assert.doesNotMatch(source, /if \(pos\.z > 12\.15 && pos\.z < 24\.5\)/);
});

test('moving actors and vehicles are excluded from static NPC collision snapshots', () => {
  assert.match(source, /g\.userData = \{ wheels, hlMat, tlMat, headlightMaterial: hlMat, npcCollisionIgnore: true \}/);
  assert.match(source, /g\.userData\.npcCollisionIgnore = true/);
  assert.match(source, /root\.userData\.npcCollisionIgnore = true/);
  assert.match(source, /parent\.userData\?\.npcCollisionIgnore/);
});

test('kampung residents can roam the full road grid while Kos remains private', () => {
  assert.match(source, /function pickKampungRoadTarget\(\)[\s\S]{0,650}KAMPUNG_MAP_BOUNDS\.minZ[\s\S]{0,280}KAMPUNG_H_ROADS/);
  assert.match(source, /pickKampungRoadTarget\(\),\s*pickKampungRoadTarget\(\),\s*pickKampungRoadTarget\(\)/);
  assert.match(source, /function isInsideKosExclusion\(pos, pad = 0\)/);
  assert.match(source, /if \(npc\.isTenant \|\| npc\.isStaff \|\| npc\.isThief\) return false/);
  assert.match(source, /if \(npc\.isFoodCourier\) return false/);
});

test('business facades have doors and windows shaped for each use', () => {
  assert.match(facilityMesh, /const makeOpeningBody =/);
  assert.match(facilityMesh, /materials\[faceIndex\] = openMat/);
  assert.match(facilityMesh, /hinge\.rotation\.y = 0\.68/);
  assert.match(facilityMesh, /if \(type === 'warung'\)[\s\S]{0,2500}addFrontWindow\([\s\S]{0,300}addFrontDoor\(/);
  assert.match(facilityMesh, /if \(type === 'indomart' \|\| type === 'alfa'\)[\s\S]{0,5000}const slideZ[\s\S]{0,1300}sideWindowGeo/);
  assert.match(facilityMesh, /if \(type === 'mushola'\)[\s\S]{0,2600}addFrontDoor\(0, 1\.25/);
  assert.match(facilityMesh, /padelDoorWidth[\s\S]{0,900}doorLeaf/);
  assert.match(facilityMesh, /fieldGateWidth[\s\S]{0,1800}const leaf = new THREE\.Group\(\)/);
  assert.match(source, /function getBusinessDoorLocalX\(plot\)[\s\S]{0,600}function getBusinessDoorLocalZ\(plot\)/);
  assert.match(source, /worker\.walkQueue = \[[\s\S]{0,280}doorZ - 0\.72[\s\S]{0,180}worker\.businessInteriorPoint\.clone\(\)/);
  assert.match(source, /function getBusinessCustomerPoint\(plot, npc\)[\s\S]{0,900}slots\[slotIndex % slots\.length\]/);
  assert.match(source, /function reserveBusinessCustomerSlot\(plot, npc\)[\s\S]{0,450}Array\(5\)\.fill\(null\)/);
  assert.match(source, /function releaseBusinessCustomerSlot\(npc\)/);
  assert.match(source, /plot\.activeCustomerSlots\?\.filter\(Boolean\)\.length/);
  assert.match(source, /const target = getBusinessCustomerPoint\(plot, v\)/);
});

test('kampung walking routes go around the Kos boundary instead of stalling at its frontage', () => {
  assert.match(walkwaySource, /const sidewalkOffset = KAMPUNG_ROAD_W \/ 2 \+ 0\.6/);
  assert.match(walkwaySource, /if \(isInsideKosExclusion\(point, 0\.62\)\) return false/);
  assert.match(walkwaySource, /isNpcGroundStepBlocked\(actor, segmentStart, segmentEnd\)/);
  assert.match(source, /const sideOffset = roadX === -23\.2 \? -sidewalkOffset/);
  assert.match(source, /roadZ \+ sideOffset/);
});

test('exterior pedestrian targets follow the marked sidewalk lanes, not road centers', () => {
  assert.match(source, /const PERIM_W = -25\.8/);
  assert.match(source, /const PERIM_E = 27\.8/);
  assert.match(source, /const PERIM_N = -38\.0/);
  assert.match(source, /function buildExteriorWaypoints\(from, to, actor = null\)\s*\{\s*return getKampungBusinessWalkway\(from, to, actor\)/);
  assert.match(source, /const target = goingHome \? getPakSlametHomePosition\(\) : PAK_SLAMET_POST_POSITION/);
  assert.match(source, /getKampungBusinessWalkway\(npc\.mesh\.position, target, npc\)/);
  assert.match(walkwaySource, /const sidewalkOffset = KAMPUNG_ROAD_W \/ 2 \+ 0\.6/);
});

test('the west-to-east frontage route stays on the marked sidewalks', () => {
  const route = createWalkway()(
    new Vector3(-75.8, 0.08, 12.15),
    new Vector3(77.8, 0.08, -38)
  );
  const sidewalkOffset = 2.6;
  const sidewalkXs = kampungRoadXs.flatMap((x) => [x - sidewalkOffset, x + sidewalkOffset]);
  const sidewalkZs = [...kampungRoadZs.flatMap((z) => [z - sidewalkOffset, z + sidewalkOffset]), 12.15];

  assert.ok(route.length > 0);
  assert.ok(route.at(-1).distanceTo(new Vector3(77.8, 0.08, -38)) < 0.001);
  for (const point of route) {
    assert.ok(
      sidewalkXs.some((x) => Math.abs(point.x - x) < 0.001) ||
      sidewalkZs.some((z) => Math.abs(point.z - z) < 0.001),
      `Waypoint (${point.x}, ${point.z}) left the marked sidewalk route`
    );
    assert.ok(!kampungRoadXs.some((x) => Math.abs(point.x - x) < 0.001));
    assert.ok(!kampungRoadZs.some((z) => Math.abs(point.z - z) < 0.001));
  }
});

test('villagers stay on sidewalk lanes and reroute around blocked buildings', () => {
  const start = new Vector3(-70.3, 0.08, -98);
  const destination = new Vector3(52.8, 0.08, -82.8);
  const actor = { mesh: { position: start.clone() } };
  const route = createWalkway((_, from, to) => {
    const steps = Math.max(1, Math.ceil(from.distanceTo(to) / 0.2));
    for (let step = 0; step <= steps; step++) {
      const progress = step / steps;
      const point = new Vector3(
        from.x + (to.x - from.x) * progress,
        0.08,
        from.z + (to.z - from.z) * progress
      );
      if (isInsideKos(point, 0.38)) return true;
    }
    return false;
  })(start, destination, actor);

  assert.ok(route.length > 0);
  assert.ok(route.at(-1).distanceTo(destination) < 0.001);
  let previous = start;
  const sidewalkOffset = 2.6;
  const sidewalkXs = kampungRoadXs.flatMap((x) => [x - sidewalkOffset, x + sidewalkOffset]);
  const sidewalkZs = [...kampungRoadZs.flatMap((z) => [z - sidewalkOffset, z + sidewalkOffset]), 12.15];
  for (const point of route) {
    assert.ok(
      sidewalkXs.some((x) => Math.abs(point.x - x) < 0.001) ||
      sidewalkZs.some((z) => Math.abs(point.z - z) < 0.001),
      `Waypoint (${point.x}, ${point.z}) left the sidewalk network`
    );
    const steps = Math.max(1, Math.ceil(previous.distanceTo(point) / 0.2));
    for (let step = 0; step <= steps; step++) {
      const progress = step / steps;
      const x = previous.x + (point.x - previous.x) * progress;
      const z = previous.z + (point.z - previous.z) * progress;
      assert.equal(isInsideKos(new Vector3(x, 0.08, z), 0.38), false);
    }
    previous = point;
  }

  const wall = { minX: 38, maxX: 42, minZ: -84, maxZ: -81 };
  const blockedWalkway = createWalkway((_, from, to) => {
    const steps = Math.max(1, Math.ceil(from.distanceTo(to) / 0.2));
    for (let step = 0; step <= steps; step++) {
      const progress = step / steps;
      const x = from.x + (to.x - from.x) * progress;
      const z = from.z + (to.z - from.z) * progress;
      if (isInsideKos(new Vector3(x, 0.08, z), 0.38) ||
          (x > wall.minX && x < wall.maxX && z > wall.minZ && z < wall.maxZ)) return true;
    }
    return false;
  });
  const blockedStart = new Vector3(27.8, 0.08, -82.8);
  const blockedTarget = new Vector3(52.8, 0.08, -82.8);
  const detour = blockedWalkway(blockedStart, blockedTarget, { mesh: { position: blockedStart.clone() } });
  assert.ok(detour.length > 3);
  previous = blockedStart;
  for (const point of detour) {
    const steps = Math.max(1, Math.ceil(previous.distanceTo(point) / 0.2));
    for (let step = 0; step <= steps; step++) {
      const progress = step / steps;
      const x = previous.x + (point.x - previous.x) * progress;
      const z = previous.z + (point.z - previous.z) * progress;
      assert.equal(x > wall.minX && x < wall.maxX && z > wall.minZ && z < wall.maxZ, false);
    }
    previous = point;
  }
});

test('shared NPC obstacle detours route around a wall instead of stalling at a waypoint', () => {
  const wall = { minX: 0.8, maxX: 1.2, minZ: -0.65, maxZ: 0.65 };
  const isBlocked = (_, from, to) => {
    const steps = Math.max(1, Math.ceil(from.distanceTo(to) / 0.1));
    for (let step = 0; step <= steps; step++) {
      const progress = step / steps;
      const x = from.x + (to.x - from.x) * progress;
      const z = from.z + (to.z - from.z) * progress;
      if (x > wall.minX - 0.34 && x < wall.maxX + 0.34 &&
          z > wall.minZ - 0.34 && z < wall.maxZ + 0.34) return true;
    }
    return false;
  };
  const findDetour = createNpcObstacleDetourPlanner({
    THREE: { Vector3 },
    isNpcGroundStepBlocked: isBlocked
  });
  const start = new Vector3(0, 0.08, 0);
  const target = new Vector3(3, 0.08, 0);
  const route = findDetour({ mesh: { position: start } }, start, target);

  assert.ok(route.length > 1);
  let previous = start;
  for (const point of route) {
    assert.equal(isBlocked(null, previous, point), false);
    previous = point;
  }
});

test('NPC traffic avoids the highway lanes and keeps opposite kampung directions separated', () => {
  assert.match(source, /const laneZ = dir === 1 \? 18\.15 : 14\.95/);
  assert.doesNotMatch(source, /const laneZ = dir === 1 \? 20\.0 : 13\.30/);
  assert.match(source, /new THREE\.Vector3\(westX - 0\.78, 0\.08, 18\.15\)/);
  assert.match(source, /new THREE\.Vector3\(eastX - 0\.78, 0\.08, 14\.95\)/);
  assert.match(source, /wouldOverlap\(other\.mesh\.position, 1\.8\)/);
  assert.match(walkwaySource, /horizontalLanes\.push\(KOS_FRONTAGE_WALKWAY_Z\)/);
});

test('tenant motorcycles and food couriers use their own marked paths through the gate', () => {
  assert.match(source, /function buildPathFromWestRoadToGate\(isMoto = false\)[\s\S]{0,500}new THREE\.Vector3\(GATE_CENTER_X, 0\.05, 18\.25\)[\s\S]{0,400}BLUE_PATH_PARKING_Z/);
  assert.match(source, /courier\.deliveryRoute = buildOjolSecurityRoute\(\{/);
  assert.match(source, /courier\.walkQueue = courier\.deliveryRoute\.map/);
  assert.match(source, /pickupMethod: state\.securityLevel === 0 \? 'meet-at-foundation' : 'meet-at-post'/);
  assert.match(source, /buildOjolDepartureRoute\(courier\.deliveryRoute\)/);
  assert.match(source, /segmentCrossesGatePortal\(pos, target, PORTAL_Z, GATE_CENTER_X, 3\.5\)/);
});

test('each Trash Center sits to the right of its block and tenants follow the front walkway', () => {
  assert.match(source, /const blockRightX = block\.xCenter \+ ROOM_WIDTH \* MAX_ROOMS_PER_BLOCK \/ 2/);
  assert.match(source, /center\.position\.set\(blockRightX \+ 0\.98, 0, block\.zCenter \+ 0\.45\)/);
  assert.match(source, /center\.rotation\.y = Math\.PI \/ 2/);
  assert.match(source, /function buildTrashCenterPath\(room\)/);
  assert.match(source, /new THREE\.Vector3\(block\.trashCenterPoint\.x, 0\.08, frontWalkZ\)/);
  assert.match(source, /t\.trashCarryRoute = buildTrashCenterPath\(rm\)/);
  assert.match(source, /const TRASH_CENTER_INSTALL_COST = 3_600_000/);
  assert.match(source, /Upgrade Tambahan: Trash Center Blok/);
  assert.match(source, /data-trash-center="\$\{block\.id\}"/);
  assert.match(source, /trashCenterPurchased: Boolean\(b\.trashCenterPurchased \|\| b\.trashCenter\)/);
  assert.match(source, /if \(b\.trashCenterPurchased\) installBlockTrashCenter\(b, \{ silent: true \}\)/);
  assert.match(source, /trashCenterPurchaseRecorded/);
  assert.match(source, /if \(block\?\.trashCenterPurchased && block\.trashCenter && block\.trashCenterPoint\)[\s\S]{0,350}Sampahnya nanti saya buang ke Trash Center Blok/);
  assert.match(source, /Maaf pak, saya belum bisa buang sampah karena gak ada trash center/);
});

test('developer support links are present in Settings and the in-game WhatsApp message', async () => {
  const ledgerSource = await readFile(new URL('../src/features/chat/conversation-ledger.mjs', import.meta.url), 'utf8');
  assert.equal((source.match(/https:\/\/saweria\.co\/Cookiiieeesss/g) || []).length, 2);
  assert.match(source, /☕ Support Aku/);
  assert.match(source, /☕ Support Dev/);
  assert.match(source, /id: 'developer-support'[\s\S]{0,700}kind: 'developerSupport'/);
  assert.match(source, /id: 'developer-support'[^\n]*priority: true/);
  assert.match(source, /message\.priority \? '<div class="mb-1\.5 w-fit rounded-full bg-amber-100/);
  assert.match(source, /previousDayMinutes < 12 \* 60 && currentDayMinutes >= 12 \* 60[\s\S]{0,80}openPriorityDeveloperMessage\(\)/);
  assert.equal((source.match(/openPriorityDeveloperMessage\(\);/g) || []).length, 1);
  assert.match(source, /function openPriorityDeveloperMessage\(\)[\s\S]{0,500}togglePhone\(true\)/);
  assert.match(source, /if \(message\) message\.time = fmtStamp\(\)/);
  assert.match(source, /markConversationRead\(ch, state\.gameMinutes\)/);
  assert.match(ledgerSource, /chat\.developerMessageRead = true/);
  assert.match(source, /Kalau kakak berkenan, bantu support aku lewat Saweria/);
  assert.match(source, /Aku Supportnya nanti ya/);
});

test('supporter billboard is account-gated, uses the current Kos name, and displays the game logo', () => {
  assert.match(source, /supporterBillboardEligible: player\.supporterBillboardEligible === true/);
  assert.match(source, /function syncSupporterBillboard\(\)[\s\S]{0,360}state\.account\?\.supporterBillboardEligible/);
  assert.match(source, /function updateSupporterBillboardArtwork\(\)[\s\S]{0,1600}#main-menu img/);
  assert.match(source, /ctx\.fillText\('KOSAN'/);
  assert.match(source, /ctx\.fillText\(kosName/);
  assert.match(source, /ctx\.fillText\('TERKEREN DAN AMAN'/);
  assert.match(source, /group\.position\.set\(70\.5, 0\.02, 8\.55\)/);
});

test('the later-support response is sent in-game once after three seconds and survives save reload', () => {
  assert.match(source, /function sendDeveloperSupportLater\(chat\)/);
  assert.match(source, /chat\.supportReplyDueAt = Date\.now\(\) \+ 3000/);
  assert.match(source, /Oke kak, Semoga kakak suka sama game aku ya/);
  assert.match(source, /developerSupportReplyTimers\.has\(chat\.id\)/);
  assert.match(source, /supportReplyPending: Boolean\(c\.supportReplyPending\)/);
  assert.match(source, /resumeDeveloperSupportReply\(\);/);
});

test('incoming NPC WhatsApp replies are styled by the NPC and lender chat', () => {
  assert.match(source, /function naturalizeTenantWhatsAppText\(tenant, text\)/);
  assert.match(source, /jorok: \['Hehe, iya Pak\.'/);
  assert.match(source, /gamer: \['Siap Pak, noted ya\.'/);
  assert.match(source, /function naturalizeGuardWhatsAppText\(text\)/);
  assert.match(source, /function naturalizeNpcWhatsAppText\(chat, sender, text\)/);
  assert.match(source, /const displayText = from === 'them' \? naturalizeNpcWhatsAppText\(chat, sender, text\) : text/);
  assert.match(source, /function naturalizeSavedChatHistory\(chat\)/);
  assert.match(source, /naturalizeSavedChatHistory\(existing\)/);
});
