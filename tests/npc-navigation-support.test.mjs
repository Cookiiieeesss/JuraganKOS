import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGameSource } from './load-game-source.mjs';

const { combined: source, runtime: gameSource, facilities: facilityMesh, walkway: walkwaySource } = await loadGameSource();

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
  assert.match(source, /plot\.id === allowedPlotId \|\| plot\.mergedInto/);
  assert.match(source, /function moveNpcTowardPoint\(actor, target, dt, speed = actor\.speed, allowedPlotId = null, mover = actor\.mesh\)/);
  assert.match(source, /cacheNpcEnvironmentCollisionBoxes\(\);\s*initNPCsAndTraffic\(\)/);
  assert.match(source, /function moveFacilityVisitor[\s\S]{0,220}actor\.businessEmployee \|\| actor\.facilityOpenAccess/);
  assert.match(source, /function updateVillagerBehavior[\s\S]{0,900}moveNpcTowardPoint\(v, tgt, dt, v\.speed\)/);
  assert.match(source, /const side = 1;\s*const detourStep = step \* 0\.72/);
  assert.ok(source.includes('const candidates = mover !== actor?.mesh ? [direct] : ['));
  assert.match(source, /sideX \* detourStep/);
  assert.match(source, /if \(mover !== actor\?\.mesh\) \{\s*const vehicles = \[/);
  assert.doesNotMatch(source, /const actors = new Set\(\[\s*\.\.\.\(state\.npcs/);
  assert.match(source, /if \(isNonTenantNpc\(actor\)\) \{[\s\S]{0,450}KOS_EXCLUSION_BOXES/);
  assert.doesNotMatch(source, /if \(pos\.z > 12\.15 && pos\.z < 24\.5\)/);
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
  const route = walkwaySource;
  assert.match(route, /if \(!isInsideKosExclusion\(point, 0\.72\)\) intersections\.push\(point\)/);
  assert.match(route, /const routeAroundKos = \(a, b\) =>/);
  assert.match(route, /const corners = \[/);
  assert.match(route, /safePoints\.push\(\.\.\.routeAroundKos\(cursor, point\)\)/);
});

test('NPC traffic avoids the highway lanes and keeps opposite kampung directions separated', () => {
  assert.match(source, /const laneZ = dir === 1 \? 18\.15 : 14\.95/);
  assert.doesNotMatch(source, /const laneZ = dir === 1 \? 20\.0 : 13\.30/);
  assert.match(source, /new THREE\.Vector3\(westX - 0\.78, 0\.08, 18\.15\)/);
  assert.match(source, /new THREE\.Vector3\(eastX - 0\.78, 0\.08, 14\.95\)/);
  assert.match(source, /wouldOverlap\(other\.mesh\.position, 1\.3\)/);
  assert.match(walkwaySource, /const crossingRoads = \[\.\.\.KAMPUNG_H_ROADS, KOS_FRONTAGE_WALKWAY_Z\]/);
  assert.doesNotMatch(walkwaySource, /const crossingRoads = \[\.\.\.KAMPUNG_H_ROADS, 9\.4/);
});

test('tenant motorcycles and food couriers follow separate marked entrance paths', () => {
  assert.match(source, /function buildPathFromWestRoadToGate\(isMoto = false\)[\s\S]{0,500}new THREE\.Vector3\(GATE_CENTER_X, 0\.05, 18\.25\)[\s\S]{0,400}BLUE_PATH_PARKING_Z/);
  assert.match(source, /courier\.walkQueue = \[[\s\S]{0,400}new THREE\.Vector3\(GATE_CENTER_X, 0\.05, 18\.25\)[\s\S]{0,500}securityBoundary/);
  assert.match(source, /pickupMethod: state\.securityLevel === 0 \? 'meet-at-foundation' : 'meet-at-post'/);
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
  assert.match(source, /trashCenterPurchased: Boolean\(b\.trashCenterPurchased\)/);
  assert.match(source, /if \(block\?\.trashCenterPurchased\)[\s\S]{0,350}Maaf Pak, saya rapikan sekarang ya/);
  assert.match(source, /Maaf Pak, saya rapikan ya\. Kalau boleh usul, bisa disediakan Trash Center/);
});

test('developer support links are present in Settings and the in-game WhatsApp message', () => {
  assert.equal((source.match(/https:\/\/saweria\.co\/Cookiiieeesss/g) || []).length, 2);
  assert.match(source, /☕ Support Aku/);
  assert.match(source, /☕ Support Dev/);
  assert.match(source, /id: 'developer-support'[\s\S]{0,700}kind: 'developerSupport'/);
  assert.match(source, /id: 'developer-support'[^\n]*priority: true/);
  assert.match(source, /message\.priority \? '<div class="mb-1\.5 w-fit rounded-full bg-amber-100/);
  assert.match(source, /openPriorityDeveloperMessage\(\);/);
  assert.match(source, /function openPriorityDeveloperMessage\(\)[\s\S]{0,300}togglePhone\(true\)/);
  assert.match(source, /ch\.developerMessageRead = true/);
  assert.match(source, /Kalau kakak berkenan, bantu support aku lewat Saweria/);
  assert.match(source, /Aku Supportnya nanti ya/);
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
