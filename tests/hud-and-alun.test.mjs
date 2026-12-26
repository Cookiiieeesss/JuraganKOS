import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadGameSource } from './load-game-source.mjs';

const { combined: indexHtml } = await loadGameSource();
const startupSource = await readFile(new URL('../src/game/sections/runtime/startup.js', import.meta.url), 'utf8');
const gameStyles = await readFile(new URL('../src/styles/game.css', import.meta.url), 'utf8');
const missionLevelLogo = await readFile(new URL('../assets/mission-level-logo.svg', import.meta.url), 'utf8');
const staticCopyScript = await readFile(new URL('../scripts/copy-static.mjs', import.meta.url), 'utf8');

test('startup waits for Google readiness before showing sign-in, while restored sessions skip it', () => {
  assert.match(indexHtml, /id="auth-screen" class="hidden fixed/);
  assert.match(startupSource, /authenticated = await detectClientIpAndLoadMeta\(\);[\s\S]{0,700}if \(authenticated\)[\s\S]{0,260}await configureGoogleSignIn\(\(\) => setStatus\([\s\S]{0,260}Google belum tersedia\. Login Guest siap\./);
  assert.match(startupSource, /if \(!authenticated \|\| !state\.account\)[\s\S]{0,150}classList\.remove\('hidden'\)/);
  assert.match(startupSource, /\} else \{\s*openMainMenu\(\);\s*\}/);
  assert.doesNotMatch(startupSource, /Menunggu pendaftaran akun/);
});

test('new game and continue enter directly at the saved initial gameplay view', () => {
  const closeMenuBody = indexHtml.match(/function closeMainMenu\(\)\s*\{([\s\S]*?)\n    \}/)?.[1] || '';
  assert.doesNotMatch(indexHtml, /id="cloud-entry-transition"/);
  assert.match(indexHtml, /function maybeApplyInitialGameView\(\)[\s\S]{0,700}focusBlock\('A', false\)/);
  assert.match(closeMenuBody, /maybeApplyInitialGameView\(\)/);
  assert.doesNotMatch(indexHtml, /cameraEntryTransition|pendingCloudEntryTransition/);
  assert.match(startupSource, /if \(authenticated && !state\.menuOpen\) \{\s*if \(animationFrameId === null\)/);
});

test('game HUD stays as one screen-space panel and the menu opens settings directly', () => {
  assert.match(indexHtml, /<header id="hud-top"[^>]*hud-pill/);
  assert.match(indexHtml, /position:\s*fixed;[\s\S]{0,220}transform: translate\(-50%, -100%\)/);
  assert.match(indexHtml, /btn-open-menu[^\n]*Buka Pengaturan/);
  assert.match(indexHtml, /getElementById\('btn-open-menu'\)\?\.addEventListener\('click', openSettingModal\)/);
  assert.doesNotMatch(indexHtml, /#btn-open-menu\s*\{\s*position:\s*fixed/);
});

test('top HUD groups finances, metrics, and controls into a responsive dashboard', () => {
  for (const statClass of ['hud-stat-cash', 'hud-stat-gold', 'hud-stat-occupancy', 'hud-stat-rating', 'hud-stat-level', 'hud-stat-pnl', 'hud-stat-map']) {
    assert.match(indexHtml, new RegExp(`hud-stat ${statClass}`));
  }
  assert.match(indexHtml, /id="hud-wallet-debt"[^>]*hud-wallet-debt/);
  assert.match(indexHtml, /id="hud-metrics"[^>]*hud-metrics/);
  assert.match(indexHtml, /id="hud-top-controls"[^>]*hud-top-controls/);
  assert.match(indexHtml, /#hud-top\s*\{[\s\S]{0,240}display: grid/);
  assert.match(gameStyles, /@media \(min-width: 641px\)[\s\S]{0,900}#hud-metrics \{[\s\S]{0,200}overflow-x: auto;[\s\S]{0,120}overflow-y: hidden;/);
  assert.match(gameStyles, /@media \(min-width: 641px\)[\s\S]{0,2600}#hud-top \.hud-clock-card \{[\s\S]{0,220}flex-shrink: 0;[\s\S]{0,120}white-space: nowrap;/);
  assert.match(gameStyles, /@media \(max-width: 640px\)[\s\S]{0,1600}#hud-metrics \{[\s\S]{0,280}grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)[\s\S]{0,120}overflow: visible/);
  assert.match(indexHtml, /#hud-top #hud-day \{ font-size: 8\.5px; letter-spacing: -0\.015em; \}/);
  assert.match(indexHtml, /#hud-top #hud-speed-lbl \{ padding: 1px 4px; font-size: 9px; \}/);
  assert.match(indexHtml, /#hud-top \.hud-wallet-main \.tabular-nums \{ font-size: 10px; \}/);
  assert.match(indexHtml, /\.hud-clock-card/);
  assert.match(indexHtml, /\.hud-menu-button/);
  assert.match(gameStyles, /grid-template-areas:\s*"day speed"\s*"clock speed"/);
  assert.match(gameStyles, /#hud-bottom > div:last-child > button > span:nth-child\(2\)/);
  assert.doesNotMatch(gameStyles, /#hud-bottom > div:last-child > button > span:last-child/);
  assert.match(gameStyles, /#hp-badge \{ top: -6px; right: 2px;/);
  assert.match(gameStyles, /\.hud-debt-summary \{[\s\S]{0,200}left: 0;[\s\S]{0,40}right: 0;[\s\S]{0,40}width: 100%;/);
  assert.match(indexHtml, /error:\s*'bg-rose-950\/95 border-rose-400\/60 text-rose-100'/);
  assert.match(indexHtml, /const maxVisibleToasts = window\.innerWidth <= 640 \? 2 : 4;/);
  assert.doesNotMatch(indexHtml, /id="hud-weather"/);
  assert.match(indexHtml, /<option value="ultra">Ultra High Detail \(2K\)<\/option>/);
  assert.match(indexHtml, /graphicsQuality:\s*'ultra'/);
  assert.match(indexHtml, /const isHalfBuilt = blockDef\.id === 'B' \|\| blockDef\.id === 'E';/);
});

test('room labels stay over their own rooms and payment summaries sit below KosBank', () => {
  assert.match(indexHtml, /id="hud-wallet-debt"[^>]*hud-wallet-debt/);
  assert.match(indexHtml, /id="hud-debt-summary" class="hud-debt-summary"[^>]*[\s\S]{0,300}id="hud-monthly-debt-card"[\s\S]{0,300}id="hud-total-debt-card"[\s\S]{0,300}id="hud-tax-card"/);
  assert.match(indexHtml, /\.hud-debt-summary\s*\{[\s\S]{0,100}top: calc\(100% \+ 6px\)[\s\S]{0,140}grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(indexHtml, /document\.getElementById\('hud-debt-summary'\)\?\.getBoundingClientRect\(\)\.bottom/);
  assert.match(indexHtml, /Math\.min\(maxTopSafe, topH\)/);
  assert.match(indexHtml, /document\.getElementById\('hud-collect-all-rent'\)\?\.getBoundingClientRect\(\)\.bottom/);
  assert.match(indexHtml, /const debtSummaryHud = document\.getElementById\('hud-debt-summary'\);[\s\S]{0,300}ro\.observe\(debtSummaryHud\)/);
  assert.match(indexHtml, /id="hud-monthly-payment"/);
  assert.match(indexHtml, /id="hud-total-debt"/);
  assert.match(indexHtml, /id="hud-tax-due"/);
  assert.match(indexHtml, /getElementById\('hud-monthly-payment'\)/);
  assert.match(indexHtml, /getElementById\('hud-total-debt'\)/);
  assert.match(indexHtml, /getElementById\('hud-tax-due'\)/);
  assert.match(indexHtml, /getMonthlyDebtDue\(\) \+ monthlyTaxDue/);
  assert.match(indexHtml, /item\.el\.style\.left = `\$\{item\.sx\}px`;\s*item\.el\.style\.top = `\$\{item\.sy\}px`/);
});

test('monthly tax is simulated from business turnover, charged at rollover, and saved', () => {
  assert.match(indexHtml, /monthlyTaxableRevenue \+= amount/);
  assert.match(indexHtml, /calculateKosMonthlyTax\(state\.monthlyTaxableRevenue\)/);
  assert.match(indexHtml, /state\.taxDue = Math\.max\(0, Number\(state\.taxDue\) \|\| 0\) \+ assessedTax/);
  assert.match(indexHtml, /Sisa akan dibawa ke bulan berikutnya/);
  assert.match(indexHtml, /monthlyTaxableRevenue: state\.monthlyTaxableRevenue/);
  assert.match(indexHtml, /taxDue: state\.taxDue/);
  assert.match(indexHtml, /Number\.isFinite\(monthlyTaxableRevenue\) \? Math\.max\(0, monthlyTaxableRevenue\) : 0/);
  assert.match(indexHtml, /Number\.isFinite\(taxDue\) \? Math\.max\(0, taxDue\) : 0/);
  assert.match(indexHtml, /Pajak simulasi game sebesar 0,5% omzet usaha bulanan/);
});

test('KosBank cash uses one compact card instead of nested HUD boxes', () => {
  assert.match(gameStyles, /\.hud-wallet-debt\s*\{[\s\S]{0,180}padding:\s*0;[\s\S]{0,90}border:\s*0;[\s\S]{0,90}background:\s*transparent/);
  assert.match(gameStyles, /#hud-top \.hud-wallet-main\s*\{[\s\S]{0,180}width:\s*var\(--hud-wallet-card-width\)[\s\S]{0,180}min-height:\s*44px/);
  assert.match(gameStyles, /--hud-wallet-card-width:\s*176px/);
});

test('tenants can always be warned and motor theft opens compensation or move-out choices', () => {
  assert.match(indexHtml, /💬 Tegur Penyewa/);
  assert.match(indexHtml, /Teguran dikirim kepada/);
  assert.match(indexHtml, /const MOTOR_THEFT_COMPENSATION = 14_000_000/);
  assert.match(indexHtml, /Pilih tanggapan untuk kerugian motor/);
  assert.match(indexHtml, /Ganti Rugi/);
  assert.match(indexHtml, /Biarkan Pindah/);
  assert.match(indexHtml, /reputationAfter: 2\.0/);
  assert.doesNotMatch(indexHtml, /state\.reputation = Math\.max\(2\.0, \+\(state\.reputation - 0\.25\)\.toFixed\(2\)\)/);
  assert.match(indexHtml, /motorTheftPending: Boolean\(rm\.motorTheftPending\)/);
  assert.match(indexHtml, /rm\.motorTheftPending = Boolean\(sr\.motorTheftPending\)/);
  assert.match(indexHtml, /chatId: rm\.tenant\.id/);
  assert.match(indexHtml, /npc\.id = st\.chatId/);
  assert.match(indexHtml, /if \(compensate && state\.money < compensation\)/);
});

test('developer support chat safely renders without a message composer', () => {
  assert.match(indexHtml, /document\.getElementById\('wa-send'\)\?\.addEventListener\('click', send\)/);
  assert.match(indexHtml, /document\.getElementById\('wa-input'\)\?\.addEventListener\('keydown'/);
});

test('weekly rent collection appears on its room label instead of a separate HUD', () => {
  assert.doesNotMatch(indexHtml, /id="btn-collect-rent"/);
  assert.doesNotMatch(indexHtml, /id="rent-bill-layer"/);
  assert.match(indexHtml, /const pendingByRoom = new Map\(\);[\s\S]{0,180}state\.pendingRentBills\.forEach/);
  assert.match(indexHtml, /roomName\.textContent = hasPendingRent[\s\S]{0,100}COLLECT/);
  assert.match(indexHtml, /rentAmount\.textContent = hasPendingRent \? `Rp \$\{fmtRp\(pendingRent\.amount\)\}`/);
  assert.match(indexHtml, /if \(hasPendingRent\) collectPendingRent\(rm\.label\)/);
  assert.match(indexHtml, /function collectPendingRent\(roomLabel = null\)/);
  assert.match(indexHtml, /state\.pendingRentBills\.filter\(\(bill\) => bill\.roomLabel === roomLabel\)/);
  assert.match(indexHtml, /state\.pendingRentBills\.filter\(\(bill\) => bill\.roomLabel !== roomLabel\)/);
});

test('game dropdowns are themed and loan amount and tenor use fixed choices', () => {
  assert.match(indexHtml, /select\.game-select\s*\{/);
  assert.match(indexHtml, /select\.game-select option/);
  assert.match(indexHtml, /const bankAmountChoices = Array\.from\(\{ length: 20 \}/);
  assert.match(indexHtml, /const pinjolAmountChoices = \[10, 15, 20, 25, 30, 35, 40, 45, 50\]/);
  assert.match(indexHtml, /const bankTenorChoices = \[12, 18, 24, 30, 36, 42, 48, 54, 60\]/);
  assert.match(indexHtml, /const pinjolTenorChoices = \[14, 30, 60, 90, 120, 150, 180, 270, 365\]/);
  assert.match(indexHtml, /<select id="bank-loan-amount" class="game-select game-select-bank w-full">\$\{amountOptions\}/);
  assert.match(indexHtml, /<select id="bank-loan-months" class="game-select game-select-bank w-full">\$\{bankTenorOptions\}/);
  assert.match(indexHtml, /<select id="pinjol-loan-amount" class="game-select game-select-pinjol w-full">\$\{amountOptions\}/);
  assert.match(indexHtml, /<select id="pinjol-tenor-days" class="game-select game-select-pinjol w-full">\$\{pinjolTenorOptions\}/);
  assert.match(indexHtml, /<select id="gold-trade-amount" class="game-select game-select-gold w-full">\$\{goldAmountOptions\}/);
  assert.match(indexHtml, /goldTradeAmount\?\.addEventListener\('change', updateGoldTradePreview\)/);
});

test('Pak Slamet works only from 06.00 to 18.00', () => {
  assert.match(indexHtml, /function updatePakSlamet\(npc, dt\)/);
  assert.match(indexHtml, /const isWorkingHours = hour >= 6 && hour < 18/);
  assert.match(indexHtml, /const goingHome = !isWorkingHours/);
  assert.match(indexHtml, /slamet\.isPakSlamet = true/);
  assert.match(indexHtml, /npc\.currentActivityLabel = goingHome \? 'Pulang ke rumah \(18\.00–06\.00\)'/);
  assert.match(indexHtml, /state\.slametNpc = slamet/);
});

test('HUD date formats as Sen, 01 Jan 26 and security patrol is removed', () => {
  assert.match(indexHtml, /const SHORT_WEEKDAY_NAMES = \['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'\]/);
  assert.match(indexHtml, /const SHORT_MONTH_NAMES = \['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'\]/);
  assert.match(indexHtml, /function fmtShortDate|const fmtShortDate =/);
  assert.match(indexHtml, /id="hud-day"[^>]*>Sen, 01 Jan 26</);
  assert.match(indexHtml, /dEl\.textContent = fmtShortDate\(state\.month, state\.dayOfMonth\)/);
  assert.doesNotMatch(indexHtml, /function updateNightSecurityPatrol/);
  assert.doesNotMatch(indexHtml, /patrolRouteIndex/);
  assert.doesNotMatch(indexHtml, /Patroli malam/);
});

test('staffed shared businesses restore worker, prayer, and sports routines', () => {
  assert.match(indexHtml, /function ensureKavlingBusinessVisitors\(plot\)/);
  assert.match(indexHtml, /function clearKavlingBusinessVisitors\(plot\)/);
  assert.match(indexHtml, /function updateKavlingBusinessVisitors\(dt\)/);
  assert.match(indexHtml, /actor\.activity = 'pray'/);
  assert.match(indexHtml, /worker\.activity = worker\.walkQueue\.length \? 'walk' : 'shop'/);
  assert.match(indexHtml, /worker\.businessInteriorPoint = getFacilityWorldPoint/);
  assert.match(indexHtml, /actor\.activity = 'game'/);
  assert.match(indexHtml, /actor\.activity = 'jog'/);
  assert.match(indexHtml, /if \(!plot\.staffHired\) \{/);
  assert.match(indexHtml, /if \(\['warung', 'indomart', 'alfa'\]\.includes\(type\)\) return/);
  assert.match(indexHtml, /updateKavlingBusinessVisitors\(realDt\)/);
  assert.match(indexHtml, /ensureKavlingBusinessVisitors\(p\)/);
});

test('30 roaming villagers can shop without appearing as separate spawned customers', () => {
  assert.match(indexHtml, /const villagerStreetBands = \[-98, -73, -48, -23, 2\]/);
  assert.match(indexHtml, /KAMPUNG_V_ROADS\.forEach\(\(roadX, roadIndex\) => \{/);
  assert.match(indexHtml, /const openShops = shoppingHour \? state\.kavlingPlots\.filter/);
  assert.match(indexHtml, /v\.businessVisit = \{ plotId: plot\.id, phase: 'approach', wait: 0 \}/);
  assert.match(indexHtml, /recordKavlingBusinessTransaction\(plot, getKavlingBusinessTransactionAmount\(plot\.builtType\), action\)/);
});

test('every built business stays closed until hiring and preserves its worker state', () => {
  assert.match(indexHtml, /function hireKavlingBusinessWorker\(plotId\)/);
  assert.match(indexHtml, /plot\.staffHired = true/);
  assert.match(indexHtml, /workerMonthlySalary/);
  assert.match(indexHtml, /staffHired: Boolean\(p\.staffHired\)/);
  assert.match(indexHtml, /p\.staffHired = p\.status === 'built' && Boolean\(sp\.staffHired\)/);
  assert.match(indexHtml, /Usaha masih tutup\. Rekrut satu pekerja/);
});

test('daily rent HUD bills start on move-in day and continue once per game day', () => {
  assert.match(indexHtml, /const RENT_BILL_INTERVAL_DAYS = 1/);
  assert.match(indexHtml, /const getDailyRentAmount = \(monthlyRent\) => Math\.round\(Math\.max\(0, Number\(monthlyRent\) \|\| 0\) \/ DAYS_PER_MONTH\)/);
  assert.match(indexHtml, /const firstDayRent = getRentInstallmentAmount\(rm\.rentPrice, 0\)/);
  assert.match(indexHtml, /npc\.rentDayIndex = 1/);
  assert.match(indexHtml, /function generateDailyRentBills\(newDay\)/);
  assert.match(indexHtml, /npc\.nextRentBillDay = state\.day \+ 1/);
  assert.match(indexHtml, /newDay >= \(Number\(room\.tenant\.nextRentBillDay\) \|\| Infinity\)/);
  assert.match(indexHtml, /nextRentBillDay: Number\.isFinite\(Number\(rm\.tenant\.nextRentBillDay\)\)/);
  assert.match(indexHtml, /npc\.nextRentBillDay = Number\.isFinite\(Number\(st\.nextRentBillDay\)\)/);
  assert.match(indexHtml, /tenant\.rentDayIndex = \(rentDayIndex \+ 1\) % DAYS_PER_MONTH/);
});

test('Trash Center is an additional paid block upgrade and tenants carry collected trash there', () => {
  assert.match(indexHtml, /function buildBlockTrashCenterMesh\(blockId\)/);
  assert.match(indexHtml, /function installBlockTrashCenter\(block, \{ silent = false \} = \{\}\)/);
  assert.match(indexHtml, /data-trash-center="\$\{block\.id\}"/);
  assert.match(indexHtml, /const TRASH_CENTER_INSTALL_COST = 3_600_000/);
  assert.match(indexHtml, /b\.trashCenterPurchased = Boolean\([\s\S]{0,300}sb\.trashCenterPurchased === true[\s\S]{0,220}b\.trashCenterCount > 0/);
  assert.match(indexHtml, /rm\.cleaningActive = true/);
  assert.match(indexHtml, /t\.mesh\.add\(pile\)/);
  assert.match(indexHtml, /depositTrashAtBlockCenter\(block\)/);
  assert.match(indexHtml, /trashCenterCount: Math\.max\(0, Math\.floor\(Number\(b\.trashCenterCount\)/);
  assert.match(indexHtml, /Maaf pak, saya belum bisa buang sampah karena gak ada trash center/);
});

test('kampung motorcycles use continuous road loops with a highway connection', () => {
  assert.match(indexHtml, /const forwardLoop = \(westX, eastX\) => \[/);
  assert.match(indexHtml, /new THREE\.Vector3\(westX - 0\.78, 0\.08, 18\.15\)/);
  assert.match(indexHtml, /new THREE\.Vector3\(eastX - 0\.78, 0\.08, 14\.95\)/);
  assert.match(indexHtml, /\(KAMPUNG_V_ROADS\.length - 1\) \* 2/);
  assert.match(indexHtml, /pathPoints, pathIndex, speed/);
  assert.match(indexHtml, /kr\.pathIndex = \(kr\.pathIndex \+ 1\) % kr\.pathPoints\.length/);
  assert.doesNotMatch(indexHtml, /kr\.axis === 'z'/);
});

test('Ojol leaves each order at the shared Pos Security boundary and tenants collect it', () => {
  assert.match(indexHtml, /function getFoodDeliveryBoundaryPoint\(y = 0\.05\)/);
  assert.match(indexHtml, /getFoodDeliveryBoundaryPoint\(0\.06\)/);
  assert.match(indexHtml, /pickupMethod: state\.securityLevel === 0 \? 'meet-at-foundation' : 'meet-at-post'/);
  assert.match(indexHtml, /delivery\.pickupMethod === 'meet-at-foundation'/);
  assert.match(indexHtml, /createFoodParcelMesh\(getFoodDeliveryBoundaryPoint\(0\.25\)\)/);
});

test('built business customer activity records KosBank revenue and fades a floating receipt', () => {
  assert.match(indexHtml, /function recordKavlingBusinessTransaction\(plot, amount, action\)/);
  assert.match(indexHtml, /recordTransaction\(amount, `\$\{action\} — \$\{name\} Kavling #\$\{plot\.num\}`, 'income', 'rev'\)/);
  assert.match(indexHtml, /function showBusinessTransactionBubble\(plot, amount\)/);
  assert.match(indexHtml, /function updateBusinessTransactionBubbles\(dt\)/);
  assert.match(indexHtml, /updateBusinessTransactionBubbles\(realDt\)/);
  assert.doesNotMatch(indexHtml, /Pendapatan Usaha Kavling Bulan/);
});

test('tenant room labels and detail card show a saved satisfaction indicator', () => {
  assert.match(indexHtml, /id="npc-satisfaction-box"/);
  assert.match(indexHtml, /id="npc-card-satisfaction-value"/);
  assert.match(indexHtml, /function getTenantSatisfaction\(room, tenant = room\?\.tenant\)/);
  assert.match(indexHtml, /\$\{getTenantSatisfaction\(rm\)\}%/);
  assert.match(indexHtml, /satisfaction: Number\.isFinite\(Number\(rm\.tenant\.satisfaction\)\)/);
  assert.match(indexHtml, /npc\.satisfaction = Number\.isFinite\(Number\(st\.satisfaction\)\)/);
  assert.match(indexHtml, /t\.lastSatisfactionDay !== state\.day/);
  assert.match(indexHtml, /const dailyStress =/);
  assert.match(indexHtml, /npc\.satisfaction = Math\.round\(Math\.max\(74, Math\.min\(98,/);
});

test('the blue outline defines a compact map with four side plots and three back districts', () => {
  assert.match(indexHtml, /const KAMPUNG_V_ROADS = \[-73\.2, -48\.2, -23\.2, 25\.2, 50\.2, 75\.2\]/);
  assert.match(indexHtml, /const KAMPUNG_H_ROADS = \[-35\.4, -60\.4, -85\.4, -109\.4\]/);
  assert.match(indexHtml, /const KAMPUNG_MAP_BOUNDS = \{ minX: -75\.8, maxX: 77\.8, minZ: -111\.4, maxZ: 12\.7 \}/);
  assert.match(indexHtml, /const KAMPUNG_ALUN_ALUN = \{ minX: -21\.5, maxX: 23\.5, minZ: -107\.4, maxZ: -87\.4/);
  assert.match(indexHtml, /const stablePlotNum = \+\+sourcePlotIndex/);
  assert.match(indexHtml, /if \(!isInsideKampungMap\(x, z\) \|\| isInsideKampungAlunAlun\(x, z\)\) return/);
  assert.match(indexHtml, /num: stablePlotNum/);
  assert.match(indexHtml, /function buildKampungAlunAlun\(\)/);
  assert.match(indexHtml, /buildKampungAlunAlun\(\)/);
  assert.match(indexHtml, /new THREE\.PlaneGeometry\(154, 124\.1\), MAT\.kampungBase/);
  assert.match(indexHtml, /buildKampungRoadBoundaries\(\)/);
  assert.match(indexHtml, /new THREE\.BoxGeometry\(curbWidth, curbHeight, length\)/);
  assert.match(indexHtml, /MAT\.kanstin/);
  assert.doesNotMatch(indexHtml, /const hGateXs = \[KAMPUNG_MAP_BOUNDS\.minX, KAMPUNG_MAP_BOUNDS\.maxX\]/);
  assert.match(indexHtml, /Keep the Kos and night market close at the player's pinned zoom/);
  assert.match(indexHtml, /return new THREE\.Vector3\(17\.64 \* scale, 26\.46 \* scale, 30\.87 \* scale\)/);
  assert.match(indexHtml, /const DEFAULT_CAM_TGT = new THREE\.Vector3\(1\.0, 0\.5, -14\.0\)/);
  assert.match(indexHtml, /const getPinnedCameraDistance = \(\) => getResponsiveCamOffset\(\)\.length\(\)/);
  assert.match(indexHtml, /controls\.enableZoom = false/);
  assert.match(indexHtml, /controls\.minDistance = getPinnedCameraDistance\(\)/);
  assert.match(indexHtml, /controls\.maxDistance = getPinnedCameraDistance\(\)/);
  assert.match(indexHtml, /const offset = getResponsiveCamOffset\(\)/);
  assert.match(indexHtml, /controls\.minDistance = getPinnedCameraDistance\(\);\s*controls\.maxDistance = getPinnedCameraDistance\(\)/);
});

test('level and daily mission progress are visible and saved with the game', () => {
  assert.match(indexHtml, /id="btn-open-missions-hud"[^>]+aria-controls="hud-missions-panel"/);
  assert.match(indexHtml, /<\/header>\s*<aside id="hud-missions-panel"/);
  assert.match(indexHtml, /function renderMissionHud\(\)/);
  assert.doesNotMatch(indexHtml, /data-app="missions"|state\.phoneApp === 'missions'/);
  assert.match(indexHtml, /data-claim-mission/);
  assert.match(indexHtml, /progression:\s*\{\s*xp: state\.progression\.xp,\s*rewardedLevel: state\.progression\.rewardedLevel/);
  assert.match(indexHtml, /state\.progression = sanitizeProgression\(save\.progression\)/);
  assert.match(indexHtml, /createDailyMissionBoard\(\{/);
  assert.match(indexHtml, /getUnlockedBusinessSlots\(level\)/);
  assert.match(indexHtml, /calculateLevelUpRewardTotal\(previousLevel, currentLevel\)/);
  assert.match(indexHtml, /state\.progression\.rewardedLevel = currentLevel/);
  assert.match(indexHtml, /function getBankLoanAccessStatus\(\)/);
  assert.match(indexHtml, /if \(!access\.unlocked\)[\s\S]{0,180}Pinjaman Bank terbuka setelah 2 blok dan 8 kamar aktif/);
  assert.match(indexHtml, /if \(state\.phoneApp === 'loan-bank' && !bankLoanAccess\.unlocked && !hasBankLoanHistory\)/);
  assert.match(indexHtml, /const bankLoanTile = bankLoanAccess\.unlocked \|\| hasBankLoanHistory/);
  assert.match(indexHtml, /src="\.\/assets\/mission-level-logo\.svg"/);
  assert.match(missionLevelLogo, /#214e69/);
  assert.match(missionLevelLogo, /#39afbd/);
  assert.match(missionLevelLogo, /<circle[^>]+r="184"/);
  assert.match(missionLevelLogo, /id="dart"/);
  assert.match(staticCopyScript, /copyFile\('assets\/mission-level-logo\.svg', 'www\/assets\/mission-level-logo\.svg'\)/);
});

test('bank-seized room markers show DISITA BANK text, clean up on rebuild/load, and can be redeemed', () => {
  assert.match(indexHtml, /function buildBankSeizureMarker\(room\)/);
  assert.match(indexHtml, /ctx\.fillText\('DISITA BANK'/);
  assert.match(indexHtml, /function clearRoomBankSeizure\(room\)/);
  assert.match(indexHtml, /function redeemBankSeizedRoom\(roomLabel\)/);
  assert.match(indexHtml, /data-npc-redeem=/);
  assert.match(indexHtml, /data-redeem-room=/);
  assert.match(indexHtml, /Disita Bank/);
});

test('phone Kamar tab filters by block, front Kos has ad billboard, and Settings includes Dev Threads & Instagram links', () => {
  assert.match(indexHtml, /roomBlockFilter: 'all'/);
  assert.match(indexHtml, /data-room-block-filter=/);
  assert.match(indexHtml, /const filteredRooms = activeFilter === 'all' \? state\.rooms : state\.rooms\.filter/);
  assert.match(indexHtml, /Pasang Iklan disini/);
  assert.match(indexHtml, /Hub : 08515-6688-232/);
  assert.match(indexHtml, /frontAdBillboard = true/);
  assert.match(indexHtml, /href="https:\/\/www\.threads\.com\/@cookiiieeesss_"/);
  assert.match(indexHtml, /href="https:\/\/www\.instagram\.com\/cookiiieeesss_"/);
  assert.match(indexHtml, /<span class="truncate">Cookiiieeesss_<\/span>/);
  assert.match(indexHtml, /id="ig-brand-grad"/);
});
