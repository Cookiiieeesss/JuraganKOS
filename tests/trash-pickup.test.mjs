import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGameSource } from './load-game-source.mjs';

test('Trash Center supports random-day overflow, full indicator, and resident complaints', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /const TRASH_CENTER_FULL_CAPACITY = 6;/);
  assert.match(source, /const TRASH_CENTER_UPGRADES = \[/);
  assert.match(source, /block\.trashCenterNextFullDay = Math\.max\(1, Number\(state\.day\) \|\| 1\) \+ Math\.floor\(rand\(tcTier\.refillMinDays, tcTier\.refillMaxDays\)\);/);
  assert.match(source, /day >= block\.trashCenterNextFullDay \|\| Number\(block\.trashCenterCount\) >= tcCap/);
  assert.match(source, /countCtx\.fillText\(isFull \? 'PENUH!' : `\$\{count\} KANTONG`/);
  assert.match(source, /function upgradeBlockTrashCenter\(blockId\)/);
  assert.match(source, /data-upgrade-trash-center=/);
  assert.match(source, /trashCenterLevel: getTrashCenterLevel\(b\)/);
  assert.match(source, /function sendTrashFullComplaint\(block,/);
  assert.match(source, /Trash Center Blok \$\{block\.id\} sudah penuh/);
  assert.match(source, /block\?\.trashCenterFull \? 1\.5 : 0/);
  assert.match(source, /trashCenterFull: Boolean\(b\.trashCenterFull\)/);
  assert.match(source, /trashCenterNextFullDay: Math\.max\(0, Math\.floor\(Number\(b\.trashCenterNextFullDay\) \|\| 0\)\)/);
});

test('Wassap includes Pak Darto trash collector contact with selective block pickup and scheduled reply', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /const TRASH_COLLECTOR_CHAT_ID = 'trash-collector';/);
  assert.match(source, /const TRASH_PICKUP_COST_PER_BLOCK = 500_000;/);
  assert.match(source, /function calculateTrashPickupCost\(blockCount = 0\)/);
  assert.match(source, /name: 'Pak Darto · Tukang Sampah'/);
  assert.match(source, /function getFullTrashCenterBlocks\(\)/);
  assert.match(source, /function formatBlockIdList\(ids = \[\]\)/);
  assert.match(source, /function requestTrashPickup\(\)/);
  assert.match(source, /if \(state\.money < pickupCost\)/);
  assert.match(source, /recordTransaction\(-pickupCost, `Jasa angkut sampah Trash Center \$\{blockText\} \(\$\{fullBlocks\.length\} TC\)`, 'expense', 'opex'\);/);
  assert.match(source, /data-trash-pickup="request"/);
  assert.match(source, /Ambil Sampah/);
  assert.match(source, /Biaya Rp \$\{fmtRp\(pickupCost\)\}/);
  assert.match(source, /Tim sampah akan datang pada \$\{schedDateText\} jam \$\{schedClockText\} untuk mengambil sampah Trash Center \$\{blockText\}/);
  assert.match(source, /if \(chat\.id === TRASH_COLLECTOR_CHAT_ID\)/);
});

test('garbage truck stops at the land rental area and crew empties only full targeted blocks', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /function buildTrashTruckMesh\(\)/);
  assert.match(source, /function getTrashTruckParkingSpot\(\)/);
  assert.match(source, /return \{ x: WEDDING_PARKING_CENTER\.x, z: WEDDING_PARKING_CENTER\.z \};/);
  assert.match(source, /function spawnTrashCrew\(truckPos\)/);
  assert.match(source, /function updateTrashPickupEvent\(realDt\)/);
  assert.match(source, /updateTrashPickupEvent\(realDt\);/);
  assert.match(source, /const pendingId = \(pickup\.targetBlockIds \|\| \[\]\)\.find\(\(id\) => !\(pickup\.emptiedBlockIds \|\| \[\]\)\.includes\(id\)\);/);
  assert.match(source, /trashPickup: \{ \.\.\.state\.randomEvents\.trashPickup \}/);
  assert.match(source, /if \(state\.trashTruckMesh && \(truckPickup\?\.status === 'arriving' \|\| truckPickup\?\.status === 'leaving'\)\)/);
});

test('HUD metrics bar from Emas to Map Kota can be hidden and shown with saved preference', async () => {
  const { combined: source, html } = await loadGameSource();
  assert.match(html, /id="btn-toggle-hud-metrics"[^>]*aria-controls="hud-metrics"/);
  assert.match(source, /function syncHudMetricsToggle\(\)/);
  assert.match(source, /hideHudMetrics: false/);
  assert.match(source, /metrics-hidden/);
  assert.doesNotMatch(source, /#hud-top\.metrics-hidden\s*\{\s*grid-template-columns:\s*minmax\(176px/);
  assert.match(source, /#hud-top\.metrics-hidden\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\) max-content/);
  assert.match(source, /if \(state\.phoneApp === 'wassap'\)\s*\{\s*ensureTrashCollectorChat\(\);/);
});

test('full Trash Center shows clickable Full HUD badge that opens Pak Darto Wassap chat', async () => {
  const { combined: source, html } = await loadGameSource();
  assert.match(html, /id="trash-labels-layer"/);
  assert.match(source, /\.tc-full-tag\s*\{/);
  assert.match(source, /function openTrashCollectorChat\(\)/);
  assert.match(source, /state\.activeChatId = TRASH_COLLECTOR_CHAT_ID;/);
  assert.match(source, /function updateTrashCenterLabels\(minY, maxY, vw, vh\)/);
  assert.match(source, /updateTrashCenterLabels\(minY, maxY, vw, vh\);/);
  assert.match(source, /el\.textContent = '🗑️ Full';/);
});

test('billboard clears gapura & fence, faces camera angled left, blocks keep original white-line parking and night lighting, NPCs reroute without teleport, and Ruang Studio splash plays first', async () => {
  const { combined: source, html } = await loadGameSource();
  assert.match(source, /adGroup\.position\.set\(-16\.5, 0\.02, 7\.65\);/);
  assert.match(source, /adGroup\.rotation\.y = 0\.45;/);
  assert.match(source, /const MOTO_SLOT_SPACING = 1\.50;/);
  assert.match(source, /new THREE\.PlaneGeometry\(0\.06, 1\.55\), pLineMat/);
  assert.doesNotMatch(source, /pCurbMat|pStopMat|pPadMat/);
  assert.match(source, /const BLOCK_PARKING_Z_BY_ID = \{ A: 6\.20, B: -5\.90, C: -18\.85, D: -5\.90, E: -18\.85 \};/);
  assert.match(source, /function getRoomMotoSlotIndex\(rm\)/);
  assert.match(source, /const blockAreaLights = \[\];/);
  assert.match(source, /blockAreaLights\[i\]\.intensity = blockInt;/);
  assert.match(source, /function tryRerouteNpcWithoutTeleport\(/);
  assert.doesNotMatch(source, /position\.set\((tgt|target|nextTrashWaypoint|returnWaypoint|pile\.position)\./);
  assert.doesNotMatch(source, /mover\.x = target\.x;\s*mover\.z = target\.z;/);
  assert.match(html, /id="splash-screen"/);
  assert.match(html, /src="\.\/assets\/ruang-studio-icon\.png"/);
  assert.match(html, /src="\.\/assets\/ruang-studio-wordmark\.png"/);
  assert.match(html, /src="\.\/assets\/ruang-studio-tagline\.png"/);
  assert.match(source, /splashWriteText/);
  assert.match(source, /splashStrokeDraw/);
  assert.match(source, /dismissSplash\(\);/);
});

test('important actionable messages render in a clickable running text ticker below the HUD', async () => {
  const { combined: source, html } = await loadGameSource();
  assert.match(html, /id="hud-action-ticker"/);
  assert.match(html, /id="hud-action-ticker-track"/);
  assert.match(source, /@keyframes hudTickerScroll/);
  assert.match(source, /function getPendingActionAlerts\(\)/);
  assert.match(source, /function updateActionTicker\(\)/);
  assert.match(source, /updateActionTicker\(\);/);
  assert.match(source, /tickerEl\.style\.top =/);
  assert.match(source, /const freeSegments = \[\];/);
  assert.match(source, /tickerEl\.style\.width = `\$\{finalWidth\}px`;/);
  assert.match(source, /tickerEl\.classList\.toggle\('ticker-compact', finalWidth < 220\);/);
});
