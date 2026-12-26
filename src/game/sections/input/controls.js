    /* =====================================================================
     * 17. KONTROL, RAYCASTING, KEYBOARD, & EVENT LISTENERS
     * ===================================================================== */
    function setSpeed(requestedSpeed = 10) {
      state.timeSpeed = requestedSpeed === 0 ? 0 : 10;
      state.settings.defaultSpeed = 10;
      const lbl = document.getElementById('hud-speed-lbl');
      if (lbl) lbl.textContent = state.timeSpeed === 0 ? 'Jeda' : '10×';
    }

    const keys = {};
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    function wireEvents() {
      document.getElementById('webgl-error-close')?.addEventListener('click', () => {
        document.getElementById('webgl-error')?.classList.add('hidden');
      });
      document.getElementById('btn-cam-mode')?.addEventListener('click', () => {
        state.mode = state.mode === 'orbit' ? 'walk' : 'orbit';
        document.getElementById('lbl-cam-mode').textContent = state.mode === 'orbit' ? 'Orbit' : 'Jalan';
        document.getElementById('walk-hint').classList.toggle('hidden', state.mode !== 'walk');
        if (state.mode === 'walk') {
          state.followNpc = null;
          state.camGoalPos = null; state.camGoalTarget = null;
          controls.minDistance = 0.5;
          controls.maxDistance = 120;
          camera.position.set(GATE_CENTER_X, 1.75, 11.5);
          controls.target.set(GATE_CENTER_X - 2.0, 1.65, 2.0);
        } else {
          const pinned = getPinnedCameraDistance();
          controls.minDistance = pinned;
          controls.maxDistance = pinned;
          state.camGoalTarget = DEFAULT_CAM_TGT.clone();
          state.camGoalPos = DEFAULT_CAM_TGT.clone().add(getResponsiveCamOffset());
        }
      });

      document.getElementById('btn-cam-lock')?.addEventListener('click', () => {
        state.camLocked = !state.camLocked;
        controls.enableRotate = !state.camLocked;
        controls.mouseButtons.LEFT = state.camLocked ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
        controls.touches.ONE = state.camLocked ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
        document.getElementById('lbl-cam-lock').textContent = state.camLocked ? '🔒 Paten' : '🔓 Putar';
      });

      document.getElementById('btn-roof-mode')?.addEventListener('click', () => {
        state.showAllRoomHud = !state.showAllRoomHud;
        state.settings.showAllRoomHud = state.showAllRoomHud;
        syncRoofEyeButton();
        updateRoomLabels();
        try { localStorage.setItem(localSettingsStorageKey(), JSON.stringify(state.settings)); } catch (_) {}
        if (state.showAllRoomHud) {
          const totalRooms = state.rooms.length;
          const occupiedRooms = state.rooms.filter((rm) => rm.tenant).length;
          const pendingRooms = new Set(state.pendingRentBills.filter((b) => (Number(b.amount) || 0) > 0).map((b) => b.roomLabel)).size;
          showToast(
            `Status HUD semua kamar aktif: ${totalRooms} kamar • ${occupiedRooms} terisi • ${pendingRooms} siap collect.`,
            'info'
          );
        } else {
          showToast(`Status HUD kembali ke Blok ${state.selectedBlockId}.`, 'info');
        }
      });

      document.getElementById('btn-cam-reset')?.addEventListener('click', () => {
        state.followNpc = null;
        state.camGoalTarget = DEFAULT_CAM_TGT.clone();
        state.camGoalPos = DEFAULT_CAM_TGT.clone().add(getResponsiveCamOffset());
      });

      document.getElementById('btn-audio')?.addEventListener('click', () => {
        state.audioOn = !state.audioOn;
        state.settings.audioOn = state.audioOn;
        document.getElementById('lbl-audio-icon').textContent = state.audioOn ? '🔊' : '🔇';
        try { localStorage.setItem(localSettingsStorageKey(), JSON.stringify(state.settings)); } catch (_) {}
        if (state.audioOn) { audio.startMusic(); audio.cash(); }
        else audio.stopMusic();
      });

      document.getElementById('btn-ambience')?.addEventListener('click', () => {
        state.settings.ambienceOn = !state.settings.ambienceOn;
        applySettings(false);
        saveGameNow(false);
      });
      document.addEventListener('pointerdown', () => {
        if (state.hasSessionStarted && state.settings.ambienceOn && !ambience.enabled) {
          ambience.start();
        }
        if (state.hasSessionStarted && state.settings.audioOn && !audio.musicPlaying) audio.startMusic();
      });
      window.addEventListener('online', () => {
        if (state.hasSessionStarted && state.account && state.cachedSaveNeedsSync) saveGameNow(false);
      });

      document.querySelectorAll('.blk-btn').forEach((btn) => {
        btn.onclick = () => focusBlock(btn.dataset.focusBlock, true);
      });

      document.getElementById('btn-open-phone')?.addEventListener('click', () => togglePhone());
      document.getElementById('btn-open-missions-hud')?.addEventListener('click', () => {
        state.missionHudOpen = !state.missionHudOpen;
        renderMissionHud();
      });
      document.getElementById('hud-gold-market')?.addEventListener('click', () => {
        state.phoneApp = 'bank';
        state.bankTab = 'emas';
        togglePhone(true);
      });
      document.getElementById('ph-close-btn')?.addEventListener('click', () => togglePhone(false));
      document.getElementById('ph-hide-btn')?.addEventListener('click', () => togglePhone(false));
      document.getElementById('ph-home-btn')?.addEventListener('click', () => { state.phoneApp = 'home'; renderPhone(); });
      document.getElementById('ph-back-btn')?.addEventListener('click', () => {
        if (state.phoneApp === 'home') togglePhone(false);
        else { state.phoneApp = 'home'; renderPhone(); }
      });

      document.getElementById('npc-card-close')?.addEventListener('click', () => {
        document.getElementById('npc-card')?.classList.add('hidden');
        state.selectedNpc = null;
        state.selectedRoomLabel = null;
      });
      const npcCardEl = document.getElementById('npc-card');
      if (npcCardEl) {
        let swipeStartX = 0;
        let swipeStartY = 0;
        npcCardEl.addEventListener('touchstart', (event) => {
          const touch = event.touches?.[0];
          if (!touch) return;
          swipeStartX = touch.clientX;
          swipeStartY = touch.clientY;
        }, { passive: true });
        npcCardEl.addEventListener('touchend', (event) => {
          if (!state.selectedRoomLabel || npcCardEl.classList.contains('hidden')) return;
          const touch = event.changedTouches?.[0];
          if (!touch) return;
          const dx = touch.clientX - swipeStartX;
          const dy = touch.clientY - swipeStartY;
          if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            navigateNpcCardRoom(dx < 0 ? 1 : -1);
          }
        }, { passive: true });
      }
      window.addEventListener('keydown', (event) => {
        if (state.menuOpen || !state.selectedRoomLabel) return;
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
        const card = document.getElementById('npc-card');
        if (!card || card.classList.contains('hidden')) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          navigateNpcCardRoom(-1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          navigateNpcCardRoom(1);
        }
      });
      document.getElementById('npc-follow-btn')?.addEventListener('click', () => {
        if (!state.selectedNpc) return;
        state.followNpc = (state.followNpc === state.selectedNpc) ? null : state.selectedNpc;
        showToast(state.followNpc ? `🎥 Mengikuti ${state.followNpc.name}` : 'Mode ikuti dimatikan', 'info');
      });
      document.getElementById('block-card-close')?.addEventListener('click', () => {
        document.getElementById('block-card')?.classList.add('hidden');
        state.blockCardOpen = false;
      });
      document.getElementById('kavling-card-close')?.addEventListener('click', () => {
        document.getElementById('kavling-card')?.classList.add('hidden');
        state.selectedPlotId = null;
      });
      document.getElementById('security-card-close')?.addEventListener('click', () => {
        document.getElementById('security-card')?.classList.add('hidden');
      });

      document.getElementById('btn-open-pnl')?.addEventListener('click', () => openPnlModal(false));
      document.getElementById('pnl-close-btn')?.addEventListener('click', closePnlModal);
      document.getElementById('pnl-ok-btn')?.addEventListener('click', closePnlModal);

      document.getElementById('btn-open-map')?.addEventListener('click', openMapModal);
      document.getElementById('map-close-btn')?.addEventListener('click', closeMapModal);
      document.getElementById('map-ok-btn')?.addEventListener('click', closeMapModal);

      document.getElementById('rent-close-btn')?.addEventListener('click', closeRentModal);
      document.getElementById('rent-later-btn')?.addEventListener('click', closeRentModal);
      document.getElementById('rent-collect-btn')?.addEventListener('click', collectPendingRent);
      document.getElementById('hud-collect-all-rent')?.addEventListener('click', () => collectPendingRent());
      document.getElementById('hud-claim-all-missions')?.addEventListener('click', () => claimAllDailyMissions());
      document.getElementById('level-up-claim-btn')?.addEventListener('click', () => claimLevelUpReward());
      document.getElementById('preman-pay-btn')?.addEventListener('click', () => resolvePremanDemand(true));
      document.getElementById('preman-refuse-btn')?.addEventListener('click', () => resolvePremanDemand(false));
      document.getElementById('late-rent-keep-btn')?.addEventListener('click', () => resolveLateRentDecision(true));
      document.getElementById('late-rent-evict-btn')?.addEventListener('click', () => resolveLateRentDecision(false));

      document.getElementById('btn-open-work')?.addEventListener('click', () => workGame.open());
      document.getElementById('work-close-btn')?.addEventListener('click', () => workGame.close());
      document.getElementById('btn-open-security')?.addEventListener('click', openSecurityCard);
      document.getElementById('btn-toggle-hud-metrics')?.addEventListener('click', () => {
        state.hideHudMetrics = !state.hideHudMetrics;
        state.settings.hideHudMetrics = state.hideHudMetrics;
        syncHudMetricsToggle();
        syncHudSafeBounds();
        updateRoomLabels();
        try { localStorage.setItem(localSettingsStorageKey(), JSON.stringify(state.settings)); } catch (_) {}
      });

      document.getElementById('btn-open-menu')?.addEventListener('click', openSettingModal);

      // Menu Utama, Panduan & Setting
      document.getElementById('menu-btn-new')?.addEventListener('click', startNewGame);
      document.getElementById('guest-signin-btn')?.addEventListener('click', () => authenticatePlayer({ provider: 'guest' }));
      document.getElementById('set-logout-btn')?.addEventListener('click', async () => {
        try {
          if (state.account?.provider === 'guest') localStorage.setItem('juragankos_guest_auto_login', '0');
          const response = await fetchWithTimeout(apiEndpoint('/api/auth'), { method: 'DELETE' }, 6000);
          if (!response.ok) {
            const result = await response.json().catch(() => ({}));
            throw new Error(result.error || `HTTP ${response.status}`);
          }
          window.location.reload();
        } catch (err) {
          showToast(`Gagal keluar dari akun: ${err?.message || 'periksa koneksi.'}`, 'error');
        }
      });
      document.getElementById('new-game-name-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        confirmNewGameStart();
      });
      document.getElementById('new-game-name-cancel')?.addEventListener('click', closeNewGameNameModal);
      document.getElementById('menu-btn-continue')?.addEventListener('click', continueSavedGame);
      document.getElementById('menu-btn-guide')?.addEventListener('click', openGuideModal);
      document.getElementById('menu-btn-setting')?.addEventListener('click', openSettingModal);
      document.getElementById('daily-checkin-close')?.addEventListener('click', closeDailyCheckIn);
      document.getElementById('daily-checkin-later')?.addEventListener('click', closeDailyCheckIn);
      document.getElementById('daily-checkin-claim')?.addEventListener('click', handleDailyCheckInAction);
      document.getElementById('guide-close-btn')?.addEventListener('click', closeGuideModal);
      document.getElementById('guide-ok-btn')?.addEventListener('click', closeGuideModal);
      document.getElementById('setting-close-btn')?.addEventListener('click', closeSettingModal);
      document.getElementById('setting-ok-btn')?.addEventListener('click', closeSettingModal);
      document.getElementById('set-audio-toggle')?.addEventListener('click', () => {
        state.settings.audioOn = !state.settings.audioOn;
        applySettings();
        saveGameNow(false);
        if (state.settings.audioOn) audio.cash();
      });
      document.getElementById('set-ambience-toggle')?.addEventListener('click', () => {
        state.settings.ambienceOn = !state.settings.ambienceOn;
        applySettings(false);
        saveGameNow(false);
      });
      document.getElementById('set-autosave-toggle')?.addEventListener('click', () => {
        state.settings.autoSave = !state.settings.autoSave;
        applySettings();
        saveGameNow(false);
      });
      document.getElementById('set-light-select')?.addEventListener('change', (e) => {
        state.settings.lightingMode = e.target.value || 'auto';
        applySettings();
        saveGameNow(false);
      });
      document.getElementById('set-roof-select')?.addEventListener('change', (e) => {
        state.settings.roofMode = e.target.value || 'auto';
        applySettings();
        saveGameNow(false);
      });
      document.getElementById('set-gfx-select')?.addEventListener('change', (e) => {
        state.settings.graphicsQuality = e.target.value || 'med';
        applySettings();
        saveGameNow(false);
      });
      document.getElementById('set-save-now-btn')?.addEventListener('click', () => saveGameNow(true));
      document.getElementById('set-ad-privacy-btn')?.addEventListener('click', () => {
        window.JKAdMob?.showPrivacyOptions?.().catch((err) => showToast(err?.message || 'Pilihan privasi belum tersedia.', 'error'));
      });
      document.getElementById('set-delete-save-btn')?.addEventListener('click', deleteSaveNow);

      // Sinkronisasi area aman HUD saat ukuran layar/bar berubah
      window.addEventListener('resize', syncHudSafeBounds);
      window.visualViewport?.addEventListener('resize', syncHudSafeBounds);
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => syncHudSafeBounds());
        const ht = document.getElementById('hud-top');
        const hb = document.getElementById('hud-bottom');
        const debtSummaryHud = document.getElementById('hud-debt-summary');
        const collectAllRentHud = document.getElementById('hud-collect-all-rent');
        const missionHud = document.getElementById('hud-missions-panel');
        if (ht) ro.observe(ht);
        if (hb) ro.observe(hb);
        if (debtSummaryHud) ro.observe(debtSummaryHud);
        if (collectAllRentHud) ro.observe(collectAllRentHud);
        if (missionHud) ro.observe(missionHud);
        const claimAllMissionsHud = document.getElementById('hud-claim-all-missions');
        if (claimAllMissionsHud) ro.observe(claimAllMissionsHud);
      }

      // Raycasting klik & tap bersih (mengabaikan drag pan & saat Menu Utama aktif)
      canvas.addEventListener('pointerdown', (e) => { pointerDownPos = { x: e.clientX, y: e.clientY }; });
      canvas.addEventListener('pointerup', (e) => {
        if (state.menuOpen) return;
        if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 8) return;
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const npcHits = raycaster.intersectObjects(clickables, false);
        if (npcHits.length > 0 && npcHits[0].object.userData.npc) {
          showNpcCard(npcHits[0].object.userData.npc);
          return;
        }
        const securityHits = raycaster.intersectObjects(securityPostClickables, false);
        if (securityHits.length > 0 && securityHits[0].object.userData.securityPost) {
          openSecurityCard();
          return;
        }
        const blkHits = raycaster.intersectObjects(blockClickables, false);
        if (blkHits.length > 0 && blkHits[0].object.userData.blockId) {
          focusBlock(blkHits[0].object.userData.blockId, true);
          return;
        }
        const kavHits = raycaster.intersectObjects(kavlingClickables, false);
        if (kavHits.length > 0 && kavHits[0].object.userData.plotId) {
          focusPlot(kavHits[0].object.userData.plotId, true);
          return;
        }
      });

      window.addEventListener('keydown', (e) => {
        if (state.workModalOpen && workGame.running) {
          if (workGame.activeType === 'build' && e.code === 'Space') { e.preventDefault(); workGame.hitNail(); return; }
          if (workGame.activeType === 'trade' && (e.code === 'ArrowUp' || e.code === 'KeyW')) { e.preventDefault(); workGame.pickTrade('up'); return; }
          if (workGame.activeType === 'trade' && (e.code === 'ArrowDown' || e.code === 'KeyS')) { e.preventDefault(); workGame.pickTrade('down'); return; }
        }
        keys[e.code] = true;
      });
      window.addEventListener('keyup', (e) => { keys[e.code] = false; });
    }
