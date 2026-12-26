import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildOjolDepartureRoute, buildOjolReturnRoute, buildOjolSecurityRoute } from '../src/features/traffic/delivery-route.mjs';
import { pathCrossesGatePortal } from '../src/features/traffic/gate-navigation.mjs';
import { createVehicleFootprint, vehicleFootprintIntersectsAabb } from '../src/features/traffic/vehicle-collision.mjs';
import { getElapsedGameDays, getOfflineGameMinuteAdvance } from '../src/features/simulation/offline-clock.mjs';
import { loadGameSource } from './load-game-source.mjs';

test('Ojol route follows the road to the gate opening, turns to Pos Security, and exits by reversing it', () => {
  const route = buildOjolSecurityRoute({
    gateCenterX: 15,
    portalZ: 9.7,
    roadZ: 18.25,
    deliveryX: 10.75,
    deliveryZ: 8.55,
    approachOffset: 1.7
  });
  assert.equal(route.length, 4);
  assert.deepEqual(route[0], { x: 15, z: 18.25 });
  assert.equal(Math.abs(route[1].z - 11.4) < 1e-9, true);
  assert.deepEqual(route.slice(2), [
    { x: 15, z: 8.55 },
    { x: 10.75, z: 8.55 }
  ]);
  assert.equal(pathCrossesGatePortal({ x: -48, z: 18.25 }, route, 9.7, 15, 3.0), true);
  const returnRoute = buildOjolReturnRoute(route, -48, 18.25);
  assert.equal(returnRoute.length, 4);
  assert.deepEqual(returnRoute[0], { x: 15, z: 8.55 });
  assert.equal(Math.abs(returnRoute[1].z - 11.4) < 1e-9, true);
  assert.deepEqual(returnRoute.slice(2), [{ x: 15, z: 18.25 }, { x: -48, z: 18.25 }]);
});

test('only Tangerang road traffic carries a readable Pasang Iklan Disini videotron with trailer-aware clearance', async () => {
  const { combined: source } = await loadGameSource();
  const spacing = await readFile(new URL('../src/features/traffic/vehicle-spacing.mjs', import.meta.url), 'utf8');
  assert.ok(source.includes('const hasVideotronTrailer = i === 2;'));
  assert.ok(source.includes("ctx.fillText('Pasang Iklan Disini'"));
  assert.ok(source.includes('function attachMobileVideotronTrailer(carMesh)'));
  assert.ok(source.includes('const boxBody = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.88, 2.06), housingMat);'));
  assert.ok(source.includes('const rearScreen = new THREE.Mesh('));
  assert.ok(source.includes('speed: hasVideotronTrailer ? rand(4.2, 5.4) : rand(7.5, 12.5),'));
  assert.ok(source.includes('trafficHalfLength: hasVideotronTrailer ? 5.0 : undefined'));
  assert.ok(spacing.includes('Number.isFinite(customLength) ? Math.max(baseLength, customLength) : baseLength'));
});

test('screen wake lock stays active while playing and releases when leaving the game', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes("navigator.wakeLock"));
  assert.ok(source.includes("wakeLockApi.request('screen')"));
  assert.ok(source.includes('function shouldKeepScreenAwake()'));
  assert.ok(source.includes('return Boolean(state.hasSessionStarted && !state.menuOpen && !document.hidden);'));
  assert.ok(source.includes('function releaseGameScreenWakeLock()'));
});

test('daily missions panel provides a Claim All button and handler', async () => {
  const { combined: source } = await loadGameSource();
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/styles/game.css', import.meta.url), 'utf8');
  assert.ok(source.includes('function claimAllDailyMissions()'));
  assert.ok(source.includes('id="hud-missions-claim-all"'));
  assert.ok(source.includes('Klaim All (${claimableMissions.length} misi)'));
  assert.ok(source.includes('claimAllDailyMissions();'));
  assert.match(html, /id="hud-claim-all-missions"/);
  assert.match(styles, /\.hud-claim-all-missions\s*\{/);
  assert.ok(source.includes("const taxCardEl = document.getElementById('hud-tax-card');"));
  assert.ok(source.includes("document.getElementById('hud-claim-all-missions')?.addEventListener('click', () => claimAllDailyMissions());"));
});

test('married tenants declining +25% cohabitation move out and arrears eviction settles owed rent', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes("romance.status = 'cancelled';"));
  assert.ok(source.includes("const moveReason = 'setelah menolak tambahan biaya sewa tinggal bersama (+25%)';"));
  assert.ok(source.includes('evictTenant(partnerRoom, moveReason, { reputationAfter: repBeforeMove });'));
  assert.ok(source.includes('evictTenant(hostRoom, moveReason, { reputationAfter: repBeforeMove });'));
  assert.ok(source.includes('const totalSettled = arrears + pendingBillsTotal;'));
  assert.ok(source.includes('Pelunasan tunggakan sewa saat keluar — Kamar ${room.label} (${tenant.name})'));
  assert.ok(source.includes('shadowTimer += _curLight.night > 0.65 ? realDt * 0.4 : realDt;'));
  assert.ok(source.includes('if (cameraDistance > 78 + light.distance) return;'));
});

test('Ojol leaves through the exact arrival route and despawns at the outside road boundary', async () => {
  const route = buildOjolSecurityRoute({
    gateCenterX: 15,
    portalZ: 9.7,
    roadZ: 18.25,
    deliveryX: 10.75,
    deliveryZ: 8.55,
    approachOffset: 1.7
  });
  const departure = buildOjolDepartureRoute(route);
  assert.deepEqual(departure.map(({ x, z }) => [x, Number(z.toFixed(2))]), [
    [15, 8.55],
    [15, 11.4],
    [15, 18.25]
  ]);
  assert.equal(pathCrossesGatePortal({ x: 10.75, z: 8.55 }, departure, 9.7, 15, 3.0), true);
  assert.ok(Math.hypot(departure.at(-1).x - 10.75, departure.at(-1).z - 8.55) < 12);
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('const departureRoute = buildOjolDepartureRoute(courier.deliveryRoute);'));
  assert.ok(source.includes('courier.walkQueue = departureRoute.map'));
});

test('Ojol clearance path keeps vehicle footprint inside the gate opening and clear of posts and security booth', () => {
  const route = buildOjolSecurityRoute({
    gateCenterX: 15,
    portalZ: 9.7,
    roadZ: 18.25,
    deliveryX: 10.75,
    deliveryZ: 8.55,
    approachOffset: 1.7
  });
  const obstacles = [
    { minX: 10.86, maxX: 11.54, minZ: 9.36, maxZ: 10.04 },
    { minX: 18.46, maxX: 19.14, minZ: 9.36, maxZ: 10.04 },
    { minX: -21.2, maxX: 11.2, minZ: 9.54, maxZ: 9.86 },
    { minX: 18.8, maxX: 23.2, minZ: 9.54, maxZ: 9.86 },
    { minX: 6.7, maxX: 9.3, minZ: 6.2, maxZ: 8.55 }
  ];
  const points = [{ x: -48, z: 18.25 }, ...route];
  for (let segment = 1; segment < points.length; segment += 1) {
    const from = points[segment - 1];
    const to = points[segment];
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const yaw = Math.atan2(dx, dz);
    const distance = Math.hypot(dx, dz);
    for (let step = 0; step <= Math.ceil(distance / 0.12); step += 1) {
      const t = distance ? Math.min(1, step * 0.12 / distance) : 1;
      const footprint = createVehicleFootprint(from.x + dx * t, from.z + dz * t, yaw);
      for (const obstacle of obstacles) {
        assert.equal(vehicleFootprintIntersectsAabb(footprint, obstacle, 0.08), false);
      }
    }
  }
});

test('Ojol departure fits through the gate and clears the Pos Security drop-off without clipping', () => {
  const route = buildOjolSecurityRoute({
    gateCenterX: 15,
    portalZ: 9.7,
    roadZ: 18.25,
    deliveryX: 10.75,
    deliveryZ: 8.55,
    approachOffset: 1.7
  });
  const departure = buildOjolDepartureRoute(route);
  const obstacles = [
    { minX: 10.86, maxX: 11.54, minZ: 9.36, maxZ: 10.04 },
    { minX: 18.46, maxX: 19.14, minZ: 9.36, maxZ: 10.04 },
    { minX: -21.2, maxX: 11.2, minZ: 9.54, maxZ: 9.86 },
    { minX: 18.8, maxX: 23.2, minZ: 9.54, maxZ: 9.86 },
    { minX: 6.7, maxX: 9.3, minZ: 6.2, maxZ: 8.55 }
  ];
  let previous = { x: 10.75, z: 8.55 };
  for (const target of departure) {
    const dx = target.x - previous.x;
    const dz = target.z - previous.z;
    const yaw = Math.atan2(dx, dz);
    const distance = Math.hypot(dx, dz);
    for (let step = 0; step <= Math.ceil(distance / 0.12); step += 1) {
      const t = distance ? Math.min(1, step * 0.12 / distance) : 1;
      const footprint = createVehicleFootprint(previous.x + dx * t, previous.z + dz * t, yaw);
      for (const obstacle of obstacles) {
        assert.equal(vehicleFootprintIntersectsAabb(footprint, obstacle, 0.08), false);
      }
    }
    previous = target;
  }
});

test('Ojol clearance change fixes a reproduced gate-pillar collision and removes dark gate leaves', async () => {
  const oldLeftPillar = { minX: 10.86, maxX: 11.54, minZ: 9.36, maxZ: 10.04 };
  assert.equal(vehicleFootprintIntersectsAabb(createVehicleFootprint(12.4, 8.72, -Math.PI / 2), oldLeftPillar, 0.08), true);
  assert.equal(vehicleFootprintIntersectsAabb(createVehicleFootprint(12.4, 8.55, -Math.PI / 2), oldLeftPillar, 0.08), false);
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('const POS_SECURITY_DELIVERY_Z = 8.55;'));
  assert.ok(source.includes('securityPostGroup.position.set(8.0, 0.04, 7.45)'));
  assert.doesNotMatch(source, /gLeafL|gLeafR/);
});

test('phone application and chat labels use the requested Wassap name', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /<span class="text-xs font-bold text-white">Wassap<\/span>/);
  assert.match(source, /<h2 class="text-xl font-medium tracking-tight">Wassap<\/h2>/);
  assert.doesNotMatch(source, /<span class="text-xs font-bold text-white">WhatsApp<\/span>/);
});

test('offline time uses the game speed and resolves every crossed calendar day', () => {
  const savedAt = Date.parse('2026-01-01T00:00:00.000Z');
  assert.equal(getOfflineGameMinuteAdvance(savedAt, savedAt + 10_000, 10), 100);
  assert.deepEqual(getElapsedGameDays(2, 3 * 1440 + 30), [3, 4]);
  assert.equal(getOfflineGameMinuteAdvance(savedAt, savedAt - 1000, 10), 0);
});

test('offline save anchors preserve the hidden start time and selected game speed', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('const offlineAnchor = hiddenClockStartedAt || menuPauseStartedAt;'));
  assert.ok(source.includes('timeSpeed: offlineAnchor ? offlineSpeed'));
  assert.ok(source.includes('savedAt: new Date(offlineAnchor || Date.now()).toISOString()'));
  assert.ok(source.includes('offlineSince: offlineAnchor ? new Date(offlineAnchor).toISOString() : null'));
  assert.ok(source.includes('advanceOfflineGameClock(save.offlineSince || save.savedAt || state.lastSavedAt'));
  assert.ok(source.includes('localStorage.setItem(localSaveStorageKey(), JSON.stringify(offlineSnapshot))'));
});

test('returning from mobile screen-off or background resumes NPC movement and guards stalled loops', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('function ensureAnimationLoopRunning('));
  assert.ok(source.includes('function handleAppEnterBackground('));
  assert.ok(source.includes('function handleAppReturnForeground('));
  assert.ok(source.includes('function resetNpcStuckTimersAfterResume('));
  assert.ok(source.includes('function isBlockingTimePauseModalOpen('));
  assert.ok(source.includes("window.addEventListener('pageshow'"));
  assert.ok(source.includes("window.addEventListener('pagehide'"));
  assert.ok(source.includes("document.addEventListener('resume'"));
  assert.ok(source.includes("document.addEventListener('freeze'"));
  assert.ok(source.includes("canvas?.addEventListener('webglcontextlost'"));
  assert.ok(source.includes("canvas?.addEventListener('webglcontextrestored'"));
  assert.match(source, /catch \(err\) \{\s*console\.error\('Gagal menyinkronkan waktu offline saat kembali ke game\.'/);
  assert.match(source, /const rawDeltaSec = \(frameNow - lastTime\) \/ 1000;/);
});

test('phone size stays fixed when COLLECT HUD appears and layers above COLLECT on web mobile', async () => {
  const { combined: source, html } = await loadGameSource();
  const styles = await readFile(new URL('../src/styles/game.css', import.meta.url), 'utf8');
  assert.match(html, /id="phone-shell"[^>]*\bz-\[38\]/);
  assert.match(html, /id="hud-top"[^>]*\bz-20\b/);
  assert.match(html, /id="room-labels-layer"[^>]*\bz-10\b/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]{0,220}#phone-shell\s*\{[\s\S]{0,220}z-index:\s*38;/);
  assert.ok(source.includes('const isMobileViewport = window.innerWidth <= 640;'));
  assert.ok(source.includes('Math.min(560, Math.round(viewportHeight * 0.74), viewportHeight - botSafe - 12)'));
  assert.doesNotMatch(source, /const shellHeight = Math\.min\(560, availH\);/);
});

test('save API preserves a valid offline anchor while updating the server save timestamp', async () => {
  const saveApi = await readFile(new URL('../api/save.js', import.meta.url), 'utf8');
  assert.ok(saveApi.includes("const offlineSinceMs = Date.parse(save.offlineSince || '')"));
  assert.ok(saveApi.includes('save.offlineSince = Number.isFinite(offlineSinceMs)'));
  assert.ok(saveApi.includes('save.savedAt = new Date(savedAtMs).toISOString()'));
});

test('game routes Ojol group updates through Security and keeps tenant replies in the group', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('courier.deliveryRoute = buildOjolSecurityRoute({'));
  assert.ok(source.includes('`${securityName} (Security)`'));
  assert.ok(source.includes('addGroupMessage(room.tenant.name, `Makasih infonya'));
  assert.ok(source.includes("`${delivery.orderId}:pickup-started`"));
  assert.ok(!source.includes('addPrivateMessage(tenant, `Pesanan ${delivery.foodName} sudah dititipkan'));
});

test('cash collect toast is two seconds and new games open the HUD guide', async () => {
  const { combined: source, html } = await loadGameSource();
  assert.ok(source.includes("'success', 2000"));
  assert.ok(source.includes("function showToast(text, kind = 'info', durationMs = 3400)"));
  assert.ok(source.includes('openGuideModal();'));
  assert.match(html, /Membaca HUD/);
  assert.match(html, /Tombol utama/);
});

test('HUD exposes one collect-all rent action and routes it through the existing single-transaction handler', async () => {
  const { combined: source, html } = await loadGameSource();
  assert.match(html, /id="hud-collect-all-rent"/);
  assert.match(html, /id="hud-rent-bill-count"/);
  assert.match(html, /id="hud-rent-bill-total"/);
  assert.ok(source.includes("document.getElementById('hud-collect-all-rent')?.addEventListener('click', () => collectPendingRent())"));
  assert.ok(source.includes("collectAllRentButton.classList.toggle('hidden', pendingRentCount === 0)"));
  assert.ok(source.includes('const pendingRentTotal = getPendingRentTotal();'));
  assert.ok(source.includes('state.pendingRentBills = roomLabel'));
  assert.ok(source.includes("recordTransaction(total, `Collect Tagihan Sewa Harian ${scopeLabel}"));
});

test('ranking score excludes the original 25 million cash and uses the persisted current balance', async () => {
  const { combined: source } = await loadGameSource();
  const rankingApi = await readFile(new URL('../api/ranking.js', import.meta.url), 'utf8');
  assert.ok(rankingApi.includes('const STARTING_CASH = 25000000'));
  assert.ok(rankingApi.includes('money::numeric + gold::numeric * gold_price::numeric - ${STARTING_CASH}::numeric'));
  assert.ok(rankingApi.includes('WHERE player_rank <= 50'));
  assert.ok(rankingApi.includes('LIMIT 50'));
  assert.ok(rankingApi.includes('no-store, no-cache, must-revalidate'));
  assert.ok(source.includes('function getLiveRankingPlayers()'));
  assert.ok(source.includes('function startRankingAutoRefresh()'));
  assert.ok(source.includes('Saldo dan nilai emas saat ini, dikurangi modal awal Rp 25 jt'));
});

test('warned tenants always reply, kavling windows stay unlit at night while outdoor lights remain, and arrears trigger priority Wassap actions', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes("if (from === 'system' || chat?.id === 'system-notifications') return false;"));
  assert.ok(source.includes('penyewa sudah membalas lewat Wassap.'));
  assert.ok(source.includes('addPrivateMessage(t, replyText, \'them\')'));
  assert.ok(source.includes('texLiteFacadeEmissive'));
  assert.ok(source.includes('function attachHousePorchNightLight('));
  assert.ok(source.includes('function buildHousePorchNightLightInstances()'));
  assert.ok(source.includes('kampungWindowMats[i].emissiveIntensity = 0;'));
  assert.ok(source.includes('houseLampMats[i].emissiveIntensity = porchBulbGlow;'));
  assert.ok(source.includes('streetLampLights[i].visible = lampOn;'));
  assert.ok(source.includes('kampungRoadLights[i].visible = kOn;'));
  assert.ok(source.includes('color: 0x51422d, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.85'));
  assert.ok(source.includes('blending: THREE.NormalBlending'));
  assert.ok(source.includes('if (kampungHouseLights.length >= 3) return;'));
  assert.ok(source.includes('const _householdWinGeo = new THREE.PlaneGeometry(0.72, 0.54);'));
  assert.ok(source.includes('const headlight = i < 2 ? addVehicleHeadlight(mesh, true) : null;'));
  assert.ok(source.includes('const getTargetPixelRatio = (level = \'ultra\') => getTargetRenderPixelRatio(level, {'));
  assert.ok(source.includes('kampungHouseLights'));
  assert.ok(source.includes('tenant.rentDecisionPending = true;'));
  assert.ok(source.includes('function ensureLateRentWhatsAppAlerts('));
  assert.ok(source.includes('function openLateRentChat('));
  assert.ok(source.includes('data-arrears-keep='));
  assert.ok(source.includes('data-arrears-evict='));
  assert.ok(source.includes('action: () => openLateRentChat(lateRoom.label)'));
});

test('tenant card supports stepping between rooms and tracks arrears count across UI and saves', async () => {
  const { combined: source, html: indexHtml } = await loadGameSource();
  assert.ok(indexHtml.includes('id="npc-room-nav"'));
  assert.ok(indexHtml.includes('id="npc-room-prev-btn"'));
  assert.ok(indexHtml.includes('id="npc-room-next-btn"'));
  assert.ok(source.includes('function getNavigableKosRooms()'));
  assert.ok(source.includes('function navigateNpcCardRoom(direction)'));
  assert.ok(source.includes('state.selectedRoomLabel = rm?.label || null;'));
  assert.ok(source.includes('roomPrevBtn.onclick = () => navigateNpcCardRoom(-1);'));
  assert.ok(source.includes('roomNextBtn.onclick = () => navigateNpcCardRoom(1);'));
  assert.ok(source.includes('function getTenantArrearsCount(tenant)'));
  assert.ok(source.includes('tenant.rentArrearsCount = Math.max(0, Math.floor(Number(tenant.rentArrearsCount) || 0)) + 1;'));
  assert.ok(source.includes('rentArrearsCount: Math.max(0, Math.floor(Number(rm.tenant.rentArrearsCount) || 0)),'));
  assert.ok(source.includes('rentArrearsCount: Math.max(0, Math.floor(Number(rm.coTenant.rentArrearsCount) || 0)),'));
  assert.ok(source.includes('${arrearsCount}× menunggak'));
  assert.ok(source.includes('Sudah ${getTenantArrearsCount(arrearsRoom.tenant)}× menunggak'));
});

test('preman spawns 3D NPCs and scales to expert tier at level 3 with security interception', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('function isExpertThreatTier('));
  assert.ok(source.includes('function getPremanDemandAmount('));
  assert.ok(source.includes('function spawnPremanCrew('));
  assert.ok(source.includes('function updatePremanBehavior('));
  assert.ok(source.includes('updatePremanBehavior(n, realDt);'));
  assert.ok(source.includes('if (npc.isPreman) return false;'));
  assert.ok(source.includes('const expertThreat = isExpertThreatTier();'));
  assert.ok(source.includes("expert: expertThreat, mode: 'blocked'"));
  assert.ok(source.includes('Menghadang Preman di Gerbang'));
  assert.ok(source.includes("id=\"preman-demand-amount\""));
});

test('saved UI uses a plain saved status, and new applicants unread count clears when opened', async () => {
  const { combined: source } = await loadGameSource();
  assert.match(source, /Tersimpan lokal, menunggu sinkronisasi/);
  assert.doesNotMatch(source, /setSrc\.textContent[^\n]*'Supabase'/);
  assert.match(source, /state\.phoneApp === 'pencari' && state\.applicantsUnread > 0/);
  assert.match(source, /state\.applicantsUnread = 0/);
  assert.match(source, /state\.applicantsUnread = state\.phoneOpen && state\.phoneApp === 'pencari' \? 0 : state\.applicants\.length/);
});

test('wedding land offer is a persisted priority chat and front fence meets the gate pillar', async () => {
  const { combined: source } = await loadGameSource();
  assert.ok(source.includes('chat.priority = true;'));
  assert.ok(source.includes('{ priority: true }'));
  assert.ok(source.includes('priority: Boolean(c.priority)'));
  assert.ok(source.includes('new THREE.BoxGeometry(32.4, wallBaseH, 0.32)'));
  assert.ok(source.includes('fWallL.position.set(-5.0, wallBaseH / 2, 9.7)'));
  assert.ok(source.includes('for (let px = -20.5; px <= 10.5; px += 4.5)'));
  assert.ok(source.includes('const POS_SECURITY_DELIVERY_X = 10.75;'));
});

test('Ojol courier rotates motoGroup cleanly on departure and has a stuck-exit watchdog', async () => {
  const { combined: source } = await loadGameSource();
  const courierFn = source.match(/function updateFoodDeliveryCourier\([\s\S]*?\n    \}/)?.[0] || '';
  assert.ok(courierFn.length > 0);
  assert.doesNotMatch(courierFn, /mover\.rotation\.y\s*=/);
  assert.ok(courierFn.includes('courier.motoGroup.rotation.y = Math.atan2(dx, dz);'));
  assert.ok(courierFn.includes('courier.motoGroup.rotation.y = Math.atan2(firstExit.x - mover.x, firstExit.z - mover.z);'));
  assert.ok(courierFn.includes('courier.leavingStuckTime'));

  // Verify the 180-degree turn-in-place bug that previously collided with the pillar/wall is avoided
  // once aligned toward the first exit waypoint (+X toward gate center).
  const obstacles = [
    { minX: 10.86, maxX: 11.54, minZ: 9.36, maxZ: 10.04 },
    { minX: -21.2, maxX: 11.2, minZ: 9.54, maxZ: 9.86 },
    { minX: 6.7, maxX: 9.3, minZ: 6.2, maxZ: 8.55 }
  ];
  const unalignedMidSpin = createVehicleFootprint(10.75, 8.55, 0);
  assert.equal(obstacles.some((box) => vehicleFootprintIntersectsAabb(unalignedMidSpin, box, 0.08)), true);
  const alignedDeparture = createVehicleFootprint(10.75, 8.55, Math.PI / 2);
  assert.equal(obstacles.some((box) => vehicleFootprintIntersectsAabb(alignedDeparture, box, 0.08)), false);
});

test('gate sidewalk removes the black RFID post, courier sends no Wassap chats, and camera panning avoids drag-resizing', async () => {
  const { combined: source } = await loadGameSource();
  assert.doesNotMatch(source, /const rfid = new THREE\.Mesh/);
  assert.doesNotMatch(source, /ensureRandomEventChat\(`ojol-/);
  assert.doesNotMatch(source, /function enableCameraDragQuality\(/);
  assert.doesNotMatch(source, /scheduleCameraDragQualityRestore/);
  assert.match(source, /controls\.dampingFactor = 0\.2;/);
  assert.match(source, /controls\.panSpeed = 1\.08;/);
  assert.match(source, /const camSmooth = 1 - Math\.exp\(-7\.5 \* realDt\);/);
  assert.match(source, /if \(!state\.menuOpen\) updateRoomLabels\(\);/);
  assert.match(source, /!sc\.id\.startsWith\('ojol-'\)/);
});

test('resident card navigation pills/swipe, arrears count display, security-post route guard, save hardening, and shared ultra detailing', async () => {
  const { combined: source, html } = await loadGameSource();
  const saveApi = await readFile(new URL('../api/save.js', import.meta.url), 'utf8');
  const saveLib = await readFile(new URL('../src/features/save/save-support.mjs', import.meta.url), 'utf8');
  const saveMod = await import('../src/features/save/save-support.mjs');

  // 1. Card penghuni navigasi antar kamar (C03 <-> C04) + pill blok + swipe + keyboard
  assert.ok(html.includes('id="npc-room-pills"'));
  assert.ok(source.includes('function openNpcCardForRoom('));
  assert.ok(source.includes('function jumpNpcCardRoom('));
  assert.ok(source.includes('data-npc-jump-room='));
  assert.ok(source.includes("event.key === 'ArrowLeft'"));
  assert.ok(source.includes("event.key === 'ArrowRight'"));

  // 2. Informasi jumlah kali menunggak muncul di card, label kamar, KosBank, dan Wassap
  assert.ok(source.includes('Menunggak ${arrearsCount}×'));
  assert.ok(source.includes('${getTenantArrearsCount(rm.tenant)}× menunggak'));
  assert.ok(source.includes("const arrearsTag = arrearsActive ? ` • ⏰ ${arrearsCount}×` : '';"));
  assert.ok(source.includes('lastArrearsDay: Math.max(0, Number(rm.coTenant.lastArrearsDay) || 0)'));

  // 3. Penyewa dilarang masuk rute/zona Pos Security kecuali saat mengambil pesanan
  assert.ok(source.includes('const SECURITY_POST_RESTRICTED_ZONE ='));
  assert.ok(source.includes('function isTenantAllowedAtSecurityPost('));
  assert.ok(source.includes('if (tenant && !isTenantAllowedAtSecurityPost(tenant)) return [];'));
  assert.ok(source.includes('if (actor?.isTenant && !isTenantAllowedAtSecurityPost(actor) && !isVehicleMover)'));
  assert.ok(source.includes('parcel.userData.npcCollisionIgnore = true;'));
  assert.ok(source.includes('const pickupRoute = buildPathToSecurityPost(room, tenant.mesh.position, tenant);'));

  // 4. Proteksi anti-kehilangan save di client & server
  const advancedSave = {
    savedAt: '2026-12-26T10:00:00.000Z',
    time: { day: 18, gameRunId: 'run-a' },
    economy: { money: 95_000_000, gold: 20, transactions: Array(10).fill({ amount: 1000 }) },
    security: { securityLevel: 2 },
    rooms: Array.from({ length: 8 }, (_, idx) => ({ label: `A0${idx + 1}`, tenant: { name: 'A' }, upgrades: { kasur: 2 } })),
    kavlingPlots: [{ num: 1, status: 'built' }],
    progression: { xp: 400 }
  };
  const freshOverwrite = {
    savedAt: '2026-12-26T10:05:00.000Z',
    time: { day: 1, gameRunId: 'run-b' },
    economy: { money: 25_000_000, gold: 10, transactions: [] },
    security: { securityLevel: 0 },
    rooms: Array.from({ length: 4 }, (_, idx) => ({ label: `A0${idx + 1}`, tenant: null, upgrades: {} })),
    kavlingPlots: [],
    progression: { xp: 0 }
  };
  assert.equal(saveMod.isSuspiciousProgressReset(freshOverwrite, advancedSave), true);
  assert.equal(saveMod.shouldPreferIncomingSave(freshOverwrite, advancedSave), false);
  assert.equal(saveMod.shouldPreferIncomingSave({ ...advancedSave, savedAt: '2026-12-26T10:10:00.000Z' }, advancedSave), true);
  const compacted = saveMod.compactSaveForStorage({
    ...advancedSave,
    chats: [{ id: 'c1', avatar: 'x'.repeat(500), messages: Array.from({ length: 80 }, (_, i) => ({ text: String(i) })) }]
  });
  assert.equal(compacted.chats[0].avatar, '');
  assert.equal(compacted.chats[0].messages.length, 40);
  assert.ok(saveLib.includes('export function isSuspiciousProgressReset('));
  assert.ok(saveApi.includes('isSuspiciousOverwrite(save, previousSave)'));
  assert.ok(saveApi.includes('save.recoveryBackup = snapshot;'));
  assert.ok(saveApi.includes('2 * 1024 * 1024'));
  assert.ok(source.includes('localSaveBackupStorageKey'));
  assert.ok(source.includes('writeLocalSaveSafely'));
  assert.ok(source.includes('response.status === 409 && result.preservedSave'));

  // 5. Ultra detailing NPC & kendaraan dengan shared geometry/material
  assert.ok(source.includes('const _vehSharedGeo = {'));
  assert.ok(source.includes('const _npcSharedGeo = {'));
  assert.ok(source.includes('const NPC_SHARED_GEOMETRIES = new Set(['));
  assert.ok(source.includes('disposeOwnedSceneResources([npc.motoGroup, npc.mesh], NPC_SHARED_MATERIALS, NPC_SHARED_GEOMETRIES)'));
  assert.ok(source.includes('_vehiclePlateTex'));
  assert.ok(source.includes('const rainGutter ='));
});

test('level-up reward HUD requires manual claim and action ticker aligns to HUD inner bounds and min row height', async () => {
  const { combined: source, html } = await loadGameSource();
  assert.match(html, /id="level-up-modal"/);
  assert.match(html, /id="level-up-copy"/);
  assert.match(html, /id="level-up-reward"/);
  assert.match(html, /id="level-up-claim-btn"[^>]*>Klaim Hadiah Naik Level</);
  assert.ok(source.includes('function syncLevelUpRewardHud()'));
  assert.ok(source.includes('function claimLevelUpReward()'));
  assert.ok(source.includes('Selamat Anda naik level ${currentLevel}, silahkan klaim hadiah dibawah ini'));
  assert.ok(source.includes("document.getElementById('level-up-claim-btn')?.addEventListener('click', () => claimLevelUpReward());"));
  assert.ok(source.includes('syncLevelUpRewardHud();'));
  assert.ok(source.includes('const leftBound = topRect.left + (topEl.clientLeft || 0);'));
  assert.ok(source.includes('const rightBound = topRect.right - (topEl.clientLeft || 0);'));
  assert.ok(source.includes('tickerEl.style.height = rowHeight > 0 ? `${Math.max(28, Math.ceil(rowHeight))}px` : \'\';'));
  const claimSingleFn = source.match(/function claimDailyMission\([\s\S]*?\n    \}/)?.[0] || '';
  const claimAllFn = source.match(/function claimAllDailyMissions\([\s\S]*?\n    \}/)?.[0] || '';
  assert.ok(claimSingleFn.length > 0 && claimAllFn.length > 0);
  assert.doesNotMatch(claimSingleFn, /recordTransaction\(levelReward/);
  assert.doesNotMatch(claimAllFn, /recordTransaction\(levelReward/);
  assert.doesNotMatch(claimSingleFn, /state\.progression\.rewardedLevel = currentLevel/);
  assert.doesNotMatch(claimAllFn, /state\.progression\.rewardedLevel = currentLevel/);
});
