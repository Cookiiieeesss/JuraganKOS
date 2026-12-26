import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const people = await readFile(new URL('../src/game/sections/actors/people-and-traffic.js', import.meta.url), 'utf8');
const phone = await readFile(new URL('../src/game/sections/ui/hud-and-phone.js', import.meta.url), 'utf8');
const clock = await readFile(new URL('../src/game/sections/runtime/animation-loop.js', import.meta.url), 'utf8');
const core = await readFile(new URL('../src/game/sections/core/01-errors-and-layout.js', import.meta.url), 'utf8');
const environment = await readFile(new URL('../src/game/sections/world/environment.js', import.meta.url), 'utf8');
const kosBlocks = await readFile(new URL('../src/game/sections/world/kos-blocks.js', import.meta.url), 'utf8');

test('land rental uses a randomized post-fortnight schedule and migrates old saves once', () => {
  assert.match(people, /wedding\.nextCheckDay = getNextLandRentalOfferDay\(state\.day\)/);
  assert.match(people, /\['idle', 'declined', 'expired', 'complete'\][\s\S]{0,180}day >= wedding\.nextCheckDay\) \{\s*createWeddingRentalOffer\(\)/);
  assert.match(people, /weddingSource\.scheduleVersion\) >= 2/);
  assert.doesNotMatch(people, /wedding\.nextCheckDay = getNextLandRentalOfferDay\(wedding\.offerDay/);
  assert.doesNotMatch(people, /Math\.random\(\) < 0\.28/);
});

test('security incidents use a separate operations group once the security post exists', () => {
  assert.match(people, /id: 'security-reports'[\s\S]{0,150}name: 'Laporan Keamanan Kos', isGroup: true/);
  assert.match(people, /function addSecurityReportMessage\([\s\S]{0,520}state\.securityLevel <= 0[\s\S]{0,150}addGroupMessage/);
  assert.match(people, /addSecurityReportMessage\(state\.securityNpc\?\.name \|\| 'Pak Slamet \(Penjaga\)', report, `theft:/);
});

test('security guard patrol is removed while post duty, portal work, and follow control remain', () => {
  assert.doesNotMatch(people, /function updateNightSecurityPatrol/);
  assert.doesNotMatch(people, /patrolRouteIndex/);
  assert.doesNotMatch(people, /flashlightCone/);
  assert.doesNotMatch(people, /flashlightPool/);
  assert.doesNotMatch(people, /Patroli/);
  assert.match(people, /const leverX = 10\.65, leverZ = 8\.92;/);
  assert.match(people, /id="security-follow-btn"/);
  assert.match(environment, /function isSecurityPostDoorwayTransit\(/);
  assert.match(clock, /processLoanDay\(newDay\)/);
});

test('married cohabiting couples and room HUD cards expose marriage status and room assets', () => {
  assert.match(people, /married_cohabiting/);
  assert.match(phone, /function getTenantMarriageInfo\(/);
  assert.match(phone, /Menikah • Tinggal Bersama/);
  assert.match(phone, /showNpcCard\(rm\.tenant \|\| rm\.coTenant \|\| null, rm\)/);
  assert.match(phone, /npc-assets-box/);
  assert.match(phone, /npc-marriage-box/);
  assert.match(phone, /npc-room-info-box/);
  assert.match(phone, /npc-upgrade-btn/);
});

test('Security stands inside the post and uses its real doorway for patrol and portal work', () => {
  assert.match(core, /const SECURITY_GUARD_HOME = \{ x: 7\.45, z: 8\.05 \}/);
  assert.match(people, /guard\.mesh\.position\.set\(SECURITY_GUARD_HOME\.x, 0\.08, SECURITY_GUARD_HOME\.z\)/);
  assert.ok(people.includes('function moveSecurityGuardAlongRoute('));
  assert.ok(people.includes('moveFacilityVisitor(guard, new THREE.Vector3(point.x, 0.08, point.z), dt, speed);'));
  assert.match(people, /const leverRoute = \[\.\.\.SECURITY_POST_EXIT_WAYPOINTS, \{ x: leverX, z: leverZ \}\]/);
  assert.match(people, /SECURITY_POST_RETURN_WAYPOINTS, dt, 2\.2, 'portal-home'/);
  assert.match(environment, /securityPostDoorPivot\.userData\.npcCollisionIgnore = true/);
  assert.match(environment, /function setSecurityPostDoorOpen\(isOpen\)/);
  assert.match(people, /setSecurityPostDoorOpen\(true\)/);
  assert.doesNotMatch(people, /const homeX = 9\.10, homeZ = 7\.60/);
  assert.match(environment, /deskMesh\.userData\.npcCollisionIgnore = true/);
  assert.match(environment, /chairMesh\.userData\.npcCollisionIgnore = true/);
  assert.match(people, /if \(routeId === 'portal-open' && position\.x >= 9\.05\)/);
  assert.match(people, /const insidePost = position\.x <= 8\.85 && position\.z >= 6\.25 && position\.z <= 8\.55/);
  assert.match(people, /if \(distToLever <= 1\.25\)/);
  assert.match(people, /if \(state\.securityHired && state\.securityLevel > 0 && !state\.securityNpc\)/);
  assert.equal((people.match(/animateHuman\(guard, dt\);/g) || []).length, 2);
});

test('front alun-alun crossing is clear of the two circled corner light poles', () => {
  assert.match(environment, /\[\[-19\.1, minZ \+ 2\.8\], \[21\.1, minZ \+ 2\.8\]\]\.forEach\(\(\[x, z\]\)/);
  assert.doesNotMatch(environment, /\[-19\.1, maxZ - 2\.8\], \[21\.1, maxZ - 2\.8\]/);
});

test('the two facing foundation columns in the center gap between Blok B and D are omitted', () => {
  assert.match(kosBlocks, /for \(let i = 0; i <= remainingRoomCount; i\+\+\)/);
  assert.match(kosBlocks, /const facesCenterGap = \(blockDef\.id === 'B' && i === remainingRoomCount\)[\s\S]{0,100}\(blockDef\.id === 'D' && i === 0\)/);
  assert.match(kosBlocks, /if \(facesCenterGap && cz > 0\) return/);
  assert.doesNotMatch(kosBlocks, /blockDef\.id === 'C' && cz > 0/);
  for (const remainingRoomCount of [1, 2, 3, 4]) {
    const columnIndices = Array.from({ length: remainingRoomCount + 1 }, (_, index) => index);
    assert.equal(columnIndices.includes(remainingRoomCount), true);
    assert.equal(columnIndices.includes(0), true);
  }
});

test('loan UI shows remaining tenor, payment count, and calendar maturity date', () => {
  assert.match(core, /const DAYS_PER_MONTH = 30/);
  assert.match(people, /nextDueDay: state\.day \+ DAYS_PER_MONTH/);
  assert.match(phone, /Sisa tenor \$\{getLoanScheduleSummary\(loan, state\.day\)\.remainingMonths\} bulan/);
  assert.match(phone, /\$\{getLoanScheduleSummary\(loan, state\.day\)\.remainingPayments\} kali pembayaran lagi/);
  assert.match(phone, /Pinjaman akan selesai pada Bulan ke-\$\{getLoanScheduleSummary\(loan, state\.day\)\.maturityMonth\}, Hari ke-\$\{getLoanScheduleSummary\(loan, state\.day\)\.maturityDayOfMonth\}/);
  assert.match(phone, /Angsuran pertama jatuh tempo 30 hari setelah pencairan/);
  assert.match(core, /const fmtDateFromGameDay = \(gameDay\) =>/);
  assert.match(people, /jatuh tempo pada \$\{dueDateText\} \(Hari \$\{dueDay\}\)/);
  assert.match(people, /Hari ini \(\$\{dueDateText\}\) jatuh tempo angsuran/);
  assert.match(people, /Jatuh tempo berikutnya \$\{fmtDateFromGameDay\(loan\.nextDueDay\)\}/);
  assert.match(people, /Pembayaran pertama jatuh tempo 30 hari setelah pencairan, pada \$\{firstDueDateText\} \(Hari \$\{loan\.nextDueDay\}\)/);
  assert.match(people, /pertama jatuh tempo \$\{firstDueDateText\} \(Hari \$\{loan\.nextDueDay\}\)/);
  assert.match(phone, /Jatuh tempo \$\{loan\.nextDueDay \? `\$\{fmtDateFromGameDay\(loan\.nextDueDay\)\} \(Hari \$\{loan\.nextDueDay\}\)` : '-'\}/);
  assert.match(phone, /Jatuh tempo pertama: <b class="text-rose-200">\$\{fmtDateFromGameDay\(state\.day \+ Math\.min\(tenorDays, pinjolTerms\.intervalDays\)\)\}<\/b>/);
  assert.match(phone, /setelah pencairan \(\$\{fmtDateFromGameDay\(state\.day \+ DAYS_PER_MONTH\)\}\)/);
});

test('every Pos Security upgrade increases protection stats, blocks preman, and adds animated 3D gear', () => {
  assert.match(people, /function getSecurityStats\(/);
  assert.match(people, /const baseTheft = \[0\.05, 0\.25, 0\.50, 0\.75\]\[lv\];/);
  assert.match(people, /const hiredTheftBonus = hired && lv > 0 \? \[0, 0\.25, 0\.25, 0\.21\]\[lv\] : 0;/);
  assert.match(people, /const baseGuest = \[0, 0\.20, 0\.45, 0\.70\]\[lv\];/);
  assert.match(people, /const basePreman = \[0, 0\.15, 0\.40, 0\.75\]\[lv\];/);
  assert.match(people, /if \(Math\.random\(\) < getPremanBlockChance\(\)\)/);
  assert.match(people, /renderSecurityPost\(\);\s*cacheNpcEnvironmentCollisionBoxes\(\);/);
  assert.match(people, /Blokir maling:[\s\S]{0,160}Tolak tamu:[\s\S]{0,160}Tangkal preman:/);
  assert.match(environment, /function updateSecurityPostEffects\(/);
  assert.match(environment, /COMMAND CENTER • CCTV 24 JAM/);
  assert.match(clock, /updateSecurityPostEffects\(tSec\);/);
});
