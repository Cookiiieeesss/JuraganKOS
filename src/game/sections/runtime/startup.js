    /* =====================================================================
     * 19. INISIALISASI UTAMA SAAT HALAMAN SELESAI DIMUAT
     * ===================================================================== */
    async function init() {
      const splashStartedAt = performance.now();
      const splashEl = document.getElementById('splash-screen');
      let splashDismissed = false;
      let resolveSplash = null;
      const splashPromise = new Promise((resolve) => { resolveSplash = resolve; });
      const dismissSplash = () => {
        if (splashDismissed) return;
        splashDismissed = true;
        if (splashEl) splashEl.classList.add('hidden-fade');
        if (resolveSplash) resolveSplash();
      };
      if (splashEl) {
        splashEl.addEventListener('click', dismissSplash, { once: true });
      }
      const splashMinMs = 4200;
      const waitSplash = () => {
        if (splashDismissed) return Promise.resolve();
        const remaining = Math.max(0, splashMinMs - (performance.now() - splashStartedAt));
        if (remaining <= 0) return Promise.resolve();
        return Promise.race([
          new Promise((resolve) => setTimeout(resolve, remaining)),
          splashPromise
        ]);
      };
      let authenticated = false;
      try {
        buildEnvironment();
        buildKampungNeighborhood();
        buildRiceFieldsAndMountains();
        initBlocks();
        cacheNpcEnvironmentCollisionBoxes();
        initNPCsAndTraffic();
        updateLighting(state.lightingTime, 0);
        wireEvents();
        syncHudSafeBounds();
        updateHUD();
        updateBadge();
        generateApplicant(1.0); // 1 pelamar awal siap dicek di HP Juragan
        setStatus('Memulihkan sesi akun...', 88);
        authenticated = await detectClientIpAndLoadMeta();
        if (authenticated) {
          setStatus('Sesi dipulihkan. Membuka menu utama...', 100);
        } else {
          setStatus('Menyiapkan Login Google...', 92);
          try {
            await configureGoogleSignIn(() => setStatus('Google siap. Menyiapkan pilihan masuk...', 98));
            setStatus('Login siap. Pilih Google atau Guest.', 100);
          } catch (err) {
            showGoogleSignInUnavailable(err);
            setStatus('Google belum tersedia. Login Guest siap.', 100);
          }
        }
        renderer.render(scene, camera);
      } catch (err) {
        showFatalError(err?.message || err);
      } finally {
        await waitSplash();
        dismissSplash();
        const ls = document.getElementById('loading-screen');
        if (ls) setTimeout(() => ls.classList.add('hidden-fade'), 450);

        if (!authenticated || !state.account) {
          document.getElementById('auth-screen')?.classList.remove('hidden');
        } else if (state.pendingMonthlyAdKey) {
          state.hasSessionStarted = true;
          openPnlModal(true);
        } else if (sessionStorage.getItem('jk_autostart_new') === '1') {
          sessionStorage.removeItem('jk_autostart_new');
          const pendingKosName = getPendingKosName();
          if (pendingKosName) {
            sessionStorage.removeItem('jk_new_kos_name');
            updateKosSignboard(pendingKosName);
            state.hasSessionStarted = true;
            state.cachedSaveData = null;
            grantWelcomeGoldBonus();
            setSpeed(10);
            state.pendingInitialGameView = true;
            closeMainMenu();
            saveGameNow(false);
            showToast(`✨ Permainan baru dimulai: ${pendingKosName}!`, 'success');
            showToast('🎁 Bonus pemain baru: 10 Emas sudah masuk ke KosBank.', 'success');
            openGuideModal();
          } else {
            openMainMenu();
            startNewGame();
          }
        } else {
          openMainMenu();
        }
      }
      window.addEventListener('beforeunload', () => {
        if (state.hasSessionStarted && state.settings.autoSave) {
          try { localStorage.setItem(localSaveStorageKey(), JSON.stringify(buildSaveData())); }
          catch (err) { console.warn('Cadangan save lokal tidak dapat ditulis saat keluar.', err); }
        }
      });
      if (authenticated && !state.menuOpen) {
        if (animationFrameId === null) animationFrameId = requestAnimationFrame(animate);
      } else {
        renderer.render(scene, camera);
      }
    }

    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
    window.addEventListener('juragankos:privacy-options', (event) => {
      document.getElementById('set-ad-privacy-btn')?.classList.toggle('hidden', !event.detail?.required);
    });
