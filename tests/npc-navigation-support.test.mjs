import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('NPC ground movement checks static geometry and rotated plot footprints', () => {
  assert.match(indexHtml, /function cacheNpcEnvironmentCollisionBoxes\(\)/);
  assert.match(indexHtml, /function isNpcGroundStepBlocked\(actor, from, to, allowedPlotId = null, mover = actor\?\.mesh\)/);
  assert.match(indexHtml, /plot\.id === allowedPlotId \|\| plot\.mergedInto/);
  assert.match(indexHtml, /function moveNpcTowardPoint\(actor, target, dt, speed = actor\.speed, allowedPlotId = null, mover = actor\.mesh\)/);
  assert.match(indexHtml, /cacheNpcEnvironmentCollisionBoxes\(\);\s*initNPCsAndTraffic\(\)/);
  assert.match(indexHtml, /function moveFacilityVisitor[\s\S]{0,220}actor\.businessEmployee \|\| actor\.facilityOpenAccess/);
  assert.match(indexHtml, /function updateVillagerBehavior[\s\S]{0,900}moveNpcTowardPoint\(v, tgt, dt, v\.speed\)/);
  assert.match(indexHtml, /const side = 1;\s*const detourStep = step \* 0\.72/);
  assert.ok(indexHtml.includes('const candidates = mover !== actor?.mesh ? [direct] : ['));
  assert.match(indexHtml, /sideX \* detourStep/);
  assert.match(indexHtml, /if \(mover !== actor\?\.mesh\) \{\s*const vehicles = \[/);
  assert.doesNotMatch(indexHtml, /const actors = new Set\(\[\s*\.\.\.\(state\.npcs/);
  assert.match(indexHtml, /if \(isNonTenantNpc\(actor\)\) \{[\s\S]{0,450}KOS_EXCLUSION_BOXES/);
  assert.doesNotMatch(indexHtml, /if \(pos\.z > 12\.15 && pos\.z < 24\.5\)/);
});

test('kampung residents can roam the full road grid while Kos remains private', () => {
  assert.match(indexHtml, /function pickKampungRoadTarget\(\)[\s\S]{0,650}KAMPUNG_MAP_BOUNDS\.minZ[\s\S]{0,280}KAMPUNG_H_ROADS/);
  assert.match(indexHtml, /pickKampungRoadTarget\(\),\s*pickKampungRoadTarget\(\),\s*pickKampungRoadTarget\(\)/);
  assert.match(indexHtml, /function isInsideKosExclusion\(pos, pad = 0\)/);
  assert.match(indexHtml, /if \(npc\.isTenant \|\| npc\.isStaff \|\| npc\.isThief\) return false/);
  assert.match(indexHtml, /if \(npc\.isFoodCourier\) return false/);
});

test('business facades have doors and windows shaped for each use', () => {
  const facilityMesh = indexHtml.slice(indexHtml.indexOf('function createBuiltFacilityMesh('), indexHtml.indexOf('// Pool material jendela'));
  assert.match(facilityMesh, /if \(type === 'warung'\)[\s\S]{0,2500}addFrontWindow\([\s\S]{0,300}addFrontDoor\(/);
  assert.match(facilityMesh, /if \(type === 'indomart' \|\| type === 'alfa'\)[\s\S]{0,5000}const slideZ[\s\S]{0,1300}sideWindowGeo/);
  assert.match(facilityMesh, /if \(type === 'mushola'\)[\s\S]{0,2600}addFrontDoor\(0, 1\.25/);
  assert.match(facilityMesh, /padelDoorWidth[\s\S]{0,900}doorLeaf/);
  assert.match(facilityMesh, /fieldGateWidth[\s\S]{0,1800}const leaf = new THREE\.Group\(\)/);
});

test('NPC traffic avoids the highway lanes and keeps opposite kampung directions separated', () => {
  assert.match(indexHtml, /const laneZ = dir === 1 \? 18\.15 : 14\.95/);
  assert.doesNotMatch(indexHtml, /const laneZ = dir === 1 \? 20\.0 : 13\.30/);
  assert.match(indexHtml, /new THREE\.Vector3\(westX - 0\.78, 0\.08, 18\.15\)/);
  assert.match(indexHtml, /new THREE\.Vector3\(eastX - 0\.78, 0\.08, 14\.95\)/);
  assert.match(indexHtml, /wouldOverlap\(other\.mesh\.position, 1\.3\)/);
  assert.match(indexHtml, /const crossingRoads = \[\.\.\.KAMPUNG_H_ROADS, 11\.15\]/);
  assert.doesNotMatch(indexHtml, /const crossingRoads = \[\.\.\.KAMPUNG_H_ROADS, 9\.4/);
});

test('tenant motorcycles and food couriers follow separate marked entrance paths', () => {
  assert.match(indexHtml, /function buildPathFromWestRoadToGate\(isMoto = false\)[\s\S]{0,500}new THREE\.Vector3\(GATE_CENTER_X, 0\.05, 18\.25\)[\s\S]{0,400}BLUE_PATH_PARKING_Z/);
  assert.match(indexHtml, /courier\.walkQueue = \[[\s\S]{0,400}new THREE\.Vector3\(GATE_CENTER_X, 0\.05, 18\.25\)[\s\S]{0,500}securityBoundary/);
  assert.match(indexHtml, /pickupMethod: state\.securityLevel === 0 \? 'meet-at-foundation' : 'meet-at-post'/);
});

test('each Trash Center sits to the right of its block and tenants follow the front walkway', () => {
  assert.match(indexHtml, /const blockRightX = block\.xCenter \+ ROOM_WIDTH \* MAX_ROOMS_PER_BLOCK \/ 2/);
  assert.match(indexHtml, /center\.position\.set\(blockRightX \+ 0\.98, 0, block\.zCenter \+ 0\.45\)/);
  assert.match(indexHtml, /center\.rotation\.y = Math\.PI \/ 2/);
  assert.match(indexHtml, /function buildTrashCenterPath\(room\)/);
  assert.match(indexHtml, /new THREE\.Vector3\(block\.trashCenterPoint\.x, 0\.08, frontWalkZ\)/);
  assert.match(indexHtml, /t\.trashCarryRoute = buildTrashCenterPath\(rm\)/);
  assert.match(indexHtml, /const TRASH_CENTER_INSTALL_COST = 3_600_000/);
  assert.match(indexHtml, /Upgrade Tambahan: Trash Center Blok/);
  assert.match(indexHtml, /data-trash-center="\$\{block\.id\}"/);
  assert.match(indexHtml, /trashCenterPurchased: Boolean\(b\.trashCenterPurchased\)/);
  assert.match(indexHtml, /if \(block\?\.trashCenterPurchased\)[\s\S]{0,350}Maaf Pak, saya rapikan sekarang ya/);
  assert.match(indexHtml, /Maaf Pak, saya rapikan ya\. Kalau boleh usul, bisa disediakan Trash Center/);
});

test('developer support links are present in Settings and the in-game WhatsApp message', () => {
  assert.equal((indexHtml.match(/https:\/\/saweria\.co\/Cookiiieeesss/g) || []).length, 2);
  assert.match(indexHtml, /☕ Support Aku/);
  assert.match(indexHtml, /☕ Support Dev/);
  assert.match(indexHtml, /id: 'developer-support'[\s\S]{0,700}kind: 'developerSupport'/);
  assert.match(indexHtml, /id: 'developer-support'[^\n]*priority: true/);
  assert.match(indexHtml, /message\.priority \? '<div class="mb-1\.5 w-fit rounded-full bg-amber-100/);
  assert.match(indexHtml, /openPriorityDeveloperMessage\(\);/);
  assert.match(indexHtml, /function openPriorityDeveloperMessage\(\)[\s\S]{0,300}togglePhone\(true\)/);
  assert.match(indexHtml, /ch\.developerMessageRead = true/);
  assert.match(indexHtml, /Kalau kakak berkenan, bantu support aku lewat Saweria/);
  assert.match(indexHtml, /Aku Supportnya nanti ya/);
});

test('the later-support response is sent in-game once after three seconds and survives save reload', () => {
  assert.match(indexHtml, /function sendDeveloperSupportLater\(chat\)/);
  assert.match(indexHtml, /chat\.supportReplyDueAt = Date\.now\(\) \+ 3000/);
  assert.match(indexHtml, /Oke kak, Semoga kakak suka sama game aku ya/);
  assert.match(indexHtml, /developerSupportReplyTimers\.has\(chat\.id\)/);
  assert.match(indexHtml, /supportReplyPending: Boolean\(c\.supportReplyPending\)/);
  assert.match(indexHtml, /resumeDeveloperSupportReply\(\);/);
});

test('incoming NPC WhatsApp replies are styled by the NPC and lender chat', () => {
  assert.match(indexHtml, /function naturalizeTenantWhatsAppText\(tenant, text\)/);
  assert.match(indexHtml, /jorok: \['Hehe, iya Pak\.'/);
  assert.match(indexHtml, /gamer: \['Siap Pak, noted ya\.'/);
  assert.match(indexHtml, /function naturalizeGuardWhatsAppText\(text\)/);
  assert.match(indexHtml, /function naturalizeNpcWhatsAppText\(chat, sender, text\)/);
  assert.match(indexHtml, /const displayText = from === 'them' \? naturalizeNpcWhatsAppText\(chat, sender, text\) : text/);
  assert.match(indexHtml, /function naturalizeSavedChatHistory\(chat\)/);
  assert.match(indexHtml, /naturalizeSavedChatHistory\(existing\)/);
});
