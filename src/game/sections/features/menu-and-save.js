    /* =====================================================================
     * 18. MENU UTAMA, PANDUAN, SETTING, & SAVE / LOAD BERBASIS AKUN
     * ===================================================================== */
    function safeIpKey(ip) {
      return String(ip || '127.0.0.1').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    }
    function localSaveStorageKey(ip = state.clientIp) {
      return `juragankos_save_${safeIpKey(ip)}`;
    }
    function localSaveBackupStorageKey(ip = state.clientIp) {
      return `juragankos_save_backup_${safeIpKey(ip)}`;
    }
    function readLocalSaveSafely(key) {
      if (!key) return null;
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || 'null');
        return parsed && typeof parsed === 'object' && parsed.economy && typeof parsed.economy === 'object'
          ? parsed
          : null;
      } catch (err) {
        console.warn('Cadangan save lokal tidak dapat dibaca:', key, err);
        return null;
      }
    }
    function writeLocalSaveSafely(key, payload) {
      if (!key || !payload || typeof payload !== 'object') return false;
      try {
        localStorage.setItem(key, JSON.stringify(payload));
        return true;
      } catch (err) {
        try {
          const compact = compactSaveForStorage(payload, { dropRecoveryBackup: true, maxChatsMessages: 30 });
          if (compact) {
            localStorage.setItem(key, JSON.stringify(compact));
            return true;
          }
        } catch (compactErr) {
          console.warn('Cadangan save lokal ringkas juga gagal ditulis.', compactErr);
        }
        console.warn('Cadangan save lokal tidak dapat ditulis.', err);
        return false;
      }
    }
    function localSettingsStorageKey(ip = state.clientIp) {
      return `juragankos_settings_${safeIpKey(ip)}`;
    }
    function getGuestDeviceToken(create = true) {
      try {
        let token = localStorage.getItem('juragankos_guest_device_token');
        if (!token && create) {
          token = globalThis.crypto?.randomUUID?.()
            || `guest-${Date.now()}-${Array.from({ length: 5 }, () => Math.random().toString(36).slice(2, 10)).join('')}`;
          localStorage.setItem('juragankos_guest_device_token', token);
        }
        return token;
      } catch (err) {
        console.warn('Identitas Guest perangkat tidak dapat disimpan.', err);
        return null;
      }
    }
    function fmtSavedTime(iso) {
      if (!iso) return 'Belum ada';
      try {
        const d = new Date(iso);
        return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      } catch (_) { return String(iso).slice(0, 16); }
    }

    async function fetchWithTimeout(url, opts = {}, ms = 2500) {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), ms);
      try {
        return await fetch(url, { credentials: 'include', ...opts, signal: ctrl.signal });
      } finally {
        clearTimeout(tid);
      }
    }

    function showAuthError(message, status = '') {
      const error = document.getElementById('auth-error');
      const statusEl = document.getElementById('auth-status');
      if (error) {
        error.textContent = message;
        error.classList.remove('hidden');
      }
      if (statusEl) {
        statusEl.textContent = status;
        statusEl.classList.toggle('hidden', !status);
      }
    }

    function setAuthBusy(busy, message = '') {
      const guestButton = document.getElementById('guest-signin-btn');
      if (guestButton) {
        guestButton.disabled = busy;
        guestButton.textContent = busy ? 'Menghubungkan akun...' : 'Masuk sebagai Guest';
      }
      showAuthError('', busy ? message : '');
      document.getElementById('auth-error')?.classList.add('hidden');
    }

    let googleSignInReady = false;
    let googleSignInSetupPromise = null;
    let googleSignInIdentity = null;
    const googleSignInButtonOptions = {
      theme: 'filled_blue',
      size: 'large',
      shape: 'pill',
      text: 'continue_with',
      width: 280
    };

    async function waitForGoogleIdentity() {
      for (let attempt = 0; attempt < 50; attempt++) {
        if (window.google?.accounts?.id) return window.google.accounts.id;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      throw new Error('Layanan Google belum termuat. Muat ulang halaman atau gunakan Guest.');
    }

    function showGoogleSignInUnavailable(err) {
      const placeholder = document.getElementById('google-signin-placeholder');
      if (placeholder) {
        placeholder.textContent = 'Login Google belum tersedia';
        placeholder.title = err?.message || 'Server akun belum tersambung.';
      }
      showAuthError(err?.message || 'Login Google gagal disiapkan.');
    }

    function startGoogleSignInSetup() {
      configureGoogleSignIn().catch(showGoogleSignInUnavailable);
    }

    function configureGoogleSignIn(onReady = null) {
      if (googleSignInReady) {
        renderGoogleLinkButton();
        onReady?.();
        return Promise.resolve();
      }
      if (!googleSignInSetupPromise) {
        googleSignInSetupPromise = initializeGoogleSignIn(onReady)
          .then(() => { googleSignInReady = true; })
          .finally(() => { googleSignInSetupPromise = null; });
      }
      return googleSignInSetupPromise;
    }

    function renderGoogleLinkButton() {
      const linkButton = document.getElementById('set-google-link-button');
      if (linkButton && state.account?.provider === 'guest' && googleSignInIdentity) {
        googleSignInIdentity.renderButton(linkButton, googleSignInButtonOptions);
      }
    }

    async function initializeGoogleSignIn(onReady) {
      const response = await fetchWithTimeout(apiEndpoint('/api/auth?mode=config'), { cache: 'no-store' }, 15000);
      const config = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(`API akun tidak tersedia (HTTP ${response.status}). Jalankan app melalui Vercel Functions.`);
      }
      if (!config.authConfigured) {
        throw new Error(config.error || 'Server akun belum dikonfigurasi. Periksa environment variables Vercel.');
      }
      if (!config.googleClientId) {
        throw new Error('Google OAuth belum dikonfigurasi; Anda masih bisa masuk sebagai Guest.');
      }
      const identity = await waitForGoogleIdentity();
      document.getElementById('google-signin-button')?.replaceChildren();
      document.getElementById('set-google-link-button')?.replaceChildren();
      identity.initialize({
        client_id: config.googleClientId,
        callback: (result) => {
          if (!result.credential) {
            showAuthError('Google tidak mengembalikan kredensial akun.');
            return;
          }
          authenticatePlayer({ provider: 'google', credential: result.credential, linkGuestAccount: state.account?.provider === 'guest' });
        }
      });
      identity.renderButton(document.getElementById('google-signin-button'), googleSignInButtonOptions);
      googleSignInIdentity = identity;
      renderGoogleLinkButton();
      onReady?.();
    }

    async function completePlayerAuthentication(player) {
      if (!player || !player.id) throw new Error('Server mengembalikan profil player yang tidak valid.');
      state.account = {
        id: player.id,
        name: player.name || (player.provider === 'google' ? 'Akun Google' : 'Guest'),
        provider: player.provider
      };
      state.clientIp = state.account.id;
      state.saveSource = 'database';
      state.cachedSaveData = player.save || null;
      state.lastSavedAt = player.savedAt || player.save?.savedAt || null;
      state.cachedSaveNeedsSync = false;

      let legacyIp = null;
      if (player.provider === 'guest') {
        try { legacyIp = localStorage.getItem('juragankos_last_ip'); }
        catch (err) { console.warn('Identitas save lokal lama tidak dapat dibaca.', err); }
      }
      const legacySaveKey = legacyIp ? `juragankos_save_${safeIpKey(legacyIp)}` : null;
      for (const key of [localSaveStorageKey(), legacySaveKey].filter(Boolean)) {
        const localSave = readLocalSaveSafely(key);
        if (!localSave) continue;
        if (shouldPreferIncomingSave(localSave, state.cachedSaveData)) {
          state.cachedSaveData = localSave;
          state.lastSavedAt = localSave.savedAt || null;
          state.cachedSaveNeedsSync = true;
        }
      }
      if (!state.cachedSaveData) {
        const backupSave = readLocalSaveSafely(localSaveBackupStorageKey());
        if (backupSave) {
          state.cachedSaveData = backupSave;
          state.lastSavedAt = backupSave.savedAt || null;
          state.cachedSaveNeedsSync = true;
        }
      }
      try {
        const legacySettingsKey = legacyIp ? `juragankos_settings_${safeIpKey(legacyIp)}` : null;
        const rawSettings = localStorage.getItem(localSettingsStorageKey()) || (legacySettingsKey ? localStorage.getItem(legacySettingsKey) : null);
        if (rawSettings) Object.assign(state.settings, JSON.parse(rawSettings));
      } catch (err) {
        console.warn('Pengaturan lokal tidak dapat dibaca.', err);
      }
      if (state.cachedSaveData?.settings) Object.assign(state.settings, state.cachedSaveData.settings);
      migrateSettings();
      applySettings(false);
      refreshMenuSaveUI();
      document.getElementById('auth-screen')?.classList.add('hidden');
      if (player.accountLinked) {
        try { localStorage.setItem('juragankos_guest_auto_login', '0'); } catch (_) {}
        if (player.googleBonusGranted && player.save?.economy) {
          state.gold = Math.max(0, Math.floor(Number(player.save.economy.gold) || 0));
          updateHUD();
          showToast('Akun Guest tersambung ke Google. Riwayat save tetap tersimpan; bonus 5 Emas masuk.', 'success');
        } else {
          showToast('Akun Guest berhasil ditautkan ke Google. Save dan riwayat tetap terbawa.', 'success');
        }
        closeSettingModal();
        if (!state.hasSessionStarted) openMainMenu();
        else scheduleAutoSave();
      } else {
        openMainMenu();
        if (player.isNewAccount && player.provider === 'google') {
          showToast('Akun Google berhasil dibuat. Bonus 5 Emas diberikan saat save pertama.', 'success');
        }
      }
      if (player.provider === 'guest') configureGoogleSignIn().catch((err) => console.warn('Tombol tautkan Google belum siap.', err));
    }

    async function authenticatePlayer(credentials) {
      setAuthBusy(true, 'Menghubungkan ke server akun...');
      const guestButton = document.getElementById('guest-signin-btn');
      if (guestButton) guestButton.disabled = true;
      try {
        const requestBody = { ...credentials };
        if (credentials.provider === 'guest') {
          requestBody.guestToken = credentials.guestToken || getGuestDeviceToken(true);
          localStorage.setItem('juragankos_guest_auto_login', '1');
        } else if (credentials.provider === 'google' && (credentials.linkGuestAccount || state.account?.provider === 'guest')) {
          requestBody.linkGuestAccount = true;
          requestBody.guestSave = state.hasSessionStarted ? buildSaveData() : state.cachedSaveData;
        }
        const response = await fetchWithTimeout(apiEndpoint('/api/auth'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody)
        }, 15000);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || `Login gagal (HTTP ${response.status}).`);
        await completePlayerAuthentication(result.player);
      } catch (err) {
        showAuthError(err?.message || 'Login gagal. Periksa koneksi dan coba lagi.');
      } finally {
        if (guestButton) {
          guestButton.disabled = false;
          guestButton.textContent = 'Masuk sebagai Guest';
        }
        document.getElementById('auth-status')?.classList.add('hidden');
      }
    }

    async function detectClientIpAndLoadMeta() {
      let response;
      try {
        response = await fetchWithTimeout(apiEndpoint('/api/auth?mode=me'), { cache: 'no-store' }, 15000);
      } catch (err) {
        showAuthError(`Tidak dapat menghubungi server akun: ${err?.message || 'periksa koneksi.'}`);
        return false;
      }
      if (response.status === 401) {
        let guestToken = null;
        let guestAutoLogin = false;
        try {
          guestToken = getGuestDeviceToken(false);
          guestAutoLogin = localStorage.getItem('juragankos_guest_auto_login') === '1';
        } catch (_) {}
        if (guestToken && guestAutoLogin) {
          await authenticatePlayer({ provider: 'guest', guestToken });
          return Boolean(state.account);
        }
        return false;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        showAuthError(result.error || `Gagal memuat akun (HTTP ${response.status}).`);
        return false;
      }
      await completePlayerAuthentication(result.player);
      return true;
    }

    function migrateSettings() {
      state.settings.defaultSpeed = 10;
      state.settings.speedPresetVersion = 3;
      if (state.settings.gfxPresetVersion !== 2) {
        state.settings.graphicsQuality = 'ultra';
        state.settings.gfxPresetVersion = 2;
      }
      state.settings.ambienceOn = state.settings.ambienceOn !== false;
      delete state.settings.musicOn;
    }

    function applyGraphicsQuality(q) {
      const level = q || state.settings.graphicsQuality || 'ultra';
      const maxTextureSize = renderer.capabilities?.maxTextureSize || 2048;
      const maxAniso = Math.min(isCompactDevice() ? 8 : 16, renderer.capabilities?.getMaxAnisotropy?.() || 4);
      const targetShadowSize = (level === 'low' || level === 'med')
        ? 1024
        : Math.min(maxTextureSize, 2048);
      const targetPixelRatio = getTargetPixelRatio(level);
      _adaptiveGfx.currentDpr = targetPixelRatio;
      _adaptiveGfx.cooldown = 3.0;
      const pixelRatioChanged = Math.abs(renderer.getPixelRatio() - targetPixelRatio) > 0.001;
      if (pixelRatioChanged) renderer.setPixelRatio(targetPixelRatio);
      if (sunLight.shadow.mapSize.x !== targetShadowSize || sunLight.shadow.mapSize.y !== targetShadowSize) {
        sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
      renderer.shadowMap.needsUpdate = true;
      const targetAniso = level === 'low' ? Math.min(2, maxAniso) : level === 'med' ? Math.min(4, maxAniso) : maxAniso;
      if (typeof ULTRA_TEX_LIST !== 'undefined') {
        for (const tex of ULTRA_TEX_LIST) {
          if (tex && tex.anisotropy !== targetAniso) {
            tex.anisotropy = targetAniso;
            tex.needsUpdate = true;
          }
        }
      }
      const canvasSize = renderer.getSize(new THREE.Vector2());
      if (pixelRatioChanged || canvasSize.x !== window.innerWidth || canvasSize.y !== window.innerHeight) {
        renderer.setSize(window.innerWidth, window.innerHeight);
      }
    }

    function syncRoofEyeButton() {
      const button = document.getElementById('btn-roof-mode');
      const label = document.getElementById('lbl-roof-mode');
      const showingAll = Boolean(state.showAllRoomHud);
      if (label) label.textContent = showingAll ? '✓ Semua Kamar' : '👁️ Semua Kamar';
      if (!button) return;
      button.setAttribute('aria-pressed', String(showingAll));
      button.title = showingAll
        ? 'Menampilkan status HUD semua kamar (Blok A–E); klik untuk kembali ke blok terpilih'
        : 'Tampilkan status HUD semua kamar (Blok A–E) tanpa klik blok satu per satu';
      button.classList.toggle('bg-emerald-500/30', showingAll);
      button.classList.toggle('border', showingAll);
      button.classList.toggle('border-emerald-400/50', showingAll);
      button.classList.toggle('text-white', showingAll);
      button.classList.toggle('text-indigo-100', !showingAll);
    }

    function syncHudMetricsToggle() {
      const hidden = Boolean(state.hideHudMetrics);
      const topEl = document.getElementById('hud-top');
      const metricsEl = document.getElementById('hud-metrics');
      const button = document.getElementById('btn-toggle-hud-metrics');
      const icon = document.getElementById('lbl-hud-metrics-toggle');
      if (topEl) topEl.classList.toggle('metrics-hidden', hidden);
      if (metricsEl) metricsEl.classList.toggle('hidden', hidden);
      if (icon) icon.textContent = hidden ? '▾' : '▴';
      if (button) {
        button.setAttribute('aria-expanded', String(!hidden));
        button.title = hidden
          ? 'Tampilkan HUD Emas sampai Map Kota'
          : 'Sembunyikan HUD Emas sampai Map Kota';
      }
    }

    function applySettings(applySpeedAndLight = true) {
      const s = state.settings;
      state.audioOn = Boolean(s.audioOn);
      s.ambienceOn = s.ambienceOn !== false;
      const aIcon = document.getElementById('lbl-audio-icon');
      if (aIcon) aIcon.textContent = state.audioOn ? '🔊' : '🔇';
      const aBtn = document.getElementById('set-audio-toggle');
      if (aBtn) {
        aBtn.textContent = s.audioOn ? 'ON' : 'OFF';
        const label = aBtn.parentElement?.querySelector('span');
        if (label) label.textContent = 'Musik & Efek Suara';
        aBtn.className = `game-btn px-3 py-1 rounded-xl font-extrabold text-[11px] ${s.audioOn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-200'}`;
      }
      const ambienceIcon = document.getElementById('lbl-ambience-icon');
      if (ambienceIcon) ambienceIcon.textContent = s.ambienceOn ? '🌿' : '🔕';
      const ambienceBtn = document.getElementById('set-ambience-toggle');
      if (ambienceBtn) {
        ambienceBtn.textContent = s.ambienceOn ? 'ON' : 'OFF';
        ambienceBtn.className = `game-btn px-3 py-1 rounded-xl font-extrabold text-[11px] ${s.ambienceOn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-200'}`;
      }
      const ambienceHudBtn = document.getElementById('btn-ambience');
      if (ambienceHudBtn) {
        ambienceHudBtn.classList.toggle('text-emerald-200', s.ambienceOn);
        ambienceHudBtn.classList.toggle('text-slate-500', !s.ambienceOn);
      }
      if (state.hasSessionStarted) {
        if (s.ambienceOn) ambience.start();
        else ambience.stop();
        if (s.audioOn) audio.startMusic();
        else audio.stopMusic();
      }
      const asBtn = document.getElementById('set-autosave-toggle');
      if (asBtn) {
        asBtn.textContent = s.autoSave ? 'ON' : 'OFF';
        asBtn.className = `game-btn px-3 py-1 rounded-xl font-extrabold text-[11px] ${s.autoSave ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-200'}`;
      }

      const lSel = document.getElementById('set-light-select');
      if (lSel) lSel.value = s.lightingMode || 'auto';
      const rSel = document.getElementById('set-roof-select');
      if (rSel) rSel.value = s.roofMode || 'auto';
      const gSel = document.getElementById('set-gfx-select');
      if (gSel) gSel.value = s.graphicsQuality || 'ultra';

      state.roofMode = s.roofMode || 'auto';
      state.showAllRoomHud = Boolean(s.showAllRoomHud);
      state.hideHudMetrics = Boolean(s.hideHudMetrics);
      if (state.roofMode !== 'hide') state.roofModeBeforeEye = state.roofMode;
      syncRoofEyeButton();
      syncHudMetricsToggle();
      syncHudSafeBounds();

      if (applySpeedAndLight) {
        setSpeed(10);
        state.lightingMode = s.lightingMode || 'auto';
        const map = { pagi: 7.0, siang: 12.2, sore: 17.4, malam: 21.2 };
        const target = map[state.lightingMode] ?? (getDayMinutes(state.gameMinutes) / 60);
        const rawDiff = ((target - state.lightingTime) % 24 + 24) % 24;
        const delta = rawDiff <= 15 ? rawDiff : rawDiff - 24;
        state.lightingTransition = { from: state.lightingTime, delta, elapsed: 0, duration: 2.2 };
      }
      applyGraphicsQuality(s.graphicsQuality);
      try { localStorage.setItem(localSettingsStorageKey(), JSON.stringify(s)); } catch (_) {}
      refreshMenuSaveUI();
    }

    function buildSaveData() {
      const offlineAnchor = hiddenClockStartedAt || menuPauseStartedAt;
      const offlineSpeed = hiddenClockStartedAt ? hiddenClockSpeed : menuPauseSpeed;
      const saveRooms = state.rooms.map((rm) => ({
        label: rm.label,
        upgrades: { ...rm.upgrades },
        rentPrice: rm.rentPrice,
        cohabitBaseRent: Math.max(0, Math.round(Number(rm.cohabitBaseRent) || 0)),
        cohabitSurcharge: Math.max(0, Math.round(Number(rm.cohabitSurcharge) || 0)),
        motoSlotIdx: rm.motoSlotIdx,
        motoColor: rm.parkedMoto ? (rm.parkedMoto.userData?.colorHex || 0xdc2626) : null,
        guestCooldownUntilSec: rm.guestCooldownUntilSec || 0,
        trashCooldownUntilSec: rm.trashCooldownUntilSec || 0,
        cleaningActive: Boolean(rm.cleaningActive),
        motorTheftPending: Boolean(rm.motorTheftPending),
        motorTheftCompensation: Math.max(0, Number(rm.motorTheftCompensation) || 0),
        bankSeized: Boolean(rm.bankSeized),
        seizedValue: Math.max(0, Number(rm.seizedValue) || 0),
        trashCount: rm.trashPiles.length,
        tenant: rm.tenant ? {
          chatId: rm.tenant.id,
          name: rm.tenant.name,
          gender: rm.tenant.gender,
          hijab: rm.tenant.hijab,
          shirt: rm.tenant.shirt,
          skin: rm.tenant.skin,
          job: rm.tenant.job,
          habitId: rm.tenant.habit?.id || 'tenang',
          mood: rm.tenant.mood || 90,
          satisfaction: Number.isFinite(Number(rm.tenant.satisfaction)) ? Number(rm.tenant.satisfaction) : 92,
          lastSatisfactionDay: Number.isFinite(Number(rm.tenant.lastSatisfactionDay)) ? Number(rm.tenant.lastSatisfactionDay) : state.day,
          nextRentBillDay: Number.isFinite(Number(rm.tenant.nextRentBillDay)) ? Math.max(state.day + 1, Number(rm.tenant.nextRentBillDay)) : state.day + RENT_BILL_INTERVAL_DAYS,
          rentDayIndex: Math.max(0, Math.min(DAYS_PER_MONTH - 1, Math.floor(Number(rm.tenant.rentDayIndex) || 0))),
          dayOff: rm.tenant.dayOff ?? 6,
          lastChoreDay: rm.tenant.lastChoreDay ?? -99,
          choreCooldownUntil: rm.tenant.choreCooldownUntil || 0,
          rentArrears: Math.max(0, Number(rm.tenant.rentArrears) || 0),
          rentArrearsCount: Math.max(0, Math.floor(Number(rm.tenant.rentArrearsCount) || 0)),
          rentDecisionPending: Boolean(rm.tenant.rentDecisionPending),
          lastArrearsDay: Math.max(0, Number(rm.tenant.lastArrearsDay) || 0)
        } : null,
        coTenant: rm.coTenant ? {
          chatId: rm.coTenant.id,
          name: rm.coTenant.name,
          gender: rm.coTenant.gender,
          hijab: rm.coTenant.hijab,
          shirt: rm.coTenant.shirt,
          skin: rm.coTenant.skin,
          job: rm.coTenant.job,
          habitId: rm.coTenant.habit?.id || 'tenang',
          mood: rm.coTenant.mood || 90,
          satisfaction: Number.isFinite(Number(rm.coTenant.satisfaction)) ? Number(rm.coTenant.satisfaction) : 92,
          lastSatisfactionDay: Number.isFinite(Number(rm.coTenant.lastSatisfactionDay)) ? Number(rm.coTenant.lastSatisfactionDay) : state.day,
          nextRentBillDay: Number.isFinite(Number(rm.coTenant.nextRentBillDay)) ? Math.max(state.day + 1, Number(rm.coTenant.nextRentBillDay)) : state.day + RENT_BILL_INTERVAL_DAYS,
          rentDayIndex: Math.max(0, Math.min(DAYS_PER_MONTH - 1, Math.floor(Number(rm.coTenant.rentDayIndex) || 0))),
          dayOff: rm.coTenant.dayOff ?? 6,
          lastChoreDay: rm.coTenant.lastChoreDay ?? -99,
          choreCooldownUntil: rm.coTenant.choreCooldownUntil || 0,
          rentArrears: Math.max(0, Number(rm.coTenant.rentArrears) || 0),
          rentArrearsCount: Math.max(0, Math.floor(Number(rm.coTenant.rentArrearsCount) || 0)),
          rentDecisionPending: Boolean(rm.coTenant.rentDecisionPending),
          lastArrearsDay: Math.max(0, Number(rm.coTenant.lastArrearsDay) || 0),
          isCohabitant: true
        } : null
      }));

      const changedPlots = state.kavlingPlots
        .filter((p) => p.status !== 'owned_npc' || p.mergedInto || p.urgentSale || p.ownerChanged)
        .map((p) => ({
          num: p.num,
          status: p.status === 'building' ? 'built' : p.status,
          ownerName: p.ownerName,
          ownerChanged: Boolean(p.ownerChanged),
          urgentSale: Boolean(p.urgentSale),
          urgentExpiresDay: Number(p.urgentExpiresDay) || 0,
          askingPrice: p.askingPrice,
          minPrice: p.minPrice,
          marketPrice: p.marketPrice,
          lastOwnerMsg: p.lastOwnerMsg,
          builtType: p.builtType,
          staffHired: Boolean(p.staffHired),
          x: p.x, z: p.z, rot: p.rot,
          spanW: p.spanW, spanD: p.spanD,
          mergedNums: (p.mergedIds || []).map((id) => state.kavlingPlots.find((x) => x.id === id)?.num).filter(Boolean),
          mergedIntoNum: p.mergedInto ? (state.kavlingPlots.find((x) => x.id === p.mergedInto)?.num || null) : null
        }));

      return {
        version: 2,
        ip: state.account?.id || '',
        kosName: state.kosName,
        dailyCheckIn: {
          lastDate: state.dailyCheckIn.lastDate,
          day: state.dailyCheckIn.day
        },
        progression: {
          xp: state.progression.xp,
          rewardedLevel: state.progression.rewardedLevel,
          missionDay: state.progression.missionDay,
          boardVersion: state.progression.boardVersion,
          missions: state.progression.missions.map((item) => ({ ...item }))
        },
        randomEvents: {
          wedding: { ...state.randomEvents.wedding },
          romance: { ...state.randomEvents.romance },
          preman: { ...state.randomEvents.preman },
          trashPickup: { ...state.randomEvents.trashPickup },
          usedRomanceTenantIds: [...state.randomEvents.usedRomanceTenantIds]
        },
        savedAt: new Date(offlineAnchor || Date.now()).toISOString(),
        offlineSince: offlineAnchor ? new Date(offlineAnchor).toISOString() : null,
        settings: { ...state.settings },
        accountHistory: Array.isArray(state.cachedSaveData?.accountHistory) ? state.cachedSaveData.accountHistory.slice(-10) : [],
        economy: {
          money: state.money,
          reputation: state.reputation,
          liabilityAssetRating: state.liabilityAssetRating,
          gold: state.gold,
          goldMarket: { ...state.goldMarket },
          welcomeGoldGranted: state.welcomeGoldGranted,
          speedBoosts: [...state.speedBoosts],
          totalIncome: state.totalIncome,
          totalExpense: state.totalExpense,
          monthlyRev: state.monthlyRev,
          monthlyTaxableRevenue: state.monthlyTaxableRevenue,
          taxDue: state.taxDue,
          monthlyWorkRev: state.monthlyWorkRev,
          monthlyOpex: state.monthlyOpex,
          monthlyCapex: state.monthlyCapex,
          monthlyDetails: sanitizePnlDetails(state.monthlyDetails),
          lastRentBillDay: state.lastRentBillDay,
        pendingRentBills: state.pendingRentBills,
          pnlHistory: state.pnlHistory,
          transactions: state.transactions.slice(0, 40),
          cashHistory: state.cashHistory.slice(-24)
        },
        time: {
          day: state.day,
          month: state.month,
          dayOfMonth: state.dayOfMonth,
          gameMinutes: state.gameMinutes,
          simSeconds: state.simSeconds,
          gameRunId: state.gameRunId,
          pendingMonthlyAdKey: state.pendingMonthlyAdKey,
          timeSpeed: offlineAnchor ? offlineSpeed : (state.timeSpeed || state.settings.defaultSpeed || 10),
          weather: {
            raining: state.weather.raining,
            intensity: state.weather.intensity,
            rainType: state.weather.rainType,
            rainStrength: state.weather.rainStrength,
            nextChangeAt: state.weather.nextChangeAt,
            rainEndsAt: state.weather.rainEndsAt
          },
          lightingMode: state.lightingMode,
          lightingTime: state.lightingTime,
          nextApplicantSec: state.nextApplicantSec,
          lastGroupMessageDay: state.lastGroupMessageDay,
          nextGuestSec: state.nextGuestSec,
          nextTrashSec: state.nextTrashSec,
          nextFoodDeliverySec: state.nextFoodDeliverySec,
          nextTheftSec: state.nextTheftSec
        },
        security: {
          securityLevel: state.securityLevel,
          securityHired: state.securityHired,
          securityName: state.securityNpc?.name || null,
          portalLevel: state.portalLevel,
          theftCount: state.theftCount,
          theftPreventedCount: state.theftPreventedCount
        },
        blocks: state.blocks.map((b) => {
          const roomCount = getBlockRoomCount(b);
          const totalRoomCount = Math.min(MAX_ROOMS_PER_BLOCK, roomCount + (b.building ? b.buildRoomCount : 0));
          return {
            id: b.id,
            built: totalRoomCount > 0,
            roomCount,
            building: Boolean(b.building),
            buildRoomCount: b.building ? b.buildRoomCount : 0,
            buildLeft: b.building ? Math.max(0, b.buildLeft) : 0,
            buildSpeedMultiplier: b.building ? (b.buildSpeedMultiplier || 1) : 1,
            trashCenterPurchased: Boolean(b.trashCenterPurchased || b.trashCenter),
            trashCenterLevel: getTrashCenterLevel(b),
            trashCenterCount: Math.max(0, Math.floor(Number(b.trashCenterCount) || 0)),
            trashCenterFull: Boolean(b.trashCenterFull),
            trashCenterNextFullDay: Math.max(0, Math.floor(Number(b.trashCenterNextFullDay) || 0)),
            trashCenterLastComplaintDay: Math.max(0, Math.floor(Number(b.trashCenterLastComplaintDay) || 0))
          };
        }),
        rooms: saveRooms,
        loans: {
          lastProcessedDay: state.loans.lastProcessedDay,
          contracts: state.loans.contracts.map((loan) => ({ ...loan, remindersSent: [...(loan.remindersSent || [])] }))
        },
        kavlingPlots: changedPlots,
        activePromos: state.activePromos,
        applicants: state.applicants.map((a) => ({
          name: a.name, gender: a.gender, hijab: a.hijab, shirt: a.shirt, skin: a.skin,
          job: a.job, bio: a.bio, habitId: a.habit?.id || 'tenang', budget: a.budget,
          motoColor: a.motoColor, time: a.time
        })),
        applicantsUnread: Math.max(0, Math.floor(Number(state.applicantsUnread) || 0)),
        chats: sortConversationsByLatest(normalizeConversationHistory(state.chats)).map((c) => ({
          id: c.id, contactId: c.contactId || c.id, category: getConversationCategory(c),
          name: c.name, isGroup: Boolean(c.isGroup), unread: c.unread || 0, avatar: c.avatar || '',
          priority: Boolean(c.priority),
          supportLaterSent: Boolean(c.supportLaterSent),
          developerMessageRead: Boolean(c.developerMessageRead),
          supportReplyPending: Boolean(c.supportReplyPending),
          supportReplySent: Boolean(c.supportReplySent),
          supportReplyDueAt: Number(c.supportReplyDueAt) || 0,
          messages: c.messages || []
        }))
      };
    }

    function scheduleAutoSave() {
      if (!state.hasSessionStarted || !state.settings.autoSave) return;
      if (state.saveDebounceId) clearTimeout(state.saveDebounceId);
      state.saveDebounceId = setTimeout(() => {
        state.saveDebounceId = null;
        saveGameNow(false);
      }, 1200);
    }

    const enqueueSaveOperation = createSerialOperationQueue();
    let saveRequestVersion = 0;

    function isTransientSaveError(err) {
      const name = String(err?.name || '').toLowerCase();
      const msg = String(err?.message || '').toLowerCase();
      return name === 'aborterror'
        || msg.includes('aborted')
        || msg.includes('timeout')
        || msg.includes('connection terminated')
        || msg.includes('failed to fetch')
        || msg.includes('networkerror')
        || msg.includes('sempat terputus')
        || msg.includes('http 502')
        || msg.includes('http 503')
        || msg.includes('http 504');
    }

    function formatSaveErrorMessage(err) {
      if (isTransientSaveError(err)) {
        return 'Koneksi ke server terputus / timeout. Progres aman tersimpan lokal dan akan dicoba lagi.';
      }
      return err?.message || 'periksa koneksi dan konfigurasi server.';
    }

    function saveGameNow(showFeedback = true) {
      if (!state.account) {
        if (showFeedback) showToast('Masuk ke akun untuk menyimpan progres ke database.', 'warn');
        return Promise.resolve(false);
      }
      const accountId = state.account.id;
      const requestVersion = ++saveRequestVersion;
      state.cachedSaveNeedsSync = true;
      return enqueueSaveOperation(async () => {
        if (state.account?.id !== accountId) return false;
        const payload = buildSaveData();
        const storageKey = localSaveStorageKey();
        const backupKey = localSaveBackupStorageKey();
        const existingLocal = readLocalSaveSafely(storageKey);
        const allowForceReplace = Boolean(state.forceNextSaveReplace);
        if (!allowForceReplace && existingLocal && isSuspiciousProgressReset(payload, existingLocal)) {
          console.warn('Menahan penyimpanan lokal/server karena progres tampak mundur/kosong.');
          if (showFeedback) {
            showToast('Save ditahan otomatis untuk melindungi progres sebelumnya.', 'warn');
          }
          return false;
        }
        if (existingLocal && (!isSuspiciousProgressReset(existingLocal, payload) || allowForceReplace)) {
          writeLocalSaveSafely(backupKey, existingLocal);
        }
        if (requestVersion === saveRequestVersion) {
          state.cachedSaveData = payload;
          state.lastSavedAt = payload.savedAt;
        }
        writeLocalSaveSafely(storageKey, payload);

        try {
          let response = null;
          let result = {};
          let lastError = null;
          let uploadPayload = allowForceReplace ? { ...payload, forceReplace: true } : payload;
          let serializedPayload = JSON.stringify(uploadPayload);
          if (serializedPayload.length > 1_650_000) {
            const compacted = compactSaveForStorage(payload, { dropRecoveryBackup: true, maxChatsMessages: 35 });
            if (compacted) {
              uploadPayload = allowForceReplace ? { ...compacted, forceReplace: true } : compacted;
              serializedPayload = JSON.stringify(uploadPayload);
            }
          }
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              response = await fetchWithTimeout(apiEndpoint('/api/save'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: serializedPayload
              }, 20000);
              result = await response.json().catch(() => ({}));
              if (response.status === 409 && result.preservedSave) {
                state.cachedSaveData = result.preservedSave;
                state.lastSavedAt = result.preservedSave.savedAt || state.lastSavedAt;
                state.cachedSaveNeedsSync = false;
                writeLocalSaveSafely(backupKey, result.preservedSave);
                showToast(result.error || 'Progres lama di server dipertahankan agar tidak hilang.', 'warn');
                refreshMenuSaveUI();
                return false;
              }
              if (!response.ok) {
                const httpError = new Error(result.error || ('Save gagal (HTTP ' + response.status + ').'));
                if ([502, 503, 504].includes(response.status) && attempt === 0) {
                  lastError = httpError;
                  await new Promise((resolve) => setTimeout(resolve, 650));
                  continue;
                }
                throw httpError;
              }
              lastError = null;
              break;
            } catch (fetchErr) {
              lastError = fetchErr;
              if (attempt === 0 && isTransientSaveError(fetchErr)) {
                await new Promise((resolve) => setTimeout(resolve, 650));
                continue;
              }
              throw fetchErr;
            }
          }
          if (lastError) throw lastError;
          if (state.account?.id !== accountId) return false;
          if (allowForceReplace) state.forceNextSaveReplace = false;

          if (result.googleBonusGranted) {
            const savedGold = Number(result.save?.economy?.gold);
            state.gold = Number.isFinite(savedGold) ? Math.max(state.gold, savedGold) : state.gold + 5;
            updateHUD();
            showToast('Bonus akun Google: 5 Emas sudah masuk ke KosBank.', 'success');
          }
          if (requestVersion === saveRequestVersion) {
            state.cachedSaveData = result.save || payload;
            state.cachedSaveNeedsSync = false;
            state.lastSavedAt = result.savedAt || state.cachedSaveData.savedAt || payload.savedAt;
            state.cachedSaveData.savedAt = state.lastSavedAt;
            writeLocalSaveSafely(storageKey, state.cachedSaveData);
            state.saveFailureNotified = false;
          }
        } catch (err) {
          console.error('Gagal menyimpan progres ke database.', err);
          if (state.account?.id === accountId && requestVersion === saveRequestVersion) {
            state.cachedSaveNeedsSync = true;
            if (showFeedback || !state.saveFailureNotified) {
              showToast('Gagal menyimpan ke database: ' + formatSaveErrorMessage(err), 'error');
              state.saveFailureNotified = true;
            }
            refreshMenuSaveUI();
          }
          return false;
        }
        refreshMenuSaveUI();
        if (showFeedback && requestVersion === saveRequestVersion) {
          audio.cash();
          showToast('Progres berhasil disimpan ke database akun.', 'success');
        }
        return true;
      });
    }

    async function deleteSaveNow() {
      if (!confirm('Hapus data save akun ini dari database? Progres tersimpan tidak bisa dikembalikan.')) return;
      const accountId = state.account?.id;
      const storageKey = localSaveStorageKey();
      const requestVersion = ++saveRequestVersion;
      return enqueueSaveOperation(async () => {
        if (!accountId || state.account?.id !== accountId) return false;
        try {
          const response = await fetchWithTimeout(apiEndpoint('/api/save'), { method: 'DELETE' }, 15000);
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
          if (state.account?.id !== accountId) return false;
          try {
            localStorage.removeItem(storageKey);
            localStorage.removeItem(localSaveBackupStorageKey());
          } catch (err) { console.warn('Cadangan save lokal tidak dapat dihapus.', err); }
          if (requestVersion === saveRequestVersion) {
            state.cachedSaveData = null;
            state.lastSavedAt = null;
            state.cachedSaveNeedsSync = false;
          }
          refreshMenuSaveUI();
          showToast('🗑️ Save akun berhasil dihapus.', 'info');
          return true;
        } catch (err) {
          showToast(`Gagal menghapus save: ${err?.message || 'periksa koneksi.'}`, 'error');
          return false;
        }
      });
    }

    function advanceOfflineGameClock(savedAt, speed = 10) {
      const offlineMinutes = getOfflineGameMinuteAdvance(savedAt, Date.now(), speed);
      if (offlineMinutes <= 0) return 0;

      const targetGameMinutes = (Number(state.gameMinutes) || START_MINUTES) + offlineMinutes;
      const offlineRealSeconds = offlineMinutes / Math.max(1, Number(speed) || 10);
      const elapsedDays = getElapsedGameDays(state.day, targetGameMinutes);
      state.simSeconds += offlineMinutes;
      for (const block of state.blocks) {
        if (!block.building) continue;
        block.buildLeft -= offlineRealSeconds;
        if (block.buildLeft <= 0) finishBuildBlock(block);
      }
      for (const plot of state.kavlingPlots) {
        if (plot.status !== 'building') continue;
        plot.buildLeft -= offlineRealSeconds;
        if (plot.buildLeft <= 0) finishUpgradeKavling(plot);
      }
      for (let index = state.activePromos.length - 1; index >= 0; index -= 1) {
        state.activePromos[index].left -= offlineRealSeconds;
        if (state.activePromos[index].left <= 0) state.activePromos.splice(index, 1);
      }
      for (const elapsedDay of elapsedDays) {
        state.gameMinutes = (elapsedDay - 1) * 1440;
        state.day = elapsedDay;
        resetDailyKavlingMood();
        updateGoldMarket(elapsedDay);
        generateDailyRentBills(elapsedDay);
        ensureDailyMissionBoard();
        updateDailyMissionProgress({ notify: false, persist: false, render: false });
        checkMonthRollover(elapsedDay, { showReport: false, silent: true });
        processLoanDay(elapsedDay);
        updateRandomKosEvents();
      }
      state.gameMinutes = targetGameMinutes;
      state.day = getGameDay(targetGameMinutes);
      state.dayOfMonth = ((state.day - 1) % DAYS_PER_MONTH) + 1;
      updateWeddingRentalClock({ persist: false });
      state.lightingTime = getDayMinutes(targetGameMinutes) / 60;
      updateWeather(0);
      updateLighting(state.lightingTime, 0);
      updateHUD();
      updateRoomLabels();
      updateBadge();
      renderPhoneIfOpen();
      return offlineMinutes;
    }

    let hiddenClockStartedAt = 0;
    let hiddenClockSpeed = 10;
    let menuPauseStartedAt = 0;
    let menuPauseSpeed = 10;
    let handlingForegroundResume = false;

    function isBlockingTimePauseModalOpen() {
      const premanModal = document.getElementById('preman-demand-modal');
      const premanOpen = Boolean(premanModal && !premanModal.classList.contains('hidden'))
        || state.randomEvents?.preman?.status === 'offered';
      return Boolean(
        state.menuOpen
        || state.pnlModalOpen
        || state.rentModalOpen
        || state.workModalOpen
        || state.lateRentDecisionModalOpen
        || premanOpen
      );
    }

    function resetNpcStuckTimersAfterResume() {
      const actors = [...(state.npcs || []), ...(state.villagers || [])];
      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i];
        if (!actor) continue;
        actor.stuckTimer = 0;
        actor.leavingStuckTime = 0;
        actor.cleanupStuckTimer = 0;
        actor.pathBlockedTime = 0;
        actor.portalWaitTime = 0;
        const pos = actor.motoGroup?.position || actor.mesh?.position;
        if (actor.lastPos && actor.mesh?.position) {
          actor.lastPos.copy(actor.mesh.position);
        }
        const isVehicleMover = Boolean(actor.motoGroup);
        regenerateMovementToken(actor, {
          kind: isVehicleMover ? 'vehicle' : 'pedestrian',
          actorKey: actor.isFoodCourier ? 'courier' : (isVehicleMover ? 'vehicle' : 'pedestrian'),
          nowSec: movementTokenClockSec,
          pos
        });
      }
      for (const kr of state.kampungRiders || []) {
        kr.tokenBypassUntil = 0;
        regenerateMovementToken(kr, { kind: 'vehicle', actorKey: 'rider', nowSec: movementTokenClockSec, pos: kr.mesh?.position });
      }
      for (const v of state.vehicles || []) {
        v.tokenBypassUntil = 0;
        regenerateMovementToken(v, { kind: 'vehicle', actorKey: 'vehicle', nowSec: movementTokenClockSec, pos: v.mesh?.position });
      }
      if (state.trashTruckMesh?.userData) {
        state.trashTruckMesh.userData.tokenBypassUntil = 0;
        regenerateMovementToken(state.trashTruckMesh.userData, {
          kind: 'vehicle',
          actorKey: 'truck',
          nowSec: movementTokenClockSec,
          pos: state.trashTruckMesh.position
        });
      }
    }

    let _screenWakeLock = null;
    let _screenWakeLockPending = false;

    function shouldKeepScreenAwake() {
      return Boolean(state.hasSessionStarted && !state.menuOpen && !document.hidden);
    }

    async function requestGameScreenWakeLock() {
      if (!shouldKeepScreenAwake()) return false;
      if (_screenWakeLock && !_screenWakeLock.released) return true;
      if (_screenWakeLockPending) return false;
      const wakeLockApi = typeof navigator !== 'undefined' ? navigator.wakeLock : null;
      if (!wakeLockApi || typeof wakeLockApi.request !== 'function') return false;
      _screenWakeLockPending = true;
      try {
        const sentinel = await wakeLockApi.request('screen');
        if (!shouldKeepScreenAwake()) {
          try { await sentinel.release(); } catch (_) {}
          return false;
        }
        _screenWakeLock = sentinel;
        sentinel.addEventListener?.('release', () => {
          if (_screenWakeLock === sentinel) _screenWakeLock = null;
        }, { once: true });
        return true;
      } catch (_) {
        return false;
      } finally {
        _screenWakeLockPending = false;
      }
    }

    function releaseGameScreenWakeLock() {
      const sentinel = _screenWakeLock;
      _screenWakeLock = null;
      if (sentinel && !sentinel.released) {
        sentinel.release?.().catch?.(() => {});
      }
    }

    function handleAppEnterBackground() {
      releaseGameScreenWakeLock();
      if (state.hasSessionStarted && !state.menuOpen && state.timeSpeed > 0 && !hiddenClockStartedAt) {
        hiddenClockStartedAt = Date.now();
        hiddenClockSpeed = state.timeSpeed;
        state.timeSpeed = 0;
        const offlineSnapshot = buildSaveData();
        state.cachedSaveData = offlineSnapshot;
        state.lastSavedAt = offlineSnapshot.savedAt;
        state.cachedSaveNeedsSync = true;
        try { localStorage.setItem(localSaveStorageKey(), JSON.stringify(offlineSnapshot)); }
        catch (err) { writeLocalSaveSafely(localSaveStorageKey(), offlineSnapshot); }
        writeLocalSaveSafely(localSaveBackupStorageKey(), offlineSnapshot);
        try {
          if (state.account && typeof fetch === 'function') {
            const compactBody = JSON.stringify(compactSaveForStorage(offlineSnapshot, { dropRecoveryBackup: true, maxChatsMessages: 25 }) || offlineSnapshot);
            if (compactBody.length <= 60_000) {
              fetch(apiEndpoint('/api/save'), {
                method: 'POST',
                credentials: 'include',
                keepalive: true,
                headers: { 'Content-Type': 'application/json' },
                body: compactBody
              }).catch(() => {});
            }
          }
        } catch (_) {}
        saveGameNow(false);
      }
    }

    function handleAppReturnForeground({ fromWatchdog = false, forceLoopRestart = false } = {}) {
      if (handlingForegroundResume || document.hidden) return;
      handlingForegroundResume = true;
      let resumedFromHidden = false;
      try {
        if (hiddenClockStartedAt) {
          resumedFromHidden = true;
          const startedAt = hiddenClockStartedAt;
          const resumeSpeed = hiddenClockSpeed > 0 ? hiddenClockSpeed : (state.settings.defaultSpeed || 10);
          hiddenClockStartedAt = 0;
          hiddenClockSpeed = 10;
          try {
            advanceOfflineGameClock(startedAt, resumeSpeed);
          } catch (err) {
            console.error('Gagal menyinkronkan waktu offline saat kembali ke game.', err);
          }
          if (state.hasSessionStarted && !state.menuOpen) {
            if (state.pendingMonthlyAdKey) {
              state.savedSpeedBeforePnl = resumeSpeed;
              openPnlModal(true);
            } else if (state.randomEvents?.preman?.status === 'offered') {
              state.savedSpeedBeforePreman = resumeSpeed;
              showPremanDemandModal();
            } else if (!isBlockingTimePauseModalOpen()) {
              setSpeed(resumeSpeed);
            }
          }
        } else if (state.hasSessionStarted && !state.menuOpen && state.timeSpeed === 0 && !isBlockingTimePauseModalOpen()) {
          setSpeed(state.settings.defaultSpeed || 10);
        }

        if (state.hasSessionStarted && !state.menuOpen) {
          requestGameScreenWakeLock();
          const loopStalled = Date.now() - lastFrameWallMs > 1000 || animationFrameId === null;
          if (resumedFromHidden || fromWatchdog || forceLoopRestart || loopStalled) {
            resetNpcStuckTimersAfterResume();
            renderer.shadowMap.needsUpdate = true;
            ensureAnimationLoopRunning({ resetTime: true });
          }
          if (resumedFromHidden) saveGameNow(false);
        }
      } finally {
        handlingForegroundResume = false;
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) handleAppEnterBackground();
      else handleAppReturnForeground({ forceLoopRestart: true });
    });
    window.addEventListener('pagehide', () => handleAppEnterBackground());
    window.addEventListener('pageshow', () => {
      if (state.hasSessionStarted && !document.hidden) handleAppReturnForeground({ forceLoopRestart: true });
    });
    document.addEventListener('freeze', () => handleAppEnterBackground());
    document.addEventListener('resume', () => handleAppReturnForeground({ forceLoopRestart: true }));
    window.addEventListener('beforeunload', () => {
      releaseGameScreenWakeLock();
      if (!state.hasSessionStarted || !state.account) return;
      try {
        const snapshot = buildSaveData();
        writeLocalSaveSafely(localSaveStorageKey(), snapshot);
        writeLocalSaveSafely(localSaveBackupStorageKey(), snapshot);
      } catch (_) {}
    });
    window.addEventListener('focus', () => handleAppReturnForeground());
    const ensureWakeLockOnGesture = () => {
      if (shouldKeepScreenAwake() && (!_screenWakeLock || _screenWakeLock.released)) {
        requestGameScreenWakeLock();
      }
    };
    window.addEventListener('pointerdown', ensureWakeLockOnGesture, { passive: true });
    window.addEventListener('touchstart', ensureWakeLockOnGesture, { passive: true });

    function applySaveData(save) {
      if (!save || typeof save !== 'object') return false;
      try {
        if (save.kosName) updateKosSignboard(save.kosName);
        // 1. Settings, ekonomi, waktu, keamanan
        if (save.settings) Object.assign(state.settings, save.settings);
        migrateSettings();
        if (save.economy) {
          const e = save.economy;
          state.money = Number(e.money ?? state.money);
          state.reputation = Number(e.reputation ?? state.reputation);
          state.liabilityAssetRating = Math.max(0, Math.min(100, Number(e.liabilityAssetRating ?? 100)));
          state.gold = Math.max(0, Math.floor(Number(e.gold) || 0));
          state.welcomeGoldGranted = Boolean(e.welcomeGoldGranted);
          if (e.goldMarket && typeof e.goldMarket === 'object') {
            const price = Number(e.goldMarket.price);
            const previousPrice = Number(e.goldMarket.previousPrice);
            if (Number.isFinite(price) && price >= GOLD_MARKET_MIN_PRICE && price <= GOLD_MARKET_MAX_PRICE) {
              state.goldMarket.price = Math.round(price / 1_000) * 1_000;
              state.goldMarket.previousPrice = Number.isFinite(previousPrice) && previousPrice >= GOLD_MARKET_MIN_PRICE && previousPrice <= GOLD_MARKET_MAX_PRICE
                ? Math.round(previousPrice / 1_000) * 1_000
                : state.goldMarket.price;
              state.goldMarket.lastUpdatedDay = Math.max(1, Math.floor(Number(e.goldMarket.lastUpdatedDay) || 1));
            }
            state.goldMarket.history = Array.isArray(e.goldMarket.history)
              ? e.goldMarket.history.map((point) => ({
                day: Math.floor(Number(point?.day)),
                price: Math.round(Number(point?.price) / 1_000) * 1_000
              })).filter((point) => Number.isSafeInteger(point.day)
                && point.day >= 1
                && Number.isFinite(point.price)
                && point.price >= GOLD_MARKET_MIN_PRICE
                && point.price <= GOLD_MARKET_MAX_PRICE)
                .sort((a, b) => a.day - b.day)
                .slice(-GOLD_MARKET_HISTORY_DAYS)
              : [];
          }
          state.speedBoosts = Array.isArray(e.speedBoosts)
            ? e.speedBoosts.map(Number).filter((boost) => Number.isInteger(boost) && boost >= 1 && boost <= 5)
            : [];
          state.totalIncome = Number(e.totalIncome || 0);
          state.totalExpense = Number(e.totalExpense || 0);
          state.monthlyRev = Number(e.monthlyRev || 0);
          const monthlyTaxableRevenue = Number(e.monthlyTaxableRevenue);
          state.monthlyTaxableRevenue = Number.isFinite(monthlyTaxableRevenue) ? Math.max(0, monthlyTaxableRevenue) : 0;
          const taxDue = Number(e.taxDue);
          state.taxDue = Number.isFinite(taxDue) ? Math.max(0, taxDue) : 0;
          state.monthlyWorkRev = Number(e.monthlyWorkRev || 0);
          state.monthlyOpex = Number(e.monthlyOpex || 0);
          state.monthlyCapex = Number(e.monthlyCapex || 0);
          state.monthlyDetails = sanitizePnlDetails(e.monthlyDetails);
          state.lastRentBillDay = Number(e.lastRentBillDay || 1);
          state.pendingRentBills = Array.isArray(e.pendingRentBills)
            ? e.pendingRentBills.map((bill) => {
              const monthlyRent = Number(bill?.monthlyRent);
              const savedAmount = Number(bill?.amount);
              const fallbackAmount = Number.isFinite(monthlyRent) && monthlyRent > 0
                ? getDailyRentAmount(monthlyRent)
                : 0;
              const arrearsAmount = Math.max(0, Number(bill?.arrearsAmount) || 0);
              return {
                ...bill,
                days: Math.max(1, Math.floor(Number(bill?.days) || (Number(save.version) < 2 ? 7 : 1))),
                amount: Number.isFinite(savedAmount) && savedAmount >= 0
                  ? Math.round(savedAmount)
                  : fallbackAmount + arrearsAmount,
                arrearsAmount
              };
            })
            : [];
          state.pnlHistory = Array.isArray(e.pnlHistory) ? e.pnlHistory : [];
          state.transactions = Array.isArray(e.transactions) ? e.transactions : [];
          state.cashHistory = Array.isArray(e.cashHistory) && e.cashHistory.length > 0 ? e.cashHistory : [state.money];
        }
        if (save.dailyCheckIn && typeof save.dailyCheckIn === 'object') {
          state.dailyCheckIn = {
            lastDate: typeof save.dailyCheckIn.lastDate === 'string' ? save.dailyCheckIn.lastDate : '',
            day: Math.max(0, Math.min(DAILY_CHECKIN_DAYS, Math.floor(Number(save.dailyCheckIn.day) || 0)))
          };
        }
        if (save.progression && typeof save.progression === 'object') {
          state.progression = sanitizeProgression(save.progression);
        }
        if (save.time) {
          const t = save.time;
          state.day = Number(t.day || 1);
          state.month = Number(t.month || 1);
          state.gameRunId = typeof t.gameRunId === 'string' && t.gameRunId.length <= 100
            ? t.gameRunId
            : createGameRunId();
          state.dayOfMonth = Number(t.dayOfMonth || 1);
          state.goldMarket.lastUpdatedDay = Math.min(state.day, state.goldMarket.lastUpdatedDay);
          state.goldMarket.history = state.goldMarket.history.filter((point) => point.day <= state.day);
          if (state.goldMarket.history.length === 0) {
            state.goldMarket.history.push({ day: state.day, price: state.goldMarket.price });
          } else if (state.goldMarket.history[state.goldMarket.history.length - 1].day < state.day) {
            state.goldMarket.history.push({ day: state.day, price: state.goldMarket.price });
          }
          state.goldMarket.history = state.goldMarket.history.slice(-GOLD_MARKET_HISTORY_DAYS);
          state.gameMinutes = Number(t.gameMinutes ?? START_MINUTES);
          state.simSeconds = Number(t.simSeconds || 0);
          const savedLoans = save.loans && typeof save.loans === 'object' ? save.loans : {};
          state.loans = {
            lastProcessedDay: Math.max(0, Math.floor(Number(savedLoans.lastProcessedDay) || state.day)),
            contracts: Array.isArray(savedLoans.contracts) ? savedLoans.contracts.filter((loan) =>
              loan && typeof loan === 'object' && ['bank', 'pinjol'].includes(loan.provider) && typeof loan.id === 'string'
            ).slice(0, 30).map((loan) => ({
              ...loan,
              principal: Math.max(0, Number(loan.principal) || 0),
              balance: Math.max(0, Number(loan.balance) || 0),
              installmentAmount: Math.max(0, Number(loan.installmentAmount) || 0),
              installmentsRemaining: Math.max(0, Math.floor(Number(loan.installmentsRemaining) || 0)),
              missedInstallments: Math.max(0, Math.floor(Number(loan.missedInstallments) || 0)),
              remindersSent: Array.isArray(loan.remindersSent) ? loan.remindersSent.filter((key) => typeof key === 'string').slice(-100) : []
            })) : []
          };
          state.pendingMonthlyAdKey = typeof t.pendingMonthlyAdKey === 'string' ? t.pendingMonthlyAdKey : null;
          state.lightingMode = t.lightingMode || state.settings.lightingMode || 'auto';
          state.lightingTime = Number(t.lightingTime ?? (getDayMinutes(state.gameMinutes) / 60));
          state.nextApplicantSec = Number(t.nextApplicantSec ?? (state.simSeconds + 6));
          state.lastGroupMessageDay = Number(t.lastGroupMessageDay ?? (state.day - 1));
          state.nextGuestSec = Number(t.nextGuestSec ?? (state.simSeconds + 1440));
          state.nextTrashSec = Number(t.nextTrashSec ?? (state.simSeconds + 1440));
          state.nextFoodDeliverySec = Number(t.nextFoodDeliverySec ?? (state.simSeconds + rand(600, 1200)));
          state.nextTheftSec = Number(t.nextTheftSec ?? (state.simSeconds + 1440 * 7));
          const savedWeather = t.weather;
          if (savedWeather && typeof savedWeather === 'object' && typeof savedWeather.rainType === 'string') {
            const rainEndsAt = Number(savedWeather.rainEndsAt);
            const profile = RAIN_WEATHER_PROFILES.find((candidate) => candidate.id === savedWeather.rainType);
            const raining = Boolean(profile) && savedWeather.raining === true && Number.isFinite(rainEndsAt) && rainEndsAt > state.gameMinutes;
            const nextChangeAt = Number(savedWeather.nextChangeAt);
            state.weather = {
              raining,
              intensity: raining ? Math.max(0, Math.min(profile.strength, Number(savedWeather.intensity) || 0)) : 0,
              rainType: raining ? profile.id : '',
              rainStrength: raining ? profile.strength : 0,
              nextChangeAt: Number.isFinite(nextChangeAt) && nextChangeAt > state.gameMinutes
                ? nextChangeAt
                : state.gameMinutes + rand(MIN_DRY_WEATHER_MINUTES, MAX_DRY_WEATHER_MINUTES),
              rainEndsAt: raining ? rainEndsAt : 0
            };
          } else {
            state.weather = createWeatherState(state.gameMinutes);
          }
        }
        state.randomEvents = sanitizeRandomEventState(save.randomEvents || {
          wedding: { nextCheckDay: state.day + Math.floor(rand(5, 9)) },
          romance: { nextCheckDay: state.day + Math.floor(rand(4, 8)) },
          preman: { nextCheckDay: state.day + Math.floor(rand(5, 10)) }
        });

        // 2. Blok kos yang sudah dibangun
        if (Array.isArray(save.blocks)) {
          save.blocks.forEach((sb) => {
            const b = state.blocks.find((x) => x.id === sb.id);
            if (!b) return;
            b.trashCenterLevel = Math.max(1, Math.min(MAX_TRASH_CENTER_LEVEL, Math.floor(Number(sb.trashCenterLevel) || 1)));
            b.trashCenterCount = Math.max(0, Math.floor(Number(sb.trashCenterCount) || 0));
            b.trashCenterFull = Boolean(sb.trashCenterFull);
            b.trashCenterNextFullDay = Math.max(0, Math.floor(Number(sb.trashCenterNextFullDay) || 0));
            b.trashCenterLastComplaintDay = Math.max(0, Math.floor(Number(sb.trashCenterLastComplaintDay) || 0));
            const trashCenterPurchaseRecorded = Array.isArray(save.economy?.transactions)
              && save.economy.transactions.some((transaction) => transaction?.desc === `Upgrade Tambahan: Trash Center Blok ${b.id}`);
            const legacyRoomCount = Number(sb.roomCount || (sb.built ? MAX_ROOMS_PER_BLOCK : 0));
            b.trashCenterPurchased = Boolean(
              sb.trashCenterPurchased === true
              || b.trashCenterCount > 0
              || trashCenterPurchaseRecorded
              || (typeof sb.trashCenterPurchased !== 'boolean' && legacyRoomCount > 0)
            );
            const savedRoomCount = Number(sb.roomCount);
            const roomCount = Number.isInteger(savedRoomCount)
              ? Math.max(0, Math.min(MAX_ROOMS_PER_BLOCK, savedRoomCount))
              : sb.built ? MAX_ROOMS_PER_BLOCK : 0;
            const currentRoomCount = getBlockRoomCount(b);
            if (roomCount !== currentRoomCount) {
              b.roomCount = roomCount;
              b.built = roomCount === MAX_ROOMS_PER_BLOCK;
              state.rooms.filter((room) => room.blockId === b.id).forEach((room) => clearRoomBankSeizure(room));
              state.rooms = state.rooms.filter((room) => room.blockId !== b.id);
              disposeBlockLights(b);
              if (b.mesh) {
                if (b.mesh.userData?.hitMesh) {
                  const hIdx = blockClickables.indexOf(b.mesh.userData.hitMesh);
                  if (hIdx !== -1) blockClickables.splice(hIdx, 1);
                }
                scene.remove(b.mesh);
              }
              if (roomCount > 0) {
                const built = createBlockWithRemainingFoundation(b, roomCount);
                b.mesh = built.mesh; b.roofMat = built.roofMat; b.gutterMat = built.gutterMat; b.roofMesh = built.roofMesh; b.blockLights = built.blockLights || [];
                state.rooms.push(...built.rooms);
              } else {
                const foundation = createFoundationBlock(b);
                b.mesh = foundation; b.roofMat = null; b.gutterMat = null; b.roofMesh = null; b.blockLights = [];
              }
            }
            const savedBuildRoomCount = Number(sb.buildRoomCount);
            const validConstruction = sb.building === true
              && Number.isInteger(savedBuildRoomCount)
              && savedBuildRoomCount > 0
              && savedBuildRoomCount <= MAX_ROOMS_PER_BLOCK - roomCount;
            b.building = validConstruction;
            b.buildRoomCount = validConstruction ? savedBuildRoomCount : 0;
            const savedBuildLeft = Number(sb.buildLeft);
            const savedBuildSpeedMultiplier = Number(sb.buildSpeedMultiplier);
            b.buildSpeedMultiplier = validConstruction
              && Number.isInteger(savedBuildSpeedMultiplier)
              && savedBuildSpeedMultiplier >= 1
              && savedBuildSpeedMultiplier <= 6
              ? savedBuildSpeedMultiplier
              : 1;
            const buildDuration = BUILD_SECONDS * b.buildRoomCount / b.buildSpeedMultiplier;
            b.buildLeft = validConstruction
              ? Number.isFinite(savedBuildLeft) && savedBuildLeft > 0
                ? Math.min(buildDuration, savedBuildLeft)
                : buildDuration
              : 0;
            if (validConstruction) ensureBlockConstructionVisuals(b);
            else removeBlockConstructionRig(b);
            if (b.trashCenterPurchased) installBlockTrashCenter(b, { silent: true });
          });
        }

        // 3. Keamanan, Satpam & Portal
        if (save.security) {
          state.securityLevel = Number(save.security.securityLevel || 0);
          state.portalLevel = Number(save.security.portalLevel || 0);
          state.theftCount = Number(save.security.theftCount || 0);
          state.theftPreventedCount = Number(save.security.theftPreventedCount || 0);
          state.portalManualTimer = 0;
          state.portalManualForceOpen = false;
          renderSecurityPost();
          renderPortalGate();
          if (save.security.securityHired && state.securityLevel > 0) {
            state.securityHired = true;
            const guard = spawnSecurityGuard();
            guard.securityRouteId = null;
            guard.securityActiveRoute = null;
            guard.securityRouteIndex = 0;
            guard.securityChaseRouteId = null;
            guard.securityChaseRoute = [];
            guard.securityChaseRouteIndex = 0;
            if (save.security.securityName) guard.name = save.security.securityName;
          } else {
            state.securityHired = false;
            if (state.securityNpc) {
              if (state.followNpc === state.securityNpc) state.followNpc = null;
              removeNpcCleanly(state.securityNpc);
              state.securityNpc = null;
            }
          }
        }

        // 4. Kavling kampung yang sudah dibeli / digabung / di-upgrade
        if (Array.isArray(save.kavlingPlots)) {
          const byNum = new Map(state.kavlingPlots.map((p) => [p.num, p]));
          state.kavlingPlots.forEach((plot) => {
            clearKavlingBusinessVisitors(plot);
            if (plot.urgentMarker) {
              scene.remove(plot.urgentMarker);
              plot.urgentMarker.material.map?.dispose();
              plot.urgentMarker.material.dispose();
              plot.urgentMarker = null;
            }
            plot.urgentSale = false;
            plot.urgentExpiresDay = 0;
            plot.ownerChanged = false;
          });
          // Pass 1: bersihkan mesh lama & tandai merge
          save.kavlingPlots.forEach((sp) => {
            const p = byNum.get(sp.num);
            if (!p) return;
            hideKampungParkedMoto(p);
            if (p.urgentMarker) {
              scene.remove(p.urgentMarker);
              p.urgentMarker.material.map?.dispose();
              p.urgentMarker.material.dispose();
              p.urgentMarker = null;
            }
            if (p.mesh) { scene.remove(p.mesh); p.mesh = null; }
            if (p.hitMesh) {
              scene.remove(p.hitMesh);
              const idx = kavlingClickables.indexOf(p.hitMesh);
              if (idx !== -1) kavlingClickables.splice(idx, 1);
              p.hitMesh = null;
            }
          });
          save.kavlingPlots.forEach((sp) => {
            const p = byNum.get(sp.num);
            if (!p) return;
            if (sp.mergedIntoNum) {
              const parent = byNum.get(sp.mergedIntoNum);
              p.mergedInto = parent ? parent.id : null;
              p.status = 'foundation';
              return;
            }
            p.x = sp.x; p.z = sp.z; p.rot = sp.rot;
            p.spanW = sp.spanW || p.w; p.spanD = sp.spanD || p.d;
            p.mergedIds = (sp.mergedNums || []).map((n) => byNum.get(n)?.id).filter(Boolean);
            if (sp.status === 'owned_npc') {
              p.status = 'owned_npc';
              p.ownerName = typeof sp.ownerName === 'string' ? sp.ownerName : p.ownerName;
              p.ownerChanged = Boolean(sp.ownerChanged);
              p.urgentSale = Boolean(sp.urgentSale);
              p.urgentExpiresDay = Math.max(0, Math.floor(Number(sp.urgentExpiresDay) || 0));
              p.askingPrice = Math.max(5_000_000, Math.min(MAX_KAVLING_PURCHASE_PRICE, Number(sp.askingPrice) || p.askingPrice));
              p.minPrice = Math.max(5_000_000, Math.min(p.askingPrice, Number(sp.minPrice) || p.minPrice));
              p.marketPrice = Math.max(5_000_000, Math.min(MAX_KAVLING_PURCHASE_PRICE, Number(sp.marketPrice) || p.marketPrice));
              p.lastOwnerMsg = typeof sp.lastOwnerMsg === 'string' ? sp.lastOwnerMsg : p.lastOwnerMsg;
              const detailed = p.variant !== 'lite';
              const house = detailed ? createKampungHouse(p.variant) : createLiteKampungHouse(p.twoStory);
              house.position.set(p.x, 0, p.z); house.rotation.y = p.rot;
              scene.add(house); p.mesh = house;
              p.householdWindow = addHouseholdActivityWindow(house, detailed);
              const hit = new THREE.Mesh(p.twoStory ? _liteHitGeo2 : _liteHitGeo1, new THREE.MeshBasicMaterial({ visible: false }));
              hit.position.set(p.x, p.twoStory ? 3.4 : 2.1, p.z); hit.rotation.y = p.rot; hit.userData.plotId = p.id;
              scene.add(hit); p.hitMesh = hit; kavlingClickables.push(hit);
              if (p.urgentSale) restoreUrgentSaleMarker(p);
              return;
            }
            p.builtType = sp.builtType || null;
            p.status = sp.status === 'built' && p.builtType ? 'built' : 'foundation';
            p.staffHired = p.status === 'built' && Boolean(sp.staffHired);
            if (p.status === 'built') {
              const bMesh = createBuiltFacilityMesh(p.builtType, p.spanW, p.spanD);
              bMesh.position.set(p.x, 0, p.z); bMesh.rotation.y = p.rot;
              scene.add(bMesh); p.mesh = bMesh;
              const hit = new THREE.Mesh(new THREE.BoxGeometry(p.spanW + 0.4, 4.2, p.spanD + 0.4), new THREE.MeshBasicMaterial({ visible: false }));
              hit.position.set(p.x, 2.1, p.z); hit.rotation.y = p.rot; hit.userData.plotId = p.id;
              scene.add(hit); p.hitMesh = hit; kavlingClickables.push(hit);
              ensureKavlingBusinessVisitors(p);
            } else {
              const fnd = createKavlingFoundationMesh(p.w, p.d, `KAVLING #${p.num}`);
              fnd.position.set(p.x, 0, p.z); fnd.rotation.y = p.rot;
              scene.add(fnd); p.mesh = fnd;
              const hit = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.6, 2.4, p.d + 0.6), new THREE.MeshBasicMaterial({ visible: false }));
              hit.position.set(p.x, 1.2, p.z); hit.rotation.y = p.rot; hit.userData.plotId = p.id;
              scene.add(hit); p.hitMesh = hit; kavlingClickables.push(hit);
            }
          });
          resetDailyKavlingMood();
        }

        // 5. Kamar, upgrade, motor parkir, sampah & penyewa
        state.usedMotoSlots = {};
        if (Array.isArray(save.rooms)) {
          save.rooms.forEach((sr) => {
            const rm = state.rooms.find((r) => r.label === sr.label);
            if (!rm) return;
            rm.rentPrice = Number(sr.rentPrice || rm.baseRent);
            rm.cohabitBaseRent = Math.max(0, Math.round(Number(sr.cohabitBaseRent) || 0));
            rm.cohabitSurcharge = Math.max(0, Math.round(Number(sr.cohabitSurcharge) || 0));
            rm.guestCooldownUntilSec = Number(sr.guestCooldownUntilSec || 0);
            rm.trashCooldownUntilSec = Number(sr.trashCooldownUntilSec || 0);
            rm.cleaningActive = Boolean(sr.cleaningActive || Number(sr.trashCount) > 0);
            rm.motorTheftPending = Boolean(sr.motorTheftPending);
            rm.motorTheftCompensation = rm.motorTheftPending
              ? Math.max(0, Number(sr.motorTheftCompensation) || MOTOR_THEFT_COMPENSATION)
              : 0;
            clearRoomBankSeizure(rm);
            rm.seizedValue = Math.max(0, Number(sr.seizedValue) || 0);
            if (sr.upgrades) {
              Object.keys(UPGRADE_DEFS).forEach((k) => {
                rm.upgrades[k] = getRoomAssetLevel(sr.upgrades[k]);
              });
              if (rm.upgradeMeshes?.applyLevels) {
                rm.upgradeMeshes.applyLevels(rm.upgrades);
              } else {
                Object.keys(UPGRADE_DEFS).forEach((k) => {
                  if (rm.upgradeMeshes[k]) rm.upgradeMeshes[k].visible = rm.upgrades[k] > 0;
                });
              }
              if (rm.upgrades.kasur > 0 && rm.tikarGroup) rm.tikarGroup.visible = false;
            }
            if (sr.trashCount > 0) {
              const spots = [
                new THREE.Vector3(rm.cx - 0.15, FLOOR_Y + 0.05, rm.blockZ + 1.35),
                new THREE.Vector3(rm.cx + 0.45, FLOOR_Y + 0.05, rm.blockZ + 0.45),
                new THREE.Vector3(rm.cx - 1.10, FLOOR_Y + 0.05, rm.blockZ + 0.25),
                new THREE.Vector3(rm.cx + 0.72, FLOOR_Y + 0.06, rm.zCenter + 0.25)
              ];
              for (let ti = 0; ti < Math.min(4, sr.trashCount); ti++) {
                const pile = buildTrashPileMesh();
                pile.position.copy(spots[ti]);
                scene.add(pile);
                rm.trashPiles.push(pile);
              }
            }
            if (sr.tenant && !sr.bankSeized) {
              const st = sr.tenant;
              const habit = HABIT_TRAITS.find((h) => h.id === st.habitId) || HABIT_TRAITS[0];
              const npc = createRealisticHuman({
                name: st.name, role: 'Penghuni Kos', room: rm.label, job: st.job,
                gender: st.gender, shirt: st.shirt, skin: st.skin, hijab: st.hijab,
                activity: 'idle', roomLabel: rm.label, isTenant: true,
                mood: st.mood || 90, habit, dayOff: st.dayOff ?? 6
              });
              if (typeof st.chatId === 'string' && st.chatId
                && !state.rooms.some((room) => room !== rm && room.tenant?.id === st.chatId)) {
                npc.id = st.chatId;
              }
              npc.satisfaction = Number.isFinite(Number(st.satisfaction)) ? Math.max(0, Math.min(100, Number(st.satisfaction))) : (Number(st.mood) || 90);
              npc.lastSatisfactionDay = Number.isFinite(Number(st.lastSatisfactionDay)) ? Number(st.lastSatisfactionDay) : state.day;
              npc.nextRentBillDay = Number.isFinite(Number(st.nextRentBillDay))
                && Number(save.version) >= 2
                ? Math.max(state.day + 1, Math.floor(Number(st.nextRentBillDay)))
                : state.day + 1;
              npc.rentDayIndex = Number(save.version) >= 2
                ? Math.max(0, Math.min(DAYS_PER_MONTH - 1, Math.floor(Number(st.rentDayIndex) || 0)))
                : 0;
              npc.lastChoreDay = st.lastChoreDay ?? -99;
              npc.choreCooldownUntil = st.choreCooldownUntil || 0;
              npc.rentArrears = Math.max(0, Number(st.rentArrears) || 0);
              npc.rentDecisionPending = Boolean(st.rentDecisionPending);
              npc.rentArrearsCount = Number.isFinite(Number(st.rentArrearsCount))
                ? Math.max(0, Math.floor(Number(st.rentArrearsCount)))
                : ((npc.rentDecisionPending || npc.rentArrears > 0) ? 1 : 0);
              npc.lastArrearsDay = Math.max(0, Number(st.lastArrearsDay) || 0);
              npc.motoState = 'resident';
              npc.mesh.position.copy(rm.insidePos);
              scene.add(npc.mesh);
              rm.tenant = npc;
              state.npcs.push(npc);
              ensurePrivateChat(npc);
              assignRandomTenantActivity(npc, rm);

              if (sr.motoSlotIdx >= 0) {
                const roomSlotIdx = getRoomMotoSlotIndex(rm);
                const resolvedSlotIdx = roomSlotIdx >= 0 && !state.usedMotoSlots[roomSlotIdx]
                  ? roomSlotIdx
                  : (MOTO_SLOTS[sr.motoSlotIdx] && !state.usedMotoSlots[sr.motoSlotIdx] ? sr.motoSlotIdx : -1);
                if (resolvedSlotIdx >= 0) {
                  const slot = MOTO_SLOTS[resolvedSlotIdx];
                  const moto = buildMotorcycleMesh(sr.motoColor || 0xdc2626);
                  moto.userData.colorHex = sr.motoColor || 0xdc2626;
                  moto.position.set(slot.x, 0.05, slot.z);
                  moto.rotation.y = Math.PI;
                  scene.add(moto);
                  rm.parkedMoto = moto;
                  rm.motoSlotIdx = resolvedSlotIdx;
                  state.usedMotoSlots[resolvedSlotIdx] = rm.label;
                }
              }
            }
            if (sr.coTenant && rm.tenant && !sr.bankSeized) {
              const st = sr.coTenant;
              const habit = HABIT_TRAITS.find((h) => h.id === st.habitId) || HABIT_TRAITS[0];
              const npc = createRealisticHuman({
                name: st.name, role: 'Penghuni Kos', room: rm.label, job: st.job,
                gender: st.gender, shirt: st.shirt, skin: st.skin, hijab: st.hijab,
                activity: 'idle', roomLabel: rm.label, isTenant: true,
                mood: st.mood || 90, habit, dayOff: st.dayOff ?? 6
              });
              if (typeof st.chatId === 'string' && st.chatId
                && !state.rooms.some((room) => room.tenant?.id === st.chatId || room.coTenant?.id === st.chatId)) {
                npc.id = st.chatId;
              }
              npc.satisfaction = Number.isFinite(Number(st.satisfaction)) ? Math.max(0, Math.min(100, Number(st.satisfaction))) : (Number(st.mood) || 90);
              npc.lastSatisfactionDay = Number.isFinite(Number(st.lastSatisfactionDay)) ? Number(st.lastSatisfactionDay) : state.day;
              npc.nextRentBillDay = Number.isFinite(Number(st.nextRentBillDay))
                && Number(save.version) >= 2
                ? Math.max(state.day + 1, Math.floor(Number(st.nextRentBillDay)))
                : state.day + 1;
              npc.rentDayIndex = Number(save.version) >= 2
                ? Math.max(0, Math.min(DAYS_PER_MONTH - 1, Math.floor(Number(st.rentDayIndex) || 0)))
                : 0;
              npc.lastChoreDay = st.lastChoreDay ?? -99;
              npc.choreCooldownUntil = st.choreCooldownUntil || 0;
              npc.rentArrears = Math.max(0, Number(st.rentArrears) || 0);
              npc.rentDecisionPending = Boolean(st.rentDecisionPending);
              npc.rentArrearsCount = Number.isFinite(Number(st.rentArrearsCount))
                ? Math.max(0, Math.floor(Number(st.rentArrearsCount)))
                : ((npc.rentDecisionPending || npc.rentArrears > 0) ? 1 : 0);
              npc.lastArrearsDay = Math.max(0, Number(st.lastArrearsDay) || 0);
              npc.isCohabitant = true;
              npc.maritalStatus = 'married_cohabiting';
              npc.spouseName = rm.tenant.name;
              npc.role = 'Pasangan / Menikah';
              rm.tenant.maritalStatus = 'married_cohabiting';
              rm.tenant.spouseName = npc.name;
              rm.tenant.role = 'Penghuni Kos (Menikah)';
              npc.motoState = 'resident';
              npc.mesh.position.copy(rm.insidePos);
              npc.mesh.position.x += 0.78;
              npc.mesh.position.z -= 0.18;
              scene.add(npc.mesh);
              rm.coTenant = npc;
              state.npcs.push(npc);
              ensurePrivateChat(npc);
              assignRandomTenantActivity(npc, rm);
            }
            if (sr.bankSeized) markRoomAsBankSeized(rm);
          });
        }

        // 6. Pelamar, promo & chat
        if (Array.isArray(save.applicants)) {
          state.applicants = save.applicants.map((a) => ({
            id: uid('app'),
            name: a.name, gender: a.gender, hijab: a.hijab, shirt: a.shirt, skin: a.skin,
            job: a.job, bio: a.bio,
            habit: HABIT_TRAITS.find((h) => h.id === a.habitId) || HABIT_TRAITS[0],
            budget: a.budget, motoColor: a.motoColor || 0xdc2626,
            avatar: generateAvatarDataURL({ gender: a.gender, shirt: a.shirt, skin: a.skin, hijab: a.hijab }),
            time: a.time || fmtChatStamp()
          }));
          state.applicantsUnread = Math.min(
            state.applicants.length,
            Math.max(0, Math.floor(Number(save.applicantsUnread ?? state.applicants.length) || 0))
          );
        }
        if (Array.isArray(save.activePromos)) state.activePromos = save.activePromos;
        if (Array.isArray(save.chats) && save.chats.length > 0) {
          save.chats.forEach((sc) => {
            if (sc.isGroup) {
              const grp = state.chats.find((c) => c.id === 'group');
              if (grp) {
                grp.messages = sc.messages || grp.messages;
                grp.unread = sc.unread || 0;
                grp.category = 'operations';
                grp.contactId = 'group';
                grp.priority = Boolean(sc.priority);
              }
            } else if (typeof sc.id === 'string' && sc.id !== 'system-notifications' && !sc.id.startsWith('ojol-') && Array.isArray(sc.messages)) {
              const existing = state.chats.find((c) => c.id === sc.id);
              if (existing) {
                existing.messages = sc.messages;
                existing.unread = Number(sc.unread) || 0;
                existing.contactId = String(sc.contactId || sc.id);
                existing.category = getConversationCategory({ ...sc, id: sc.id });
                existing.avatar = String(sc.avatar || existing.avatar || '');
                existing.priority = Boolean(sc.priority);
                naturalizeSavedChatHistory(existing);
                if (sc.id === 'developer-support') {
                  existing.supportLaterSent = Boolean(sc.supportLaterSent);
                  existing.developerMessageRead = Boolean(sc.developerMessageRead);
                  existing.supportReplyPending = Boolean(sc.supportReplyPending);
                  existing.supportReplySent = Boolean(sc.supportReplySent);
                  existing.supportReplyDueAt = Number(sc.supportReplyDueAt) || 0;
                }
              } else {
                state.chats.push({
                  id: sc.id, contactId: String(sc.contactId || sc.id), category: getConversationCategory(sc),
                  name: String(sc.name || 'Kontak'), isGroup: false, unread: Number(sc.unread) || 0, avatar: String(sc.avatar || ''), messages: sc.messages,
                  priority: Boolean(sc.priority),
                  supportLaterSent: Boolean(sc.supportLaterSent), supportReplyPending: Boolean(sc.supportReplyPending),
                  developerMessageRead: Boolean(sc.developerMessageRead),
                  supportReplySent: Boolean(sc.supportReplySent), supportReplyDueAt: Number(sc.supportReplyDueAt) || 0
                });
                naturalizeSavedChatHistory(state.chats[state.chats.length - 1]);
              }
            }
          });
          state.chats = normalizeConversationHistory(state.chats);
          state.chatMessageSequence = state.chats.reduce((max, chat) => chat.messages.reduce(
            (messageMax, message) => Math.max(messageMax, Number(message.sequence) || 0), max
          ), 0);
        }

        advanceOfflineGameClock(save.offlineSince || save.savedAt || state.lastSavedAt, Number(save.time?.timeSpeed) || 10);

        removeTrashCrew();
        removeTrashTruckMesh();
        ensureTrashCollectorChat();
        syncWeddingTent();
        if (state.randomEvents.wedding.status === 'offered') {
          const weddingChat = state.chats.find((chat) => chat.id === 'wedding-rental');
          if (weddingChat) weddingChat.priority = true;
        }
        cacheNpcEnvironmentCollisionBoxes();
        resumeDeveloperSupportReply();
        ensureLateRentWhatsAppAlerts();
        applySettings(false);
        setSpeed(10);
        updateLighting(state.lightingTime, 0);
        updateHUD();
        updateBadge();
        return true;
      } catch (err) {
        showFatalError(`Gagal memuat save: ${err.message}`);
        return false;
      }
    }

    function refreshMenuSaveUI() {
      const svLbl = document.getElementById('menu-save-lbl');
      const cBtn = document.getElementById('menu-btn-continue');
      const cTitle = document.getElementById('menu-continue-title');
      const cSub = document.getElementById('menu-continue-sub');

      const accountLabel = state.account ? `${state.account.name} (${state.account.provider === 'google' ? 'Google' : 'Guest'})` : 'Belum masuk';
      const accountLbl = document.getElementById('menu-account-lbl');
      if (accountLbl) accountLbl.textContent = accountLabel;
      const setAccount = document.getElementById('set-account-lbl');
      if (setAccount) setAccount.textContent = accountLabel;
      const setSrc = document.getElementById('set-source-lbl');
      if (setSrc) setSrc.textContent = state.cachedSaveNeedsSync
        ? 'Tersimpan lokal, menunggu sinkronisasi'
        : state.cachedSaveData ? 'Tersimpan' : state.account ? 'Siap disimpan' : 'Belum tersimpan';
      const setSaved = document.getElementById('set-saved-lbl');
      if (setSaved) setSaved.textContent = fmtSavedTime(state.lastSavedAt);
      document.getElementById('set-google-link-area')?.classList.toggle('hidden', state.account?.provider !== 'guest');

      if (state.hasSessionStarted) {
        if (cBtn) cBtn.disabled = false;
        if (cTitle) cTitle.textContent = '▶ Lanjutkan Permainan';
        if (cSub) cSub.textContent = `Bln ${state.month} Hr ${state.dayOfMonth} • Rp ${fmtRp(state.money)}`;
        if (svLbl) svLbl.textContent = state.lastSavedAt ? `Tersimpan ${fmtSavedTime(state.lastSavedAt)}` : 'Belum disimpan';
        return;
      }

      const sv = state.cachedSaveData;
      if (sv && sv.economy && sv.time) {
        if (cBtn) cBtn.disabled = false;
        if (cTitle) cTitle.textContent = '▶ Lanjutkan';
        const occ = Array.isArray(sv.rooms) ? sv.rooms.filter((r) => r.tenant).length : 0;
        const tot = Array.isArray(sv.rooms) ? sv.rooms.length : 4;
        if (cSub) cSub.textContent = `Bln ${sv.time.month || 1} Hr ${sv.time.dayOfMonth || 1} • Terisi ${occ}/${tot} • Rp ${fmtRp(sv.economy.money || 0)}`;
        if (svLbl) svLbl.textContent = state.cachedSaveNeedsSync
          ? `Cadangan lokal: ${fmtSavedTime(state.lastSavedAt)}`
          : `Save: ${fmtSavedTime(state.lastSavedAt)}`;
      } else {
        if (cBtn) cBtn.disabled = true;
        if (cTitle) cTitle.textContent = '▶ Lanjutkan';
        if (cSub) cSub.textContent = 'Belum ada save pada akun ini';
        if (svLbl) svLbl.textContent = 'Belum ada save';
      }
    }

    function getLocalDateKey(date = new Date()) {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function getCalendarDayDifference(fromDate, toDate) {
      const fromParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromDate || '');
      const toParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toDate || '');
      if (!fromParts || !toParts) return null;
      const fromUtc = Date.UTC(Number(fromParts[1]), Number(fromParts[2]) - 1, Number(fromParts[3]));
      const toUtc = Date.UTC(Number(toParts[1]), Number(toParts[2]) - 1, Number(toParts[3]));
      return Math.round((toUtc - fromUtc) / 86_400_000);
    }

    function goldIconMarkup(size = 14) {
      const iconSize = Math.max(10, Math.min(24, Math.round(Number(size) || 14)));
      return `<svg width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" aria-label="Emas" role="img" class="shrink-0">
        <path d="M4 9 7 5h10l3 4-2 10H6L4 9Z" fill="#facc15" stroke="#a16207" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M7 5h10l-1 4H8L7 5Z" fill="#fde68a" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M4 9h16" fill="none" stroke="#b45309" stroke-width="1.2"/>
        <path d="m9 14 3-2 3 2" fill="none" stroke="#92400e" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    }

    function renderDailyCheckInReward(day, reward = null) {
      const scheduledReward = DAILY_CHECKIN_REWARDS[day - 1];
      if (!scheduledReward) return '';

      if (scheduledReward.type === 'cash') {
        const amount = reward?.type === 'cash' ? `Rp ${fmtRp(reward.cash)}` : scheduledReward.preview;
        return `<span class="inline-flex items-center justify-center gap-1"><span>💵</span><span>${amount}</span></span>`;
      }
      if (scheduledReward.type === 'gold') {
        const amount = reward?.type === 'gold' ? `+${reward.gold}` : scheduledReward.preview;
        return `<span class="inline-flex items-center justify-center gap-1" title="Emas">${goldIconMarkup(13)}<span>${amount}</span></span>`;
      }
      const amount = reward?.type === 'speed' ? `+${reward.speed}×` : scheduledReward.preview;
      return `<span class="inline-flex items-center justify-center gap-1" title="Speed untuk pembangunan"><span>⚡</span><span>${amount}</span></span>`;
    }

    function getDailyCheckInStatus() {
      const today = getLocalDateKey();
      const lastDate = state.dailyCheckIn.lastDate;
      if (lastDate === today) return { available: false, day: state.dailyCheckIn.day, today, continues: false };
      const dayGap = getCalendarDayDifference(lastDate, today);
      if (lastDate && dayGap !== null && dayGap <= 0) {
        return { available: false, day: state.dailyCheckIn.day, today, continues: false };
      }
      const continues = dayGap === 1;
      const previousDay = Math.max(0, Math.min(DAILY_CHECKIN_DAYS, state.dailyCheckIn.day));
      const day = continues && previousDay > 0 ? (previousDay % DAILY_CHECKIN_DAYS) + 1 : 1;
      return { available: true, day, today, continues };
    }

    function renderDailyCheckIn(day, completedThrough = 0, claimedToday = false, reward = null) {
      const calendar = document.getElementById('daily-checkin-calendar');
      const result = document.getElementById('daily-checkin-result');
      const claimButton = document.getElementById('daily-checkin-claim');
      const laterButton = document.getElementById('daily-checkin-later');
      if (!calendar || !result || !claimButton || !laterButton) return;

      const groups = [
        [1, 2, 3, 4],
        [5, 6, 7, 8],
        [9, 10, 11, 12, 13, 14]
      ];
      calendar.innerHTML = groups.map((group) => `
        <div class="grid ${group.length === 6 ? 'grid-cols-6' : 'grid-cols-4'} gap-1.5">
          ${group.map((giftDay) => {
            const isClaimed = giftDay <= completedThrough || (claimedToday && giftDay === day);
            const isCurrent = giftDay === day && !claimedToday;
            const preview = renderDailyCheckInReward(giftDay);
            const style = isClaimed
              ? 'border-emerald-400/45 bg-emerald-950/60 text-emerald-100'
              : isCurrent
                ? 'border-amber-300/70 bg-amber-950/65 text-amber-100 ring-1 ring-amber-300/35'
                : 'border-white/10 bg-slate-950/65 text-slate-400';
            return `
              <div class="rounded-xl border ${style} p-1.5 sm:p-2 text-center">
                <div class="text-[9px] sm:text-[10px] font-extrabold">Hari ${giftDay}</div>
                <div class="mt-0.5 text-[10px] sm:text-xs">${isClaimed ? '✅' : isCurrent ? '🎁' : '🔒'}</div>
                <div class="mt-0.5 flex min-h-[13px] items-center justify-center text-[8px] font-bold leading-none opacity-90">${preview}</div>
              </div>`;
          }).join('')}
        </div>`).join('');

      const currentReward = document.getElementById('daily-checkin-current-reward');
      if (currentReward) {
        currentReward.innerHTML = `
          <div class="text-[9px] font-bold uppercase tracking-wide text-slate-400">Hadiah ${claimedToday ? 'yang didapat' : 'hari ini'} • Hari ${day}</div>
          <div class="mt-1 text-sm font-extrabold ${claimedToday ? 'text-emerald-200' : 'text-amber-200'}">${renderDailyCheckInReward(day, reward)}</div>
          ${reward?.type === 'speed' ? `<div class="mt-1 text-[9px] text-slate-300">Disimpan untuk satu proyek pembangunan.</div>` : ''}`;
      }

      if (reward) {
        result.classList.remove('hidden');
        result.innerHTML = `
          <div class="text-xs font-black text-amber-100">Hadiah Hari ${reward.day} berhasil diambil!</div>
          <div class="mt-2 flex items-center justify-center rounded-xl bg-slate-950/50 p-2 text-sm font-extrabold text-emerald-200">${renderDailyCheckInReward(reward.day, reward)}</div>
          ${reward.type === 'speed' ? `<div class="mt-1 text-center text-[9px] text-slate-300">Bonus +${reward.speed}× akan memangkas waktu satu proyek.</div>` : ''}`;
        claimButton.textContent = 'Lanjut Bermain';
        laterButton.classList.add('hidden');
      } else {
        result.classList.add('hidden');
        result.innerHTML = '';
        claimButton.textContent = `🎁 Ambil Hadiah Hari ${day}`;
        laterButton.classList.remove('hidden');
      }
    }

    function maybeShowDailyCheckIn() {
      if (!state.hasSessionStarted || state.dailyCheckInDismissed) return;
      const status = getDailyCheckInStatus();
      if (!status.available) return;
      state.dailyCheckInResult = null;
      const completedThrough = status.continues && status.day > 1 ? status.day - 1 : 0;
      renderDailyCheckIn(status.day, completedThrough);
      document.getElementById('daily-checkin-modal')?.classList.remove('hidden');
    }

    function closeDailyCheckIn() {
      state.dailyCheckInDismissed = true;
      state.dailyCheckInResult = null;
      document.getElementById('daily-checkin-modal')?.classList.add('hidden');
      maybeApplyInitialGameView();
    }

    function claimDailyCheckIn() {
      const status = getDailyCheckInStatus();
      if (!status.available) {
        closeDailyCheckIn();
        return;
      }
      const day = status.day;
      const scheduledReward = DAILY_CHECKIN_REWARDS[day - 1];
      if (!scheduledReward) throw new Error(`Hadiah Daily Check-in Hari ${day} tidak ditemukan.`);
      const reward = { day, type: scheduledReward.type };
      if (scheduledReward.type === 'cash') reward.cash = scheduledReward.amount;
      if (scheduledReward.type === 'gold') reward.gold = 1 + Math.floor(Math.random() * 5);
      if (scheduledReward.type === 'speed') reward.speed = 1 + Math.floor(Math.random() * 5);

      state.dailyCheckIn = { lastDate: status.today, day };
      state.dailyCheckInResult = reward;
      if (reward.type === 'cash') {
        recordTransaction(reward.cash, `Hadiah Daily Check-in Hari ${day}`, 'income', 'bonus');
      } else if (reward.type === 'gold') {
        state.gold += reward.gold;
      } else if (reward.type === 'speed') {
        state.speedBoosts.push(reward.speed);
      }
      updateHUD();
      if (state.blockCardOpen && state.selectedBlockId) {
        const block = state.blocks.find((candidate) => candidate.id === state.selectedBlockId);
        if (block) updateBlockCard(block);
      }
      renderPhoneIfOpen();
      scheduleAutoSave();
      const completedThrough = status.continues && day > 1 ? day - 1 : 0;
      renderDailyCheckIn(day, completedThrough, true, state.dailyCheckInResult);
    }

    function handleDailyCheckInAction() {
      if (state.dailyCheckInResult) closeDailyCheckIn();
      else claimDailyCheckIn();
    }

    function showGameHUD(show) {
      ['hud-top', 'hud-bottom', 'room-labels-layer'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !show);
      });
      if (show) {
        syncHudSafeBounds();
      }
    }

    function maybeApplyInitialGameView() {
      if (!state.pendingInitialGameView) return;
      const dailyCheckInModal = document.getElementById('daily-checkin-modal');
      if (dailyCheckInModal && !dailyCheckInModal.classList.contains('hidden')) return;

      state.pendingInitialGameView = false;
      state.followNpc = null;
      state.mode = 'build';
      state.camGoalPos = null;
      state.camGoalTarget = null;

      // Apply the same initial view as the Blok A HUD button without an animation.
      focusBlock('A', false);
      const target = state.camGoalTarget?.clone() || DEFAULT_CAM_TGT.clone();
      const position = state.camGoalPos?.clone() || target.clone().add(getResponsiveCamOffset());
      state.camGoalPos = null;
      state.camGoalTarget = null;
      const pinnedDistance = getPinnedCameraDistance();
      controls.minDistance = pinnedDistance;
      controls.maxDistance = pinnedDistance;
      camera.position.copy(position);
      controls.target.copy(target);
      controls.update();
      showGameHUD(true);
    }

    function openMainMenu() {
      if (state.hasSessionStarted && !menuPauseStartedAt) {
        menuPauseStartedAt = Date.now();
        menuPauseSpeed = state.timeSpeed || state.settings.defaultSpeed || 10;
      }
      closeAllSideCards();
      if (state.phoneOpen) togglePhone(false);
      state.menuOpen = true;
      releaseGameScreenWakeLock();
      document.getElementById('level-up-modal')?.classList.add('hidden');
      showGameHUD(false);
      refreshMenuSaveUI();
      document.getElementById('main-menu')?.classList.remove('hidden-fade');
    }

    function closeMainMenu() {
      const pausedAt = menuPauseStartedAt;
      const resumeSpeed = menuPauseSpeed;
      menuPauseStartedAt = 0;
      menuPauseSpeed = 10;
      if (pausedAt) {
        advanceOfflineGameClock(pausedAt, resumeSpeed);
        state.timeSpeed = resumeSpeed;
      }
      state.menuOpen = false;
      requestGameScreenWakeLock();
      ensureAnimationLoopRunning({ resetTime: true });
      document.getElementById('main-menu')?.classList.add('hidden-fade');
      showGameHUD(true);
      if (state.settings.ambienceOn) ambience.start();
      updateHUD();
      updateBadge();
      maybeShowDailyCheckIn();
      maybeApplyInitialGameView();
      syncLevelUpRewardHud();
      if (state.randomEvents?.preman?.status === 'offered') {
        if (!state.npcs.some((npc) => npc.isPreman && npc.premanMode === 'demand')) {
          spawnPremanCrew({
            eventId: state.randomEvents.preman.id || `preman-${state.day}`,
            name: state.randomEvents.preman.name || 'Preman Kampung',
            expert: state.randomEvents.preman.tier === 'expert',
            mode: 'demand',
            startAtGate: true
          });
        }
        showPremanDemandModal();
      }
      if (pausedAt && state.pendingMonthlyAdKey) openPnlModal(true);
    }

    function openNewGameNameModal() {
      const input = document.getElementById('new-game-kos-name');
      const error = document.getElementById('new-game-name-error');
      if (input) input.value = '';
      if (error) {
        error.textContent = '';
        error.classList.add('hidden');
      }
      document.getElementById('new-game-name-modal')?.classList.remove('hidden');
      input?.focus();
    }

    function closeNewGameNameModal() {
      document.getElementById('new-game-name-modal')?.classList.add('hidden');
    }

    function confirmNewGameStart() {
      const input = document.getElementById('new-game-kos-name');
      const error = document.getElementById('new-game-name-error');
      const name = normalizeKosName(input?.value);
      if (!name) {
        if (error) {
          error.textContent = 'Nama KOS wajib diisi.';
          error.classList.remove('hidden');
        }
        input?.focus();
        return;
      }

      if (state.hasSessionStarted) {
        try { writeLocalSaveSafely(localSaveBackupStorageKey(), buildSaveData()); } catch (_) {}
        sessionStorage.setItem('jk_new_kos_name', name);
        sessionStorage.setItem('jk_autostart_new', '1');
        window.location.reload();
        return;
      }

      if (state.cachedSaveData) {
        writeLocalSaveSafely(localSaveBackupStorageKey(), state.cachedSaveData);
      }
      updateKosSignboard(name);
      sessionStorage.removeItem('jk_new_kos_name');
      state.hasSessionStarted = true;
      state.forceNextSaveReplace = true;
      state.cachedSaveData = null;
      state.lastSavedAt = null;
      grantWelcomeGoldBonus();
      setSpeed(10);
      if (state.applicants.length === 0) generateApplicant(1.0);
      closeNewGameNameModal();
      state.pendingInitialGameView = true;
      closeMainMenu();
      saveGameNow(false);
      showToast(`✨ Permainan baru dimulai: ${name}!`, 'success');
      showToast('🎁 Bonus pemain baru: 10 Emas sudah masuk ke KosBank.', 'success');
      openGuideModal();
    }

    function startNewGame() {
      if (state.hasSessionStarted) {
        if (!confirm('Mulai permainan baru? Progres saat ini akan direset.')) return;
      } else if (state.cachedSaveData) {
        if (!confirm('Sudah ada save untuk akun ini. Mulai baru dan timpa save lama?')) return;
      }
      openNewGameNameModal();
    }

    function continueSavedGame() {
      if (state.hasSessionStarted) {
        state.pendingInitialGameView = true;
        closeMainMenu();
        return;
      }
      if (!state.cachedSaveData) {
        showToast('Belum ada data tersimpan pada akun ini.', 'warn');
        return;
      }
      const savedGameMinutes = Number(state.cachedSaveData.time?.gameMinutes);
      const ok = applySaveData(state.cachedSaveData);
      if (ok) {
        state.hasSessionStarted = true;
        state.pendingInitialGameView = true;
        closeMainMenu();
        showToast(`✅ Progres ${state.account?.name || 'akun'} berhasil dilanjutkan!`, 'success');
        if (state.cachedSaveNeedsSync || state.account?.provider === 'google' || state.gameMinutes !== savedGameMinutes) saveGameNow(false);
        if (state.pendingMonthlyAdKey) openPnlModal(true);
        else if (getPendingLateRentRooms().length > 0) {
          ensureLateRentWhatsAppAlerts();
          showToast(`⏰ ${getPendingLateRentRooms().length} penyewa menunggak menunggu keputusan di Wassap (Prioritas).`, 'warn');
        }
      }
    }

    function openGuideModal() { document.getElementById('guide-modal')?.classList.remove('hidden'); }
    function closeGuideModal() { document.getElementById('guide-modal')?.classList.add('hidden'); }
    function openSettingModal() {
      applySettings(false);
      document.getElementById('setting-modal')?.classList.remove('hidden');
    }
    function closeSettingModal() { document.getElementById('setting-modal')?.classList.add('hidden'); }

    function openPriorityDeveloperMessage() {
      const chat = state.chats.find((item) => item.id === 'developer-support');
      if (!chat || chat.developerMessageRead) return;
      const message = chat.messages.find((item) => item.kind === 'developerSupport');
      if (message) message.time = fmtChatStamp();
      state.phoneApp = 'wassap';
      state.whatsappView = 'chat';
      state.activeChatId = chat.id;
      togglePhone(true);
    }
