    /* =====================================================================
     * 15. HUD, LABEL KAMAR, NPC CARD, & HP JURAGAN
     * ===================================================================== */
    let _hudLabelMinY = 0;
    let _hudLabelMaxY = 0;
    const _roomLabelProjVec = new THREE.Vector3();

    function syncHudSafeBounds() {
      const topEl = document.getElementById('hud-top');
      const botEl = document.getElementById('hud-bottom');
      const phoneShell = document.getElementById('phone-shell');
      const viewportHeight = Math.max(1, window.visualViewport?.height ?? window.innerHeight);
      const activeElement = document.activeElement;
      const phoneInputFocused = state.phoneOpen && phoneShell?.contains(activeElement)
        && (activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement);
      if (phoneInputFocused && state.phoneBaseViewportHeight - viewportHeight > 120) return;
      const debtSummaryEl = document.getElementById('hud-debt-summary');
      const monthlyDebtCardEl = document.getElementById('hud-monthly-debt-card');
      const taxCardEl = document.getElementById('hud-tax-card');
      const collectAllRentEl = document.getElementById('hud-collect-all-rent');
      const claimAllMissionsEl = document.getElementById('hud-claim-all-missions');
      const missionHudEl = document.getElementById('hud-missions-panel');
      const tickerEl = document.getElementById('hud-action-ticker');
      const hudTopVisible = Boolean(topEl && !topEl.classList.contains('hidden'));
      const debtRect = hudTopVisible && debtSummaryEl ? debtSummaryEl.getBoundingClientRect() : null;
      const topRect = hudTopVisible && topEl ? topEl.getBoundingClientRect() : null;
      if (hudTopVisible && debtSummaryEl && debtRect && topRect) {
        const buttonTop = debtRect.height > 0 ? `${Math.ceil(debtSummaryEl.offsetTop + debtRect.height + 6)}px` : '';
        if (collectAllRentEl) {
          if (buttonTop) collectAllRentEl.style.top = buttonTop;
          const monthlyRect = monthlyDebtCardEl?.getBoundingClientRect();
          if (monthlyRect && monthlyRect.width > 0) {
            collectAllRentEl.style.width = `${Math.floor(monthlyRect.width)}px`;
          }
        }
        if (claimAllMissionsEl) {
          if (buttonTop) claimAllMissionsEl.style.top = buttonTop;
          const taxRect = taxCardEl?.getBoundingClientRect();
          if (taxRect && taxRect.width > 0) {
            claimAllMissionsEl.style.left = `${Math.round(taxRect.left - topRect.left - (topEl.clientLeft || 0))}px`;
            claimAllMissionsEl.style.width = `${Math.floor(taxRect.width)}px`;
          }
        }
      }
      const collectVisible = Boolean(collectAllRentEl && !collectAllRentEl.classList.contains('hidden'));
      const claimVisible = Boolean(claimAllMissionsEl && !claimAllMissionsEl.classList.contains('hidden'));
      const collectRect = collectVisible ? collectAllRentEl.getBoundingClientRect() : null;
      const claimRect = claimVisible ? claimAllMissionsEl.getBoundingClientRect() : null;
      if (tickerEl && !tickerEl.classList.contains('hidden')) {
        if (hudTopVisible && debtRect && debtRect.height > 0 && topRect) {
          const rowViewportTop = Math.ceil(debtRect.bottom + 6);
          const rowGap = window.innerWidth <= 640 ? 6 : 8;
          const leftBound = topRect.left + (topEl.clientLeft || 0);
          const rightBound = topRect.right - (topEl.clientLeft || 0);
          const occupied = [];
          if (collectRect && collectRect.width > 0) occupied.push([collectRect.left, collectRect.right]);
          if (claimRect && claimRect.width > 0) occupied.push([claimRect.left, claimRect.right]);
          occupied.sort((a, b) => a[0] - b[0]);

          const freeSegments = [];
          let cursor = leftBound;
          for (const [occStart, occEnd] of occupied) {
            const segEnd = Math.min(rightBound, occStart - rowGap);
            if (segEnd > cursor) freeSegments.push([cursor, segEnd]);
            cursor = Math.max(cursor, occEnd + rowGap);
          }
          if (rightBound > cursor) freeSegments.push([cursor, rightBound]);

          let bestStart = leftBound;
          let bestEnd = rightBound;
          let bestWidth = -1;
          for (const [segStart, segEnd] of freeSegments) {
            const segW = segEnd - segStart;
            if (segW > bestWidth) {
              bestWidth = segW;
              bestStart = segStart;
              bestEnd = segEnd;
            }
          }
          const finalWidth = Math.max(48, Math.floor(bestEnd - bestStart));
          const rowHeight = Math.max(
            collectRect?.height || 0,
            claimRect?.height || 0
          );
          tickerEl.style.top = `${Math.max(54, Math.min(340, rowViewportTop))}px`;
          tickerEl.style.left = `${Math.round(bestStart)}px`;
          tickerEl.style.right = 'auto';
          tickerEl.style.width = `${finalWidth}px`;
          tickerEl.style.height = rowHeight > 0 ? `${Math.max(28, Math.ceil(rowHeight))}px` : '';
          tickerEl.classList.toggle('ticker-compact', finalWidth < 220);
        } else {
          const fallbackTop = hudTopVisible && topRect ? Math.ceil(topRect.bottom + 8) : 76;
          tickerEl.style.top = `${Math.max(54, Math.min(340, fallbackTop))}px`;
          tickerEl.style.left = '';
          tickerEl.style.right = '';
          tickerEl.style.width = '';
          tickerEl.style.height = '';
          tickerEl.classList.remove('ticker-compact');
        }
      }
      let topH = hudTopVisible && topRect
        ? Math.ceil(Math.max(
          topRect.bottom,
          debtRect?.bottom || 0,
          collectRect?.bottom || 0,
          claimRect?.bottom || 0,
          tickerEl && !tickerEl.classList.contains('hidden') ? tickerEl.getBoundingClientRect().bottom : 0
        ) + 8)
        : 76;
      if (missionHudEl && state.missionHudOpen) {
        const missionAnchorBottom = Math.max(
          debtRect?.bottom || 0,
          collectRect?.bottom || 0,
          claimRect?.bottom || 0,
          tickerEl && !tickerEl.classList.contains('hidden') ? tickerEl.getBoundingClientRect().bottom : 0
        );
        missionHudEl.style.top = `${Math.ceil(missionAnchorBottom + 8)}px`;
        topH = Math.max(topH, Math.ceil(missionHudEl.getBoundingClientRect().bottom + 8));
      }
      const botH = botEl && !botEl.classList.contains('hidden') ? Math.ceil(viewportHeight - botEl.getBoundingClientRect().top + 8) : 76;
      const botSafe = Math.max(54, Math.min(200, botH));
      const maxTopSafe = Math.max(54, viewportHeight - botSafe - 48);
      const topSafe = Math.max(54, Math.min(maxTopSafe, topH));
      _hudLabelMinY = topSafe + 2;
      _hudLabelMaxY = viewportHeight - botSafe;
      document.documentElement.style.setProperty('--hud-top-safe', `${topSafe}px`);
      document.documentElement.style.setProperty('--hud-bottom-safe', `${botSafe}px`);
      const constructionHud = document.getElementById('construction-hud');
      const toastContainer = document.getElementById('toast-container');
      const walkHint = document.getElementById('walk-hint');
      const constructionBottom = constructionHud && !constructionHud.classList.contains('hidden')
        ? Math.ceil(constructionHud.getBoundingClientRect().bottom)
        : 0;
      const floatingTop = constructionBottom > 0 ? `${constructionBottom + 6}px` : '';
      if (toastContainer) toastContainer.style.top = floatingTop;
      if (walkHint) walkHint.style.top = floatingTop;

      const availH = Math.max(120, viewportHeight - topSafe - botSafe - 12);
      const ph = phoneShell;
      if (ph) {
        const isMobileViewport = window.innerWidth <= 640;
        // Kunci ukuran HP agar tidak mengecil saat HUD COLLECT / ticker / konstruksi muncul;
        // di web mobile, HUD COLLECT dan ticker berada di belakang HP (z-index lebih rendah).
        const desktopBaseTop = topEl && !topEl.classList.contains('hidden')
          ? Math.ceil(topEl.getBoundingClientRect().bottom + 12)
          : 76;
        const phoneHeightLimit = isMobileViewport
          ? Math.min(560, Math.round(viewportHeight * 0.74), viewportHeight - botSafe - 12)
          : Math.min(560, viewportHeight - desktopBaseTop - botSafe - 12);
        const shellHeight = Math.max(240, phoneHeightLimit);
        const maxWidth = Math.max(160, Math.min(window.innerWidth - 16, isMobileViewport ? 310 : 356));
        const shellWidth = isMobileViewport
          ? maxWidth
          : Math.min(maxWidth, Math.max(240, shellHeight * 0.64));
        ph.style.width = `${shellWidth}px`;
        ph.style.height = `${shellHeight}px`;
        ph.style.maxHeight = `${shellHeight}px`;
      }
      ['npc-card', 'block-card', 'kavling-card', 'security-card'].forEach((id) => {
        const c = document.getElementById(id);
        if (c) c.style.maxHeight = `${availH}px`;
      });
    }

    function updateConstructionHUD() {
      const hud = document.getElementById('construction-hud');
      if (!hud) return;
      const activeBlocks = state.blocks.filter((block) => block.building);
      if (activeBlocks.length === 0) {
        if (!hud.classList.contains('hidden')) {
          hud.classList.add('hidden');
          hud.replaceChildren();
          hud.dataset.signature = '';
          syncHudSafeBounds();
        }
        return;
      }

      const wasHidden = hud.classList.contains('hidden');
      const signature = activeBlocks
        .map((block) => `${block.id}:${block.buildRoomCount}:${formatConstructionTime(block.buildLeft)}`)
        .join('|');
      if (hud.dataset.signature === signature) return;
      hud.dataset.signature = signature;
      const activeById = new Map(activeBlocks.map((block) => [block.id, block]));
      document.querySelectorAll('[data-build-countdown]').forEach((countdown) => {
        const block = activeById.get(countdown.dataset.buildCountdown);
        if (block) countdown.textContent = formatConstructionTime(block.buildLeft);
      });
      hud.classList.remove('hidden');
      hud.innerHTML = activeBlocks.map((block) => {
        const duration = BUILD_SECONDS * block.buildRoomCount / (block.buildSpeedMultiplier || 1);
        const progress = Math.round((1 - Math.max(0, block.buildLeft) / duration) * 100);
        const stageLabel = getBlockBuildStageLabel(progress / 100);
        return `
          <div class="hud-pill rounded-2xl border border-amber-400/35 px-3 py-2">
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="truncate text-[10px] font-bold text-amber-200">🏗️ ${block.name} • ${block.buildRoomCount} kamar${block.buildSpeedMultiplier > 1 ? ` • ⚡${block.buildSpeedMultiplier}×` : ''}</div>
                <div class="truncate text-[9px] text-slate-300">👷 3 Tukang • ${stageLabel}</div>
              </div>
              <span class="shrink-0 font-mono text-base font-black tabular-nums text-white">${formatConstructionTime(block.buildLeft)}</span>
            </div>
            <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-700/80">
              <div class="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-[width] duration-300" style="width:${Math.max(0, Math.min(100, progress))}%"></div>
            </div>
          </div>`;
      }).join('');
      if (wasHidden) syncHudSafeBounds();
    }

    function updateHUD() {
      ensureDailyMissionBoard();
      updateDailyMissionProgress({ notify: false, persist: false, render: false });
      const playerLevel = getPlayerLevel(state.progression.xp);
      const xpProgress = getLevelProgress(state.progression.xp);
      const levelEl = document.getElementById('hud-level');
      const xpLabelEl = document.getElementById('hud-xp-label');
      const xpBarEl = document.getElementById('hud-xp-bar');
      if (levelEl) levelEl.textContent = String(playerLevel);
      if (xpLabelEl) xpLabelEl.textContent = `${xpProgress}/${XP_PER_LEVEL} XP`;
      if (xpBarEl) xpBarEl.style.width = `${xpProgress / XP_PER_LEVEL * 100}%`;
      const mEl = document.getElementById('hud-money');
      if (mEl) mEl.textContent = fmtRp(state.money);
      const goldEl = document.getElementById('hud-gold');
      if (goldEl) goldEl.textContent = String(state.gold);
      const goldTrendEl = document.getElementById('hud-gold-trend');
      const goldTrend = getGoldMarketTrend();
      if (goldTrendEl) {
        const trend = {
          up: { text: '▲', className: 'text-emerald-300', label: 'Harga emas game naik' },
          down: { text: '▼', className: 'text-rose-300', label: 'Harga emas game turun' },
          flat: { text: '•', className: 'text-slate-300', label: 'Harga emas game stabil' }
        }[goldTrend];
        goldTrendEl.textContent = trend.text;
        goldTrendEl.className = `text-[8px] font-black ${trend.className}`;
        goldTrendEl.title = trend.label;
      }
      const rentableRooms = getRentableRoomCount();
      const occ = state.rooms.filter((r) => r.tenant && !r.bankSeized).length;
      const occEl = document.getElementById('hud-occ');
      if (occEl) occEl.textContent = `${occ}/${rentableRooms}`;
      const repEl = document.getElementById('hud-rep');
      if (repEl) repEl.textContent = state.reputation.toFixed(1);

      const monthlyPaymentEl = document.getElementById('hud-monthly-payment');
      const monthlyTaxDue = getMonthlyTaxDue();
      if (monthlyPaymentEl) monthlyPaymentEl.textContent = 'Rp ' + fmtRp(getMonthlyDebtDue() + monthlyTaxDue);
      const monthlyTaxEl = document.getElementById('hud-tax-due');
      if (monthlyTaxEl) monthlyTaxEl.textContent = 'Rp ' + fmtRp(monthlyTaxDue);
      const totalDebtEl = document.getElementById('hud-total-debt');
      if (totalDebtEl) totalDebtEl.textContent = 'Rp ' + fmtRp(getTotalOutstandingDebt());
      const collectAllRentButton = document.getElementById('hud-collect-all-rent');
      const pendingRentCount = state.pendingRentBills.length;
      const pendingRentTotal = getPendingRentTotal();
      let safeBoundsDirty = false;
      if (collectAllRentButton) {
        const wasHidden = collectAllRentButton.classList.contains('hidden');
        collectAllRentButton.classList.toggle('hidden', pendingRentCount === 0);
        collectAllRentButton.disabled = pendingRentCount === 0;
        safeBoundsDirty = wasHidden !== (pendingRentCount === 0);
        collectAllRentButton.setAttribute(
          'aria-label',
          `Kolek semua ${pendingRentCount} tagihan kos, total Rp ${fmtRp(pendingRentTotal)}`
        );
        const countEl = document.getElementById('hud-rent-bill-count');
        const totalEl = document.getElementById('hud-rent-bill-total');
        if (countEl) countEl.textContent = `(${pendingRentCount})`;
        if (totalEl) totalEl.textContent = `Rp ${fmtRp(pendingRentTotal)}`;
      }
      const claimAllMissionsButton = document.getElementById('hud-claim-all-missions');
      const claimableMissions = state.progression.missions.filter((item) => item?.completed && !item.claimed);
      const claimableMissionCount = claimableMissions.length;
      const claimableMissionTotal = claimableMissions.reduce((sum, item) => sum + Math.max(0, Number(item.reward) || 0), 0);
      const claimableMissionXp = claimableMissions.reduce((sum, item) => sum + Math.max(0, Number(item.xpReward) || 0), 0);
      if (claimAllMissionsButton) {
        const wasHidden = claimAllMissionsButton.classList.contains('hidden');
        claimAllMissionsButton.classList.toggle('hidden', claimableMissionCount === 0);
        claimAllMissionsButton.disabled = claimableMissionCount === 0;
        if (wasHidden !== (claimableMissionCount === 0)) safeBoundsDirty = true;
        claimAllMissionsButton.setAttribute(
          'aria-label',
          `Klaim semua ${claimableMissionCount} misi selesai, total Rp ${fmtRp(claimableMissionTotal)} dan +${claimableMissionXp} XP`
        );
        const mCountEl = document.getElementById('hud-mission-claim-count');
        const mTotalEl = document.getElementById('hud-mission-claim-total');
        if (mCountEl) mCountEl.textContent = `(${claimableMissionCount})`;
        if (mTotalEl) mTotalEl.textContent = `Rp ${fmtRp(claimableMissionTotal)}`;
      }
      const dEl = document.getElementById('hud-day');
      if (dEl) dEl.textContent = fmtShortDate(state.month, state.dayOfMonth);
      const cEl = document.getElementById('hud-clock');
      const clockStr = fmtDayClock(state.gameMinutes);
      if (cEl) cEl.textContent = clockStr;
      const phClock = document.getElementById('ph-status-time');
      if (phClock) phClock.textContent = `${fmtShortDate(state.month, state.dayOfMonth)} • ${clockStr}`;
      const bar = document.getElementById('hud-sec-bar');
      if (bar) bar.style.width = `${(getDayMinutes(state.gameMinutes) / MINUTES_PER_DAY) * 100}%`;

      const promoPill = document.getElementById('hud-promo-pill');
      const promoTxt = document.getElementById('hud-promo-text');
      if (promoPill && promoTxt) {
        if (state.activePromos.length > 0) {
          promoPill.classList.remove('hidden');
          promoTxt.textContent = `${state.activePromos.length} Promo • ${Math.ceil(state.activePromos[0].left)}d`;
        } else promoPill.classList.add('hidden');
      }

      // Titik status pada tombol Blok A-E
      state.blocks.forEach((b) => {
        const dot = document.getElementById(`blk-dot-${b.id}`);
        if (!dot) return;
        dot.className = b.building
          ? 'w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping'
          : getBlockRoomCount(b) > 0
            ? 'w-1.5 h-1.5 rounded-full bg-emerald-400'
            : 'w-1.5 h-1.5 rounded-full bg-amber-400';
      });
      updateActionTicker();
      updateConstructionHUD();
      if (safeBoundsDirty) syncHudSafeBounds();
    }

    function getPendingActionAlerts() {
      const alerts = [];
      const fullTrash = getFullTrashCenterBlocks();
      const trashPickup = state.randomEvents?.trashPickup;
      const pickupBusy = trashPickup && trashPickup.status !== 'idle';
      if (fullTrash.length && !pickupBusy) {
        const tcCost = calculateTrashPickupCost(fullTrash.length);
        alerts.push({
          key: `tc:${fullTrash.map((b) => b.id).join(',')}:${tcCost}`,
          text: `🗑️ Trash Center ${formatBlockIdList(fullTrash.map((b) => b.id))} PENUH! Panggil Tukang Sampah (Rp ${fmtRp(tcCost)})`,
          action: () => openTrashCollectorChat()
        });
      }
      const theftRoom = state.rooms.find((r) => r.motorTheftPending && r.tenant);
      if (theftRoom) {
        alerts.push({
          key: `theft:${theftRoom.label}`,
          text: `🚨 Motor ${theftRoom.tenant.name} (${theftRoom.label}) hilang! Pilih Ganti Rugi atau Biarkan Pindah di Wassap`,
          action: () => {
            state.phoneApp = 'wassap';
            state.activeChatId = theftRoom.tenant.id;
            state.whatsappView = 'chat';
            togglePhone(true);
          }
        });
      }
      const wedding = state.randomEvents?.wedding;
      if (wedding?.status === 'offered') {
        alerts.push({
          key: `wedding:${wedding.id}`,
          text: `💒 Tawaran sewa halaman hajatan Rp 20.000.000,- menunggu jawaban di Wassap!`,
          action: () => {
            state.phoneApp = 'wassap';
            state.activeChatId = 'wedding-rental';
            state.whatsappView = 'chat';
            togglePhone(true);
          }
        });
      }
      const romance = state.randomEvents?.romance;
      if (romance && ['pending_choice', 'marriage_decision'].includes(romance.status) && romance.chatId) {
        alerts.push({
          key: `romance:${romance.id}:${romance.status}`,
          text: romance.status === 'marriage_decision'
            ? '💍 Pasangan penyewa ingin menikah & tinggal bersama (+25% sewa) — ambil keputusan di Wassap!'
            : '💗 Cerita hati penyewa menunggu tanggapanmu di Wassap!',
          action: () => {
            state.phoneApp = 'wassap';
            state.activeChatId = romance.chatId;
            state.whatsappView = 'chat';
            togglePhone(true);
          }
        });
      }
      if (state.randomEvents?.preman?.status === 'offered') {
        const premanAmount = typeof getPremanDemandAmount === 'function' ? getPremanDemandAmount(state.randomEvents.preman) : PREMAN_DEMAND_AMOUNT;
        const premanTierLabel = state.randomEvents.preman.tier === 'expert' ? ' (Expert • 2 orang)' : '';
        alerts.push({
          key: `preman:${state.randomEvents.preman.id}`,
          text: `⚠️ ${state.randomEvents.preman.name || 'Preman'}${premanTierLabel} meminta jatah Rp ${fmtRp(premanAmount)} di gerbang — ambil keputusan segera!`,
          action: () => showPremanDemandModal()
        });
      }
      const lateRooms = state.rooms.filter((r) => r.tenant?.rentDecisionPending);
      lateRooms.forEach((lateRoom) => {
        const lateCount = getTenantArrearsCount(lateRoom.tenant);
        alerts.push({
          key: `late:${lateRoom.label}`,
          text: `⏰ Penyewa ${lateRoom.tenant.name} (${lateRoom.label}) menunggak Rp ${fmtRp(lateRoom.tenant.rentArrears)}${lateCount > 0 ? ` (${lateCount}× menunggak)` : ''} — putuskan di Wassap!`,
          action: () => openLateRentChat(lateRoom.label)
        });
      });
      const seizedRooms = state.rooms.filter((r) => r.bankSeized);
      if (seizedRooms.length) {
        alerts.push({
          key: `seized:${seizedRooms.map((r) => r.label).join(',')}`,
          text: `🔒 Kamar ${seizedRooms.map((r) => r.label).join(', ')} Disita Bank — tebus di KosBank → Kamar`,
          action: () => {
            state.phoneApp = 'bank';
            state.bankTab = 'kamar';
            togglePhone(true);
          }
        });
      }
      return alerts;
    }

    function updateActionTicker() {
      const tickerEl = document.getElementById('hud-action-ticker');
      const trackEl = document.getElementById('hud-action-ticker-track');
      if (!tickerEl || !trackEl) return;
      const topEl = document.getElementById('hud-top');
      if (state.menuOpen || (topEl && topEl.classList.contains('hidden'))) {
        if (!tickerEl.classList.contains('hidden')) {
          tickerEl.classList.add('hidden');
          tickerEl.dataset.sig = '';
        }
        return;
      }
      const alerts = getPendingActionAlerts();
      if (!alerts.length) {
        if (!tickerEl.classList.contains('hidden')) {
          tickerEl.classList.add('hidden');
          tickerEl.dataset.sig = '';
          syncHudSafeBounds();
        }
        return;
      }
      const sig = alerts.map((a) => a.key).join('|');
      const wasHidden = tickerEl.classList.contains('hidden');
      if (tickerEl.dataset.sig !== sig) {
        tickerEl.dataset.sig = sig;
        const segmentHtml = alerts.map((a) => `<span>${escapeHtml(a.text)}</span>`).join('<span class="text-rose-400">•</span>');
        trackEl.innerHTML = `<span class="hud-ticker-seg">${segmentHtml}</span><span class="hud-ticker-seg" aria-hidden="true">${segmentHtml}</span>`;
        const totalChars = alerts.reduce((sum, a) => sum + a.text.length, 0);
        const durSec = Math.max(14, Math.min(38, Math.round(totalChars * 0.2)));
        trackEl.style.animationDuration = `${durSec}s`;
      }
      tickerEl.onclick = () => {
        const current = getPendingActionAlerts();
        if (current[0]?.action) current[0].action();
      };
      tickerEl.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const current = getPendingActionAlerts();
          if (current[0]?.action) current[0].action();
        }
      };
      tickerEl.classList.remove('hidden');
      tickerEl.title = `Klik untuk menindaklanjuti: ${alerts[0].text}`;
      if (wasHidden) syncHudSafeBounds();
    }

    function updateBadge() {
      const unreadChats = state.chats.reduce((s, c) => s + (c.unread || 0), 0);
      const total = unreadChats + Math.max(0, Number(state.applicantsUnread) || 0);
      const b = document.getElementById('hp-badge');
      if (!b) return;
      if (total > 0) { b.textContent = total > 99 ? '99+' : String(total); b.classList.remove('hidden'); }
      else b.classList.add('hidden');
    }

    function getTenantComfort(room) {
      if (!room?.tenant) return 0;
      const assetPoints = getRoomAssetComfortPoints(room.upgrades);
      const securityPoints = typeof getSecurityComfortBonus === 'function'
        ? getSecurityComfortBonus()
        : [0, 8, 15, 22][Math.max(0, Math.min(3, Number(state.securityLevel) || 0))] + (state.securityHired ? 6 : 0) + (state.portalLevel > 0 ? 3 : 0);
      const block = state.blocks.find((item) => item.id === room.blockId);
      const cleanlinessPoints = Math.max(0, 10 - (room.trashPiles?.length || 0) * 4) + (block?.trashCenterPurchased ? 3 : 0);
      const privacyPoints = room.guestViolation ? 0 : 10;
      return Math.max(0, Math.min(100, 15 + assetPoints + securityPoints + cleanlinessPoints + privacyPoints));
    }

    function getTenantSatisfaction(room, tenant = room?.tenant) {
      if (!room?.tenant || !tenant) return 0;
      const base = Number.isFinite(Number(tenant.satisfaction))
        ? Number(tenant.satisfaction)
        : (Number(tenant.mood) || 92);
      const upgradeBonus = getRoomAssetSatisfactionBonus(room.upgrades);
      const trashPenalty = Math.min(30, (room.trashPiles?.length || 0) * 10);
      const issuePenalty = (room.guestViolation ? 18 : 0) + (tenant.rentArrears > 0 ? 10 : 0);
      const securityBonus = typeof getSecuritySatisfactionBonus === 'function'
        ? getSecuritySatisfactionBonus()
        : (state.securityHired ? 4 : state.securityLevel > 0 ? 2 : 0);
      return Math.max(0, Math.min(100, Math.round(base + upgradeBonus + securityBonus - trashPenalty - issuePenalty)));
    }

    function getTenantMarriageInfo(room, npc = room?.tenant) {
      if (room?.tenant && room?.coTenant) {
        const spouse = npc === room.coTenant ? room.tenant : room.coTenant;
        return {
          status: 'cohabiting',
          label: `Menikah • Tinggal Bersama di ${room.label}`,
          couple: `${room.tenant.name} & ${room.coTenant.name}`,
          spouseName: spouse?.name || 'Pasangan',
          roomLabel: room.label
        };
      }
      const romance = state.randomEvents?.romance;
      if (npc && romance && ['cohabiting', 'married_separate'].includes(romance.status)
        && (romance.tenantAId === npc.id || romance.tenantBId === npc.id)) {
        const spouseId = romance.tenantAId === npc.id ? romance.tenantBId : romance.tenantAId;
        const spouseRoom = typeof getTenantRoomById === 'function' ? getTenantRoomById(spouseId) : null;
        const spouse = spouseRoom && typeof getTenantById === 'function' ? getTenantById(spouseRoom, spouseId) : null;
        const cohabiting = romance.status === 'cohabiting';
        return {
          status: romance.status,
          label: cohabiting
            ? `Menikah • Tinggal Bersama di ${spouseRoom?.label || room?.label || '-'}`
            : `Menikah • Tinggal Terpisah${spouseRoom?.label ? ` (pasangan di ${spouseRoom.label})` : ''}`,
          couple: `${npc.name} & ${spouse?.name || npc.spouseName || 'Pasangan'}`,
          spouseName: spouse?.name || npc.spouseName || 'Pasangan',
          roomLabel: spouseRoom?.label || room?.label || '-'
        };
      }
      if (npc?.maritalStatus === 'married_cohabiting') {
        return {
          status: 'cohabiting',
          label: `Menikah • Tinggal Bersama di ${room?.label || npc.roomLabel || '-'}`,
          couple: `${npc.name} & ${npc.spouseName || 'Pasangan'}`,
          spouseName: npc.spouseName || 'Pasangan',
          roomLabel: room?.label || npc.roomLabel || '-'
        };
      }
      if (npc?.maritalStatus === 'married_separate') {
        return {
          status: 'married_separate',
          label: 'Menikah • Tinggal Terpisah',
          couple: `${npc.name} & ${npc.spouseName || 'Pasangan'}`,
          spouseName: npc.spouseName || 'Pasangan',
          roomLabel: room?.label || npc.roomLabel || '-'
        };
      }
      return null;
    }

    function openTrashCollectorChat() {
      ensureTrashCollectorChat();
      state.phoneApp = 'wassap';
      state.activeChatId = TRASH_COLLECTOR_CHAT_ID;
      state.whatsappView = 'chat';
      togglePhone(true);
    }

    function updateTrashCenterLabels(minY, maxY, vw, vh) {
      const layer = document.getElementById('trash-labels-layer');
      if (!layer) return;
      const fullBlocks = state.blocks.filter((b) => b.trashCenterPurchased && b.trashCenterFull && b.trashCenter);
      while (layer.children.length > fullBlocks.length) layer.lastChild.remove();
      fullBlocks.forEach((block, i) => {
        let el = layer.children[i];
        if (!el) {
          el = document.createElement('button');
          el.type = 'button';
          el.className = 'tc-full-tag';
          el.onclick = () => openTrashCollectorChat();
          layer.appendChild(el);
        }
        if (el.dataset.blockId !== block.id) {
          el.dataset.blockId = block.id;
          el.textContent = '🗑️ Full';
          el.title = `Trash Center Blok ${block.id} penuh — klik untuk chat Tukang Sampah`;
          el.setAttribute('aria-label', el.title);
        }
        _roomLabelProjVec.set(block.trashCenter.position.x, 2.55, block.trashCenter.position.z);
        _roomLabelProjVec.project(camera);
        if (_roomLabelProjVec.z > 1 || _roomLabelProjVec.z < -1) {
          if (el.dataset.vis !== '0') { el.dataset.vis = '0'; el.style.display = 'none'; }
          return;
        }
        const sx = Math.round((_roomLabelProjVec.x * 0.5 + 0.5) * vw * 2) / 2;
        const sy = Math.round((-_roomLabelProjVec.y * 0.5 + 0.5) * vh * 2) / 2;
        if (sx < 24 || sx > vw - 24 || sy < minY || sy > maxY) {
          if (el.dataset.vis !== '0') { el.dataset.vis = '0'; el.style.display = 'none'; }
          return;
        }
        if (el.dataset.vis !== '1') { el.dataset.vis = '1'; el.style.display = 'inline-flex'; }
        const sxStr = String(sx);
        const syStr = String(sy);
        if (el.dataset.lastX !== sxStr || el.dataset.lastY !== syStr) {
          el.dataset.lastX = sxStr;
          el.dataset.lastY = syStr;
          el.style.left = `${sx}px`;
          el.style.top = `${sy}px`;
        }
      });
    }

    function updateRoomLabels() {
      const layer = document.getElementById('room-labels-layer');
      if (!layer) return;
      let minY = _hudLabelMinY;
      let maxY = _hudLabelMaxY;
      if (minY <= 0 || maxY <= 0) {
        const topEl = document.getElementById('hud-top');
        const botEl = document.getElementById('hud-bottom');
        minY = Math.max(
          topEl ? topEl.getBoundingClientRect().bottom : 60,
          document.getElementById('hud-debt-summary')?.getBoundingClientRect().bottom || 0,
          document.getElementById('hud-collect-all-rent')?.getBoundingClientRect().bottom || 0,
          state.missionHudOpen ? document.getElementById('hud-missions-panel')?.getBoundingClientRect().bottom || 0 : 0
        ) + 10;
        maxY = (botEl ? botEl.getBoundingClientRect().top : window.innerHeight - 60) - 8;
        _hudLabelMinY = minY;
        _hudLabelMaxY = maxY;
      }

      const pendingByRoom = new Map();
      state.pendingRentBills.forEach((bill) => {
        const entry = pendingByRoom.get(bill.roomLabel) || { amount: 0, count: 0 };
        entry.amount += Number(bill.amount) || 0;
        entry.count++;
        pendingByRoom.set(bill.roomLabel, entry);
      });
      const selRooms = state.showAllRoomHud
        ? state.rooms
        : state.rooms.filter((r) => r.blockId === state.selectedBlockId);
      while (layer.children.length > selRooms.length) layer.lastChild.remove();
      const items = [];
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      selRooms.forEach((rm, i) => {
        let el = layer.children[i];
        if (!el) {
          el = document.createElement('button');
          el.className = 'room-tag';
          const label = document.createElement('span');
          const rent = document.createElement('span');
          rent.className = 'room-tag-rent hidden';
          el.append(label, rent);
          el.onclick = () => {
            const targetLabel = el.dataset.roomLabel;
            if (!targetLabel) return;
            const rm = state.rooms.find((r) => r.label === targetLabel);
            if (!rm) return;
            const hasPendingRent = state.pendingRentBills.some((bill) => bill.roomLabel === targetLabel && (Number(bill.amount) || 0) > 0);
            if (hasPendingRent) collectPendingRent(rm.label);
            showNpcCard(rm.tenant || rm.coTenant || null, rm);
          };
          layer.appendChild(el);
        }
        _roomLabelProjVec.set(rm.cx, FLOOR_Y + 3.1, rm.blockZ + 0.5);
        _roomLabelProjVec.project(camera);
        if (_roomLabelProjVec.z > 1 || _roomLabelProjVec.z < -1) {
          if (el.dataset.vis !== '0') { el.dataset.vis = '0'; el.style.display = 'none'; }
          return;
        }
        const sx = Math.round((_roomLabelProjVec.x * 0.5 + 0.5) * vw * 2) / 2;
        const sy = Math.round((-_roomLabelProjVec.y * 0.5 + 0.5) * vh * 2) / 2;
        if (sx < 40 || sx > vw - 40 || sy < minY || sy > maxY) {
          if (el.dataset.vis !== '0') { el.dataset.vis = '0'; el.style.display = 'none'; }
          return;
        }
        if (el.dataset.vis !== '1') { el.dataset.vis = '1'; el.style.display = 'flex'; }
        el.dataset.roomLabel = rm.label;
        const hasWarn = rm.guestViolation || rm.trashPiles.length > 0;
        const pendingRent = pendingByRoom.get(rm.label);
        const hasPendingRent = Boolean(pendingRent && pendingRent.amount > 0);
        const sat = rm.tenant ? getTenantSatisfaction(rm) : 0;
        const isCoupleRoom = Boolean(rm.tenant && rm.coTenant);
        const coupleBadge = isCoupleRoom ? ' 💑' : '';
        const arrearsActive = Boolean(rm.tenant?.rentDecisionPending || (Number(rm.tenant?.rentArrears) || 0) > 0);
        const arrearsCount = rm.tenant ? getTenantArrearsCount(rm.tenant) : 0;
        const sig = `${rm.label}|${rm.bankSeized ? 1 : 0}|${isCoupleRoom ? 1 : 0}|${hasPendingRent ? pendingRent.amount : 0}|${hasPendingRent ? pendingRent.count : 0}|${hasWarn ? 1 : 0}|${arrearsActive ? arrearsCount : 0}|${rm.tenant ? rm.tenant.name : ''}|${rm.coTenant ? rm.coTenant.name : ''}|${sat}`;
        if (el.dataset.sig !== sig) {
          el.dataset.sig = sig;
          const roomName = el.children[0];
          const rentAmount = el.children[1];
          el.className = hasPendingRent ? 'room-tag rent-due' : (rm.bankSeized || hasWarn || arrearsActive) ? 'room-tag warn' : rm.tenant ? 'room-tag occupied' : 'room-tag';
          const arrearsTag = arrearsActive ? ` • ⏰ ${arrearsCount}×` : '';
          roomName.textContent = hasPendingRent
            ? `${rm.label}${coupleBadge} • COLLECT${arrearsTag}`
            : rm.tenant
              ? `${rm.label}${coupleBadge} • ${sat}%${hasWarn ? ' ⚠️' : ''}${arrearsTag}`
              : `${rm.label} • Kosong`;
          if (rm.bankSeized) roomName.textContent = `${rm.label} • Disita Bank`;
          rentAmount.textContent = hasPendingRent ? `Rp ${fmtRp(pendingRent.amount)}` : '';
          rentAmount.classList.toggle('hidden', rm.bankSeized || !hasPendingRent);
          if (rm.bankSeized) rentAmount.textContent = '';
          const coupleNote = isCoupleRoom ? ` · Menikah & tinggal bersama (${rm.tenant.name} & ${rm.coTenant.name})` : '';
          const arrearsNote = arrearsCount > 0 ? ` · Menunggak ${arrearsCount}×` : '';
          el.title = rm.bankSeized
            ? `${rm.label} · Disita Bank (Rp ${fmtRp(rm.seizedValue || RAB_PER_ROOM)}) · tap untuk lihat & tebus`
            : hasPendingRent
              ? `${rm.label} · ${pendingRent.count} tagihan siap dibayar · tap untuk collect Rp ${fmtRp(pendingRent.amount)} & lihat detail${coupleNote}${arrearsNote}`
              : rm.tenant
                ? `${rm.label} · ${rm.tenant.name}${coupleNote}${arrearsNote} · Kepuasan ${sat}% · tap untuk lihat penghuni & aset`
                : `${rm.label} · Kosong · tap untuk lihat aset kamar`;
          el.setAttribute('aria-label', el.title);
        }
        items.push({ el, sx, sy });
      });

      // Keep each label anchored above its own room as the camera moves.
      for (const item of items) {
        const sxStr = String(item.sx);
        const syStr = String(item.sy);
        if (item.el.dataset.lastX !== sxStr || item.el.dataset.lastY !== syStr) {
          item.el.dataset.lastX = sxStr;
          item.el.dataset.lastY = syStr;
          item.el.style.left = `${item.sx}px`;
          item.el.style.top = `${item.sy}px`;
        }
      }
      updateTrashCenterLabels(minY, maxY, vw, vh);
    }

    function getNavigableKosRooms() {
      return [...state.rooms].sort((a, b) => String(a.label || '').localeCompare(String(b.label || ''), 'id', { numeric: true }));
    }

    function openNpcCardForRoom(targetRoom, currentBlockId = null) {
      if (!targetRoom) return;
      state.followNpc = null;
      if (currentBlockId && targetRoom.blockId && targetRoom.blockId !== currentBlockId) {
        focusBlock(targetRoom.blockId, false);
      }
      showNpcCard(targetRoom.tenant || targetRoom.coTenant || null, targetRoom);
    }

    function navigateNpcCardRoom(direction) {
      const rooms = getNavigableKosRooms();
      if (rooms.length < 2) return;
      const currentLabel = state.selectedRoomLabel || state.selectedNpc?.roomLabel || null;
      const currentIndex = rooms.findIndex((item) => item.label === currentLabel);
      if (currentIndex < 0) return;
      const currentBlockId = rooms[currentIndex]?.blockId || null;
      const nextIndex = (currentIndex + direction + rooms.length) % rooms.length;
      openNpcCardForRoom(rooms[nextIndex], currentBlockId);
    }

    function jumpNpcCardRoom(targetLabel) {
      const rooms = getNavigableKosRooms();
      const targetRoom = rooms.find((item) => item.label === targetLabel);
      if (!targetRoom) return;
      const currentLabel = state.selectedRoomLabel || state.selectedNpc?.roomLabel || null;
      const currentBlockId = rooms.find((item) => item.label === currentLabel)?.blockId || null;
      openNpcCardForRoom(targetRoom, currentBlockId);
    }

    function showNpcCard(npc, roomOverride = null) {
      const rm = roomOverride || (npc?.roomLabel ? state.rooms.find((r) => r.label === npc.roomLabel) : null);
      if (!npc && !rm) return;
      closeAllSideCards();
      if (window.innerWidth < 820 && state.phoneOpen) togglePhone(false);
      state.selectedNpc = npc || null;
      state.selectedRoomLabel = rm?.label || null;
      const card = document.getElementById('npc-card');
      if (!card) return;
      const activeNpc = npc || null;

      const roomNav = document.getElementById('npc-room-nav');
      const roomPrevBtn = document.getElementById('npc-room-prev-btn');
      const roomNextBtn = document.getElementById('npc-room-next-btn');
      const roomNavLabel = document.getElementById('npc-room-nav-label');
      const roomPills = document.getElementById('npc-room-pills');
      if (roomNav && roomPrevBtn && roomNextBtn && roomNavLabel) {
        const navRooms = rm ? getNavigableKosRooms() : [];
        const navIndex = rm ? navRooms.findIndex((item) => item.label === rm.label) : -1;
        if (navIndex >= 0 && navRooms.length > 0) {
          const canStep = navRooms.length > 1;
          const prevRoom = navRooms[(navIndex - 1 + navRooms.length) % navRooms.length];
          const nextRoom = navRooms[(navIndex + 1) % navRooms.length];
          roomNav.classList.remove('hidden');
          roomNavLabel.textContent = `Kamar ${rm.label} (${navIndex + 1}/${navRooms.length})`;
          roomPrevBtn.textContent = canStep ? `‹ ${prevRoom.label}` : '‹ -';
          roomNextBtn.textContent = canStep ? `${nextRoom.label} ›` : '- ›';
          roomPrevBtn.disabled = !canStep;
          roomNextBtn.disabled = !canStep;
          roomPrevBtn.setAttribute('aria-label', canStep ? `Geser ke kamar ${prevRoom.label}` : 'Tidak ada kamar lain');
          roomNextBtn.setAttribute('aria-label', canStep ? `Geser ke kamar ${nextRoom.label}` : 'Tidak ada kamar lain');
          roomPrevBtn.onclick = () => navigateNpcCardRoom(-1);
          roomNextBtn.onclick = () => navigateNpcCardRoom(1);
          if (roomPills) {
            const sameBlockRooms = navRooms.filter((item) => item.blockId === rm.blockId);
            roomPills.innerHTML = sameBlockRooms.map((item) => {
              const active = item.label === rm.label;
              const pillArrears = item.tenant?.rentDecisionPending;
              const pillDot = item.bankSeized ? 'bg-rose-400' : pillArrears ? 'bg-amber-400' : item.tenant ? 'bg-emerald-400' : 'bg-slate-500';
              return `<button type="button" data-npc-jump-room="${escapeHtml(item.label)}" class="game-btn shrink-0 rounded-lg px-2 py-0.5 text-[9.5px] font-extrabold border inline-flex items-center gap-1 ${active ? 'bg-sky-400 text-slate-950 border-sky-200' : 'bg-slate-800/90 text-slate-200 border-white/10 hover:bg-slate-700'}"><span class="h-1.5 w-1.5 rounded-full ${pillDot}"></span>${escapeHtml(item.label)}</button>`;
            }).join('');
            roomPills.querySelectorAll('[data-npc-jump-room]').forEach((btn) => {
              btn.onclick = () => jumpNpcCardRoom(btn.dataset.npcJumpRoom);
            });
          }
        } else {
          roomNav.classList.add('hidden');
          roomPrevBtn.onclick = null;
          roomNextBtn.onclick = null;
          if (roomPills) roomPills.innerHTML = '';
        }
      }
      document.getElementById('npc-card-name').textContent = activeNpc ? activeNpc.name : `Kamar ${rm.label}`;
      document.getElementById('npc-card-role').textContent = activeNpc
        ? activeNpc.role
        : (rm.bankSeized ? 'Disita Bank' : 'Belum Ada Penghuni');
      document.getElementById('npc-card-room').textContent = rm
        ? `Kamar ${rm.label} • Blok ${rm.blockId}`
        : (activeNpc?.roomLabel ? `Kamar ${activeNpc.roomLabel}` : (activeNpc?.room || '-'));
      document.getElementById('npc-card-job').textContent = activeNpc
        ? (activeNpc.habit ? `${activeNpc.job} • ${activeNpc.habit.label}` : activeNpc.job)
        : (rm.bankSeized ? 'Terkunci • Tebus untuk sewa ulang' : (rm.hasWC ? 'WC Dalam • Siap Huni' : 'Kamar Kosong'));

      const marriageBox = document.getElementById('npc-marriage-box');
      const marriageInfo = getTenantMarriageInfo(rm, activeNpc);
      if (marriageBox) {
        if (marriageInfo) {
          const surchargeNote = rm?.cohabitSurcharge > 0
            ? `<div class="text-[9px] font-bold text-amber-200 mt-0.5">+25% biaya tinggal bersama: +Rp ${fmtRp(rm.cohabitSurcharge)}/bln</div>`
            : '';
          marriageBox.classList.remove('hidden');
          marriageBox.innerHTML = `<div>💍 ${escapeHtml(marriageInfo.label)}</div><div class="text-[9.5px] font-semibold text-rose-200/90 mt-0.5">${escapeHtml(marriageInfo.couple)}</div>${surchargeNote}`;
        } else {
          marriageBox.classList.add('hidden');
          marriageBox.innerHTML = '';
        }
      }

      const roomInfoBox = document.getElementById('npc-room-info-box');
      if (roomInfoBox) {
        if (rm) {
          const pendingSum = state.pendingRentBills
            .filter((bill) => bill.roomLabel === rm.label)
            .reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);
          const arrears = activeNpc ? Math.max(0, Number(activeNpc.rentArrears) || 0) : 0;
          const arrearsCount = getTenantArrearsCount(activeNpc);
          const arrearsActive = Boolean(activeNpc?.rentDecisionPending || arrears > 0);
          const motorText = rm.motorTheftPending ? 'Hilang ⚠️' : rm.parkedMoto ? 'Terparkir ✓' : 'Tidak ada';
          const statusText = rm.bankSeized
            ? 'Disita Bank 🔒'
            : rm.tenant
              ? (rm.coTenant ? 'Menikah (2 orang)' : '1 Penghuni')
              : 'Kosong';
          const block = state.blocks.find((b) => b.id === rm.blockId);
          const trashText = block?.trashCenterFull
            ? 'TC PENUH! ⚠️'
            : rm.trashPiles?.length
              ? `${rm.trashPiles.length} titik ⚠️`
              : 'Bersih ✓';
          const redeemCost = Math.max(1, Number(rm.seizedValue) || RAB_PER_ROOM);
          const arrearsValueText = arrears > 0
            ? `Rp ${fmtRp(arrears)}${arrearsCount > 0 ? ` (${arrearsCount}×)` : ''}`
            : (arrearsCount > 0 ? `Rp 0 (${arrearsCount}×)` : 'Rp 0');
          roomInfoBox.classList.remove('hidden');
          roomInfoBox.innerHTML = `
            <div class="text-slate-300">Tarif: <b class="text-amber-300">Rp ${fmtRp(rm.rentPrice)}/bln</b></div>
            <div class="text-slate-300 text-right">Status: <b class="${rm.bankSeized ? 'text-rose-300' : rm.tenant ? 'text-emerald-300' : 'text-slate-200'}">${statusText}</b></div>
            <div class="text-slate-300">Sewa harian: <b class="${pendingSum > 0 ? 'text-emerald-300' : 'text-slate-200'}">${pendingSum > 0 ? `Rp ${fmtRp(pendingSum)} siap` : 'Lunas'}</b></div>
            <div class="text-slate-300 text-right">Kebersihan: <b class="${(rm.trashPiles?.length || block?.trashCenterFull) ? 'text-rose-300' : 'text-emerald-300'}">${trashText}</b></div>
            <div class="text-slate-300">Motor: <b class="${rm.motorTheftPending ? 'text-rose-300' : 'text-sky-200'}">${motorText}</b></div>
            <div class="text-slate-300 text-right">Tunggakan: <b class="${arrears > 0 ? 'text-rose-300' : arrearsCount > 0 ? 'text-amber-300' : 'text-emerald-300'}">${arrearsValueText}</b></div>
            ${arrearsCount > 0 ? `<div class="col-span-2 mt-0.5 rounded-lg ${arrearsActive ? 'bg-rose-950/70 border border-rose-400/40 text-rose-200' : 'bg-amber-950/50 border border-amber-400/30 text-amber-200'} px-2 py-1 text-[9.5px] font-bold flex items-center justify-between gap-2"><span>${arrearsActive ? '⏰ Sedang Menunggak' : '📋 Riwayat Tunggakan'}</span><b class="tabular-nums">${arrearsCount}× menunggak</b></div>` : ''}
            ${rm.bankSeized ? `<button type="button" data-npc-redeem="${escapeHtml(rm.label)}" class="game-btn col-span-2 mt-1 w-full rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-[10px] font-extrabold text-white">🔓 Tebus Sitaan • Rp ${fmtRp(redeemCost)}</button>` : ''}
          `;
          roomInfoBox.querySelectorAll('[data-npc-redeem]').forEach((btn) => {
            btn.onclick = () => redeemBankSeizedRoom(btn.dataset.npcRedeem);
          });
        } else {
          roomInfoBox.classList.add('hidden');
          roomInfoBox.innerHTML = '';
        }
      }

      const satisfactionBox = document.getElementById('npc-satisfaction-box');
      const satisfactionValue = document.getElementById('npc-card-satisfaction-value');
      const satisfactionBar = document.getElementById('npc-card-satisfaction-bar');
      const comfortValue = document.getElementById('npc-card-comfort-value');
      const comfortBar = document.getElementById('npc-card-comfort-bar');
      const isRoomTenant = Boolean(activeNpc?.isTenant && rm && (rm.tenant === activeNpc || rm.coTenant === activeNpc));
      if (isRoomTenant) {
        const satisfaction = getTenantSatisfaction(rm, activeNpc);
        const comfort = getTenantComfort(rm);
        satisfactionBox?.classList.remove('hidden');
        if (satisfactionValue) satisfactionValue.textContent = `${satisfaction}%`;
        if (comfortValue) comfortValue.textContent = `${comfort}%`;
        if (comfortBar) {
          comfortBar.style.width = `${comfort}%`;
          comfortBar.className = `h-full rounded-full transition-[width] ${comfort >= 75 ? 'bg-sky-400' : comfort >= 45 ? 'bg-amber-400' : 'bg-rose-400'}`;
        }
        if (satisfactionBar) {
          satisfactionBar.style.width = `${satisfaction}%`;
          satisfactionBar.className = `h-full rounded-full transition-[width] ${satisfaction >= 75 ? 'bg-emerald-400' : satisfaction >= 45 ? 'bg-amber-400' : 'bg-rose-400'}`;
        }
      } else {
        satisfactionBox?.classList.add('hidden');
      }

      const actBox = document.getElementById('npc-activity-box');
      if (actBox) {
        if (activeNpc && (activeNpc.isTenant || activeNpc.isStaff)) {
          actBox.classList.remove('hidden');
          document.getElementById('npc-card-activity').textContent = activeNpc.currentActivityLabel || 'Santai';
          document.getElementById('npc-card-dayoff').textContent = activeNpc.isStaff
            ? 'Shift Harian'
            : `${WEEKDAY_NAMES[activeNpc.dayOff ?? 6]}${isTenantDayOff(activeNpc) ? ' (Hari Ini!)' : ''}`;
        } else {
          actBox.classList.add('hidden');
        }
      }

      const assetsBox = document.getElementById('npc-assets-box');
      const assetsList = document.getElementById('npc-assets-list');
      const upgradeBtn = document.getElementById('npc-upgrade-btn');
      if (assetsBox && assetsList) {
        if (rm) {
          assetsBox.classList.remove('hidden');
          assetsList.innerHTML = Object.entries(UPGRADE_DEFS).map(([k, d]) => {
            const lv = getRoomAssetLevel(rm.upgrades?.[k]);
            const tier = getRoomUpgradeTier(k, lv);
            const dots = Array.from({ length: MAX_ROOM_UPGRADE_LEVEL }, (_, idx) => `<span class="inline-block h-1.5 w-1.5 rounded-full ${idx < lv ? 'bg-emerald-400' : 'bg-slate-700'}"></span>`).join('');
            return `<div class="rounded-lg border ${lv > 0 ? 'border-emerald-400/25 bg-emerald-950/35' : 'border-white/10 bg-slate-950/50'} px-2 py-1.5">
              <div class="flex items-center justify-between gap-1 font-bold text-slate-100">
                <span class="truncate">${d.icon} ${d.name}</span>
                <span class="shrink-0 text-[8.5px] font-black ${lv >= MAX_ROOM_UPGRADE_LEVEL ? 'text-emerald-300' : lv > 0 ? 'text-sky-300' : 'text-slate-400'}">Lv ${lv}/${MAX_ROOM_UPGRADE_LEVEL}</span>
              </div>
              <div class="mt-0.5 flex items-center gap-0.5">${dots}<span class="ml-1 truncate text-[8.5px] ${lv > 0 ? 'text-emerald-200/90' : 'text-slate-500'}">${tier ? escapeHtml(tier.label) : 'Belum ada'}</span></div>
            </div>`;
          }).join('');
          if (upgradeBtn) {
            upgradeBtn.onclick = () => {
              state.phoneApp = 'bank';
              state.bankTab = 'kamar';
              togglePhone(true);
            };
          }
        } else {
          assetsBox.classList.add('hidden');
          assetsList.innerHTML = '';
        }
      }

      const hb = document.getElementById('npc-habit-box');
      const ht = document.getElementById('npc-habit-title');
      const hd = document.getElementById('npc-habit-desc');
      if (rm && activeNpc && rm.tenant === activeNpc) {
        const hasGuestViolation = Boolean(rm.guestViolation);
        const hasTenantIssue = Boolean(hasGuestViolation || rm.trashPiles.length > 0 || rm.cleaningActive);
        hb.classList.remove('hidden');
        if (hasGuestViolation && rm.trashPiles.length > 0) {
          ht.textContent = '⚠️ Bawa Pasangan & Sampah Menumpuk!';
          hd.textContent = rm.cleaningActive
            ? `Penyewa sedang membawa sampah ke Trash Center Blok ${rm.blockId}. Tegur soal pasangan atau Usir.`
            : 'Tegur agar pasangan pulang + sampah dibersihkan, atau Usir.';
        } else if (hasGuestViolation) {
          ht.textContent = '⚠️ Membawa Pasangan ke Teras!';
          hd.textContent = 'Tegur agar pasangan keluar & minta maaf di WA, atau Usir.';
        } else if (rm.cleaningActive) {
          ht.textContent = `🗑️ Sampah diangkut ke Trash Center Blok ${rm.blockId}`;
          hd.textContent = `${activeNpc.name} sedang membawa sampah dari ${rm.label} ke tempat sampah blok. Anda tetap bisa mengirim teguran umum via Wassap.`;
        } else {
          if (rm.trashPiles.length > 0) {
            ht.textContent = `🗑️ Sampah Menumpuk (${rm.trashPiles.length} titik)`;
            hd.textContent = 'Tegur agar penghuni menyapu bersih semua sampah sekarang, atau Usir.';
          } else {
            ht.textContent = '💬 Tegur Penyewa';
            hd.textContent = 'Kirim pengingat umum tentang kebersihan dan ketertiban melalui Wassap.';
          }
        }
        const warnButton = document.getElementById('npc-warn-btn');
        warnButton.classList.remove('hidden');
        warnButton.classList.toggle('col-span-2', !hasTenantIssue);
        document.getElementById('npc-evict-btn').classList.toggle('hidden', !hasTenantIssue);
        warnButton.onclick = () => warnTenant(rm);
        document.getElementById('npc-evict-btn').onclick = () => evictTenant(rm);
      } else {
        hb.classList.add('hidden');
      }

      const followBtn = document.getElementById('npc-follow-btn');
      if (followBtn) followBtn.classList.toggle('hidden', !activeNpc);

      const chatBtn = document.getElementById('npc-chat-btn');
      if (activeNpc?.isTenant && rm && (rm.tenant === activeNpc || rm.coTenant === activeNpc)) {
        chatBtn.classList.remove('hidden');
        chatBtn.onclick = () => {
          ensurePrivateChat(activeNpc);
          state.phoneApp = 'wassap';
          state.whatsappView = 'chat';
          state.activeChatId = activeNpc.id;
          togglePhone(true);
        };
      } else chatBtn.classList.add('hidden');

      card.classList.remove('hidden');
      syncHudSafeBounds();
    }

    function togglePhone(open = !state.phoneOpen) {
      const wasOpen = state.phoneOpen;
      state.phoneOpen = open;
      if (!open) state.phoneApp = 'home';
      const shell = document.getElementById('phone-shell');
      if (!shell) return;
      if (open) {
        if (!wasOpen) state.phoneBaseViewportHeight = Math.max(window.innerHeight, window.visualViewport?.height ?? 0);
        if (window.innerWidth < 820) closeAllSideCards();
        shell.classList.remove('hidden');
        syncHudSafeBounds();
        renderPhone();
      } else {
        shell.classList.add('hidden');
        state.phoneBaseViewportHeight = 0;
      }
      updateBadge();
    }

    function renderPhoneIfOpen(preserveScroll = false) {
      if (!state.phoneOpen) return;
      const root = document.getElementById('phone-content');
      const focusedInputId = root?.contains(document.activeElement)
        && (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)
        ? document.activeElement.id
        : '';
      const focusedInputValue = focusedInputId ? document.activeElement.value : '';
      const scrollContainer = preserveScroll ? root?.querySelector('.phone-scroll') : null;
      const scrollTop = scrollContainer?.scrollTop ?? 0;
      const scrollLeft = scrollContainer?.scrollLeft ?? 0;
      renderPhone();
      if (scrollContainer) {
        const refreshedScrollContainer = root?.querySelector('.phone-scroll');
        if (refreshedScrollContainer) {
          refreshedScrollContainer.scrollTop = scrollTop;
          refreshedScrollContainer.scrollLeft = scrollLeft;
        }
      }
      if (focusedInputId && root) {
        const refreshedInput = Array.from(root.querySelectorAll('input, textarea'))
          .find((input) => input.id === focusedInputId);
        if (refreshedInput) {
          refreshedInput.value = focusedInputValue;
          refreshedInput.focus({ preventScroll: true });
        }
      }
    }

    function escapeHtml(value) {
      const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return String(value ?? '').replace(/[&<>"']/g, (character) => entities[character]);
    }

    function renderMissionHud() {
      const panel = document.getElementById('hud-missions-panel');
      const toggle = document.getElementById('btn-open-missions-hud');
      if (!panel) return;
      panel.classList.toggle('hidden', !state.missionHudOpen);
      toggle?.setAttribute('aria-expanded', String(Boolean(state.missionHudOpen)));
      if (!state.missionHudOpen) {
        syncHudSafeBounds();
        return;
      }

      ensureDailyMissionBoard();
      updateDailyMissionProgress({ notify: false, persist: false, render: false });
      const level = getPlayerLevel(state.progression.xp);
      const xpProgress = getLevelProgress(state.progression.xp);
      const nextLevelReward = getLevelUpRewardAmount(level + 1);
      const missionRows = state.progression.missions.map((item) => {
        const target = Math.max(1, Number(item.target) || 1);
        const progress = Math.min(target, Math.max(0, Number(item.progress) || 0));
        const pct = Math.min(100, progress / target * 100);
        const progressLabel = item.kind === 'cash'
          ? `Rp ${fmtRp(progress)} / Rp ${fmtRp(target)}`
          : item.kind === 'rooms'
            ? `${progress}/${target} kamar`
            : `${progress}/${target}`;
        const action = item.claimed
          ? '<span class="shrink-0 rounded-lg bg-slate-700 px-2 py-1 text-[9px] font-bold text-slate-300">Diklaim</span>'
          : item.completed
            ? `<button type="button" data-claim-mission="${escapeHtml(item.id)}" class="game-btn shrink-0 rounded-lg bg-emerald-400 px-2 py-1.5 text-[9px] font-black text-slate-950">Klaim Rp ${fmtRp(item.reward)}</button>`
            : `<span class="shrink-0 text-[9px] font-bold text-slate-400">Rp ${fmtRp(item.reward)}</span>`;
        return `<article class="hud-mission-row p-2">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="truncate text-[10px] font-extrabold text-white">${escapeHtml(item.title)}</div>
              <div class="mt-0.5 truncate text-[9px] text-slate-400">${progressLabel} | +${item.xpReward} XP</div>
            </div>
            ${action}
          </div>
          <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-700"><div class="h-full rounded-full ${item.completed ? 'bg-emerald-400' : 'bg-cyan-300'}" style="width:${pct}%"></div></div>
        </article>`;
      }).join('');
      const claimableMissions = state.progression.missions.filter((item) => item?.completed && !item.claimed);
      const claimableReward = claimableMissions.reduce((sum, item) => sum + Math.max(0, Number(item.reward) || 0), 0);
      const claimableXp = claimableMissions.reduce((sum, item) => sum + Math.max(0, Number(item.xpReward) || 0), 0);
      const slots = getUnlockedBusinessSlots(level);
      panel.innerHTML = `<header class="flex shrink-0 items-center gap-2 border-b border-sky-300/20 bg-gradient-to-r from-[#214e69] to-[#276c7b] px-3 py-2.5 text-white">
        <img src="./assets/mission-level-logo.svg" alt="" class="h-8 w-8 shrink-0 rounded-lg border border-cyan-100/25" />
        <div class="min-w-0 flex-1">
          <div class="text-[11px] font-black">Misi Harian - Level ${level}</div>
          <div class="text-[9px] font-semibold text-cyan-100">Hari game ${state.day} | ${xpProgress}/${XP_PER_LEVEL} XP | Hadiah level berikut Rp ${fmtRp(nextLevelReward)}</div>
          <div class="mt-1 h-1 overflow-hidden rounded-full bg-slate-950/40"><div class="h-full rounded-full bg-cyan-200" style="width:${xpProgress / XP_PER_LEVEL * 100}%"></div></div>
        </div>
        <button type="button" id="hud-missions-close" class="game-btn grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-950/25 text-sm font-black text-white" aria-label="Tutup HUD misi">x</button>
      </header>
      ${claimableMissions.length > 0 ? `<div class="shrink-0 border-b border-emerald-400/25 bg-emerald-950/45 px-2 py-1.5">
        <button type="button" id="hud-missions-claim-all" class="game-btn flex w-full items-center justify-between gap-2 rounded-lg bg-emerald-400 px-2.5 py-1.5 text-[10px] font-black text-slate-950 hover:bg-emerald-300">
          <span>🎁 Klaim All (${claimableMissions.length} misi)</span>
          <span class="tabular-nums">Rp ${fmtRp(claimableReward)} • +${claimableXp} XP</span>
        </button>
      </div>` : ''}
      <div class="hud-mission-list space-y-1.5 p-2">${missionRows}</div>
      <footer class="shrink-0 border-t border-white/10 px-3 py-1.5 text-[9px] text-sky-100/80">Usaha cabang: ${slots} slot terbuka | reward level bertambah 30% setiap level.</footer>`;
      panel.querySelector('#hud-missions-close')?.addEventListener('click', () => {
        state.missionHudOpen = false;
        renderMissionHud();
      });
      panel.querySelector('#hud-missions-claim-all')?.addEventListener('click', () => {
        claimAllDailyMissions();
      });
      panel.querySelectorAll('[data-claim-mission]').forEach((button) => {
        button.addEventListener('click', () => claimDailyMission(button.dataset.claimMission));
      });
      syncHudSafeBounds();
    }

    let _rankingPollTimer = null;
    function stopRankingAutoRefresh() {
      if (_rankingPollTimer !== null) {
        clearInterval(_rankingPollTimer);
        _rankingPollTimer = null;
      }
    }
    function startRankingAutoRefresh() {
      if (_rankingPollTimer !== null) return;
      _rankingPollTimer = setInterval(() => {
        if (document.hidden || !state.phoneOpen || state.phoneApp !== 'ranking' || state.account?.provider !== 'google') {
          stopRankingAutoRefresh();
          return;
        }
        loadPlayerRankings({ skipSave: true });
      }, 10000);
    }

    function getLiveRankingPlayers() {
      const liveMoney = Math.round(Number(state.money) || 0);
      const liveGold = Math.max(0, Math.floor(Number(state.gold) || 0));
      const liveGoldPrice = Math.max(900_000, Math.min(3_000_000, Math.round(Number(state.goldMarket?.price) || 1_500_000)));
      const liveWealth = Math.max(0, liveMoney + liveGold * liveGoldPrice - 25_000_000);
      const merged = (Array.isArray(state.rankingPlayers) ? state.rankingPlayers : []).map((player) => (
        player.isMe
          ? {
            ...player,
            kosName: state.kosName || player.kosName,
            money: liveMoney,
            gold: liveGold,
            goldPrice: liveGoldPrice,
            totalWealth: liveWealth
          }
          : { ...player }
      ));
      merged.sort((a, b) => (b.totalWealth - a.totalWealth) || a.kosName.localeCompare(b.kosName, 'id'));
      return merged.slice(0, 50).map((player, index) => ({ ...player, rank: index + 1 }));
    }

    async function loadPlayerRankings({ skipSave = false } = {}) {
      if (state.account?.provider !== 'google') {
        state.rankingPlayers = [];
        state.rankingError = '';
        state.rankingLoading = false;
        stopRankingAutoRefresh();
        return;
      }
      if (state.rankingLoading) return;
      state.rankingLoading = true;
      state.rankingError = '';
      if (!skipSave) renderPhoneIfOpen(true);
      try {
        if (!skipSave && state.hasSessionStarted && !(await saveGameNow(false))) {
          throw new Error('Progres belum tersimpan. Periksa koneksi lalu segarkan ranking.');
        }
        const response = await fetchWithTimeout(apiEndpoint(`/api/ranking?t=${Date.now()}`), { cache: 'no-store' }, 15000);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || `Ranking gagal dimuat (HTTP ${response.status}).`);
        if (!Array.isArray(result.players)) throw new Error('Format data ranking dari server tidak valid.');
        if (result.players.some((player) => !player
          || !Number.isSafeInteger(player.rank) || player.rank < 1
          || typeof player.kosName !== 'string'
          || !Number.isSafeInteger(player.money)
          || !Number.isSafeInteger(player.gold)
          || !Number.isSafeInteger(player.goldPrice)
          || !Number.isSafeInteger(player.totalWealth))) {
          throw new Error('Data ranking dari server tidak valid.');
        }
        state.rankingPlayers = result.players.slice(0, 50).map((player) => ({
          rank: player.rank,
          kosName: player.kosName,
          money: player.money,
          gold: player.gold,
          goldPrice: player.goldPrice,
          totalWealth: player.totalWealth,
          isMe: player.isMe === true
        }));
      } catch (err) {
        state.rankingError = err?.message || 'Ranking gagal dimuat.';
      } finally {
        state.rankingLoading = false;
        if (state.phoneOpen && state.phoneApp === 'ranking') renderPhoneIfOpen(true);
      }
    }

    function settleDefaultedLoan(id) {
      const loan = state.loans.contracts.find((item) => item.id === id && item.defaulted && !item.closed);
      if (!loan) return;
      const amount = loan.balance + (Number(loan.interestRemaining) || 0);
      if (state.money < amount) {
        showToast(`Kas belum cukup. Pelunasan tunggakan Rp ${fmtRp(amount)}.`, 'warn');
        return;
      }
      recordLoanPayment(amount, Number(loan.interestRemaining) || 0, `Pelunasan tunggakan pinjaman ${loan.id}`);
      loan.balance = 0;
      loan.interestRemaining = 0;
      loan.closed = true;
      updateHUD();
      renderPhoneIfOpen();
    }

    function renderLoanApp(provider) {
      const root = document.getElementById('phone-content');
      if (!root) return;
      const isBank = provider === 'bank';
      const bankLoanAccess = getBankLoanAccessStatus();
      const appLoans = state.loans.contracts.filter((loan) => loan.provider === provider);
      const bankAmountChoices = Array.from({ length: 20 }, (_, index) => (index + 1) * 10_000_000);
      const pinjolAmountChoices = [10, 15, 20, 25, 30, 35, 40, 45, 50].map((millions) => millions * 1_000_000);
      const bankTenorChoices = [12, 18, 24, 30, 36, 42, 48, 54, 60];
      const pinjolTenorChoices = [14, 30, 60, 90, 120, 150, 180, 270, 365];
      const chooseNearest = (value, choices) => choices.reduce((best, candidate) => Math.abs(candidate - value) < Math.abs(best - value) ? candidate : best, choices[0]);
      const amountChoices = isBank ? bankAmountChoices : pinjolAmountChoices;
      const amount = chooseNearest(Number(state.loanDraft.principal) || 10_000_000, amountChoices);
      const bankMonths = chooseNearest(Number(state.loanDraft.months) || 12, bankTenorChoices);
      const tenorDays = chooseNearest(Number(state.loanDraft.tenorDays) || 14, pinjolTenorChoices);
      const amountOptions = amountChoices.map((choice) => `<option value="${choice}" ${choice === amount ? 'selected' : ''}>Rp ${fmtRp(choice)}</option>`).join('');
      const bankTenorOptions = bankTenorChoices.map((months) => `<option value="${months}" ${months === bankMonths ? 'selected' : ''}>${months} bulan</option>`).join('');
      const pinjolTenorOptions = pinjolTenorChoices.map((days) => `<option value="${days}" ${days === tenorDays ? 'selected' : ''}>${days === 14 ? '14 hari' : days === 365 ? '12 bulan' : `${days / 30} bulan`}</option>`).join('');
      const secured = Boolean(state.loanDraft.secured);
      const bankRate = getBankAnnualRate(secured);
      const bankInstallment = calculateMonthlyInstallment(amount, bankRate, bankMonths);
      const bankTotalRepayment = bankInstallment * bankMonths;
      const pinjolTerms = createPinjolTerms(amount, tenorDays);
      const bankPreviewSchedule = getLoanScheduleSummary({
        provider: 'bank', createdDay: state.day, nextDueDay: state.day + DAYS_PER_MONTH,
        intervalDays: DAYS_PER_MONTH, installmentsRemaining: bankMonths
      }, state.day);
      const pinjolPreviewSchedule = getLoanScheduleSummary({
        provider: 'pinjol', createdDay: state.day,
        nextDueDay: state.day + Math.min(tenorDays, pinjolTerms.intervalDays),
        intervalDays: pinjolTerms.intervalDays, installmentsRemaining: pinjolTerms.installmentCount
      }, state.day);
      root.innerHTML = `
        <div class="flex-1 min-h-0 overflow-y-auto phone-scroll bg-gradient-to-br ${isBank ? 'from-slate-900 via-blue-950 to-slate-900' : 'from-slate-950 via-rose-950 to-slate-900'} p-3 space-y-3 text-xs">
          <header class="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/70 p-3">
            <button id="loan-home-btn" class="game-btn h-8 w-8 rounded-xl bg-white/10 text-lg text-white" aria-label="Kembali ke home">&#8249;</button>
            <div class="min-w-0 flex-1">
              <div class="font-black text-white">${isBank ? 'Pinjaman KosBank' : 'Dana Kilat • Pinjol'}</div>
              <div class="text-[9px] text-slate-300">${isBank ? 'Agunan dan tanpa agunan' : 'Tenor 14 hari sampai 12 bulan'}</div>
            </div>
            <div class="text-right text-[9px] text-amber-200">Rating aset<br><b class="text-sm">${Math.round(state.liabilityAssetRating)}/100</b></div>
          </header>
          <div class="grid grid-cols-2 gap-2">
            <div class="rounded-xl border border-white/10 bg-slate-950/65 p-2"><div class="text-[9px] text-slate-400">Total utang</div><b class="text-rose-200">Rp ${fmtRp(getTotalOutstandingDebt())}</b></div>
            <div class="rounded-xl border border-white/10 bg-slate-950/65 p-2"><div class="text-[9px] text-slate-400">Angsuran aktif/bln</div><b class="text-amber-200">Rp ${fmtRp(getMonthlyDebtDue())}</b></div>
          </div>
          ${isBank ? `
            <section class="rounded-2xl border border-sky-300/25 bg-slate-900/90 p-3 space-y-2.5">
              <div class="font-extrabold text-white">Ajukan pinjaman bank</div>
              <label class="block space-y-1 text-[10px] font-bold text-slate-300">Jenis pinjaman
                <select id="loan-secured" class="game-select game-select-bank w-full">
                  <option value="secured" ${secured ? 'selected' : ''}>Dengan agunan Kos • ${((getBankAnnualRate(true)) * 100).toFixed(2)}% efektif/tahun</option>
                  <option value="unsecured" ${!secured ? 'selected' : ''}>Tanpa agunan • ${((getBankAnnualRate(false)) * 100).toFixed(2)}% efektif/tahun</option>
                </select>
              </label>
              <label class="block space-y-1 text-[10px] font-bold text-slate-300">Nominal (Rp 10 jt–200 jt)
                <select id="bank-loan-amount" class="game-select game-select-bank w-full">${amountOptions}</select>
              </label>
              <label class="block space-y-1 text-[10px] font-bold text-slate-300">Tenor (12–60 bulan)
                <select id="bank-loan-months" class="game-select game-select-bank w-full">${bankTenorOptions}</select>
              </label>
              <div class="rounded-xl bg-slate-950/80 p-2 text-[10px] leading-relaxed text-slate-300">
                Suku bunga game: BI Rate 6,25% + margin ${secured ? '3%' : '8%'} = <b class="text-sky-200">${(bankRate * 100).toFixed(2)}% efektif/tahun</b>.<br>
                Angsuran perkiraan: <b class="text-amber-200">Rp ${fmtRp(bankInstallment)}/bulan</b>.<br>
                Estimasi total pengembalian: <b class="text-emerald-200">Rp ${fmtRp(bankTotalRepayment)}</b> selama ${bankMonths} bulan.<br>
                Angsuran pertama jatuh tempo 30 hari setelah pencairan (${fmtDateFromGameDay(state.day + DAYS_PER_MONTH)}). Estimasi lunas: <b class="text-sky-200">${fmtShortDate(bankPreviewSchedule.maturityMonth, bankPreviewSchedule.maturityDayOfMonth)}</b> (Bulan ke-${bankPreviewSchedule.maturityMonth}, Hari ke-${bankPreviewSchedule.maturityDayOfMonth}; ${bankMonths} kali pembayaran).<br>
                ${secured ? `Agunan tersedia Rp ${fmtRp(getAvailableKosCollateralValue())}; kebutuhan agunan Rp ${fmtRp(Math.ceil(amount * 1.25))}.` : 'Pinjaman tanpa agunan.'}
              </div>
              <button id="bank-loan-apply" ${bankLoanAccess.unlocked ? '' : 'disabled'} class="game-btn w-full rounded-xl bg-sky-400 py-2.5 font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">Ajukan dan cairkan</button>
              <div class="text-[9px] leading-relaxed ${bankLoanAccess.unlocked ? 'text-slate-400' : 'text-amber-200'}">${bankLoanAccess.unlocked ? 'Pengingat pembayaran simulasi muncul lewat Wassap mulai H-7.' : `Pengajuan terkunci. Perlu 2 blok dan 8 kamar aktif (${bankLoanAccess.activeBlockCount}/2 blok, ${bankLoanAccess.activeRoomCount}/8 kamar).`}</div>
            </section>` : `
            <section class="rounded-2xl border border-rose-300/25 bg-slate-900/90 p-3 space-y-2.5">
              <div class="font-extrabold text-white">Ajukan pinjaman Dana Kilat</div>
              <label class="block space-y-1 text-[10px] font-bold text-slate-300">Nominal (Rp 10 jt–50 jt)
                <select id="pinjol-loan-amount" class="game-select game-select-pinjol w-full">${amountOptions}</select>
              </label>
              <label class="block space-y-1 text-[10px] font-bold text-slate-300">Tenor (14–365 hari; maksimal 12 bulan)
                <select id="pinjol-tenor-days" class="game-select game-select-pinjol w-full">${pinjolTenorOptions}</select>
              </label>
              <div class="rounded-xl bg-slate-950/80 p-2 text-[10px] leading-relaxed text-slate-300">Pinjol ini simulasi fiktif di dalam game. Biaya ${(Number(pinjolTerms?.dailyRate || 0) * 100).toFixed(1)}%/hari mengikuti kelompok tenor konsumtif yang dipublikasikan OJK; tidak ada denda keterlambatan tambahan.<br>
                Estimasi total pengembalian: <b class="text-emerald-200">Rp ${fmtRp(pinjolTerms?.totalPayment || 0)}</b>.<br>
                Angsuran <b class="text-rose-200">Rp ${fmtRp(pinjolTerms?.installmentAmount || 0)}</b> &#215; ${pinjolTerms?.installmentCount || 0}; total biaya <b>Rp ${fmtRp(pinjolTerms?.totalInterest || 0)}</b>.<br>
                Jatuh tempo pertama: <b class="text-rose-200">${fmtDateFromGameDay(state.day + Math.min(tenorDays, pinjolTerms.intervalDays))}</b>. Estimasi lunas: <b class="text-rose-200">${fmtShortDate(pinjolPreviewSchedule.maturityMonth, pinjolPreviewSchedule.maturityDayOfMonth)}</b> (Bulan ke-${pinjolPreviewSchedule.maturityMonth}, Hari ke-${pinjolPreviewSchedule.maturityDayOfMonth}; ${pinjolTerms?.installmentCount || 0} kali pembayaran).
              </div>
              <button id="pinjol-loan-apply" class="game-btn w-full rounded-xl bg-rose-400 py-2.5 font-black text-slate-950">Ajukan dan cairkan</button>
              <div class="text-[9px] leading-relaxed text-slate-400">Pengingat pembayaran simulasi muncul lewat Wassap mulai H-14.</div>
            </section>`}
          <section class="space-y-2">
            <div class="font-extrabold text-white">Riwayat pinjaman</div>
            ${appLoans.length ? appLoans.slice().reverse().map((loan) => `
              <article class="rounded-xl border border-white/10 bg-slate-950/70 p-2.5 space-y-1">
                <div class="flex justify-between gap-2"><b class="text-white">Rp ${fmtRp(loan.principal)} • ${loan.id}</b><span class="text-[9px] ${loan.closed ? 'text-emerald-300' : loan.defaulted ? 'text-rose-300' : 'text-amber-200'}">${loan.closed ? 'Lunas' : loan.defaulted ? 'Default' : 'Aktif'}</span></div>
                <div class="text-[10px] text-slate-300">Sisa pokok Rp ${fmtRp(loan.balance)} • Angsuran Rp ${fmtRp(loan.installmentAmount)} • Jatuh tempo ${loan.nextDueDay ? `${fmtDateFromGameDay(loan.nextDueDay)} (Hari ${loan.nextDueDay})` : '-'}</div>
                ${!loan.closed && !loan.defaulted ? `<div class="text-[10px] text-sky-200">Sisa tenor ${getLoanScheduleSummary(loan, state.day).remainingMonths} bulan; ${getLoanScheduleSummary(loan, state.day).remainingPayments} kali pembayaran lagi.</div><div class="text-[10px] text-emerald-200">Pinjaman akan selesai pada Bulan ke-${getLoanScheduleSummary(loan, state.day).maturityMonth}, Hari ke-${getLoanScheduleSummary(loan, state.day).maturityDayOfMonth} (${fmtShortDate(getLoanScheduleSummary(loan, state.day).maturityMonth, getLoanScheduleSummary(loan, state.day).maturityDayOfMonth)}).</div>` : ''}
                ${loan.missedInstallments ? `<div class="text-[9px] text-rose-300">Angsuran terlewat ${loan.missedInstallments}/3</div>` : ''}
                ${loan.defaulted && !loan.closed && loan.balance > 0 ? `<button data-settle-loan="${loan.id}" class="mt-1 rounded-lg bg-amber-300 px-2 py-1 text-[9px] font-black text-slate-950">Lunasi sisa Rp ${fmtRp(loan.balance + (loan.interestRemaining || 0))}</button>` : ''}
              </article>`).join('') : `<div class="rounded-xl bg-slate-950/65 p-3 text-center text-[10px] text-slate-400">Belum ada pinjaman ${isBank ? 'bank' : 'pinjol'}.</div>`}
          </section>
        </div>`;
      document.getElementById('loan-home-btn')?.addEventListener('click', () => { state.phoneApp = 'home'; renderPhone(); });
      const updateDraft = () => {
        state.loanDraft.principal = Number(document.getElementById(isBank ? 'bank-loan-amount' : 'pinjol-loan-amount')?.value || 10_000_000);
        if (isBank) {
          state.loanDraft.months = Number(document.getElementById('bank-loan-months')?.value || 12);
          state.loanDraft.secured = document.getElementById('loan-secured')?.value === 'secured';
        } else state.loanDraft.tenorDays = Number(document.getElementById('pinjol-tenor-days')?.value || 14);
        renderPhone();
      };
      root.querySelectorAll('#bank-loan-amount, #bank-loan-months, #loan-secured, #pinjol-loan-amount, #pinjol-tenor-days').forEach((select) => select.addEventListener('change', updateDraft));
      document.getElementById('bank-loan-apply')?.addEventListener('click', () => takeBankLoan(amount, bankMonths, secured));
      document.getElementById('pinjol-loan-apply')?.addEventListener('click', () => takePinjolLoan(amount, tenorDays));
      root.querySelectorAll('[data-settle-loan]').forEach((button) => button.addEventListener('click', () => settleDefaultedLoan(button.dataset.settleLoan)));
    }

    function renderPhone() {
      const root = document.getElementById('phone-content');
      if (!root) return;
      const bankLoanAccess = getBankLoanAccessStatus();
      const hasBankLoanHistory = state.loans.contracts.some((loan) => loan.provider === 'bank');

      // Ranking belongs to a persistent Google account. Keep Guest sessions
      // away from cached leaderboard data and direct navigation to the screen.
      if (state.phoneApp === 'ranking' && state.account?.provider !== 'google') {
        state.phoneApp = 'home';
        state.rankingPlayers = [];
        state.rankingError = '';
        state.rankingLoading = false;
      }

      if (state.phoneApp === 'loan-bank' && !bankLoanAccess.unlocked && !hasBankLoanHistory) {
        state.phoneApp = 'home';
        showToast(`Pinjaman Bank terbuka setelah 2 blok dan 8 kamar aktif. Saat ini ${bankLoanAccess.activeBlockCount}/2 blok, ${bankLoanAccess.activeRoomCount}/8 kamar.`, 'warn');
      }

      if (state.phoneApp === 'loan-bank' || state.phoneApp === 'loan-pinjol') {
        renderLoanApp(state.phoneApp === 'loan-bank' ? 'bank' : 'pinjol');
        return;
      }

      if (state.phoneApp === 'home') {
        const unreadWA = state.chats.reduce((s, c) => s + (c.unread || 0), 0);
        const appN = Math.max(0, Number(state.applicantsUnread) || 0);
        const bankLoanTile = bankLoanAccess.unlocked || hasBankLoanHistory
          ? `<button data-app="loan-bank" class="ph-app rounded-3xl bg-white/10 hover:bg-white/20 border border-white/15 p-4 flex flex-col items-center gap-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg" aria-hidden="true"><svg viewBox="0 0 24 24" class="h-7 w-7 text-white" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-5 9 5M4 10h16M5 10v9m4-9v9m6-9v9m4-9v9M3 20h18" /></svg></div>
                <span class="text-xs font-bold text-white">${bankLoanAccess.unlocked ? 'Pinjaman Bank' : 'Riwayat Pinjaman Bank'}</span>
              </button>`
          : `<div class="rounded-3xl border border-white/10 bg-slate-900/70 p-3 flex flex-col items-center justify-center gap-1.5 text-center opacity-75" aria-label="Pinjaman Bank terkunci">
                <div class="grid h-11 w-11 place-items-center rounded-2xl bg-slate-800 text-sky-200" aria-hidden="true"><svg viewBox="0 0 24 24" class="h-7 w-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-5 9 5M4 10h16M5 10v9m4-9v9m6-9v9m4-9v9M3 20h18" /></svg></div>
                <span class="text-xs font-bold text-white">Pinjaman Bank</span>
                <span class="text-[9px] leading-relaxed text-slate-400">Perlu 2 blok dan 8 kamar aktif<br>${bankLoanAccess.activeBlockCount}/2 blok | ${bankLoanAccess.activeRoomCount}/8 kamar</span>
              </div>`;
        root.innerHTML = `
          <div class="flex-1 min-h-0 overflow-y-auto phone-scroll bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 flex flex-col justify-start gap-6">
            <div class="text-center pt-3 shrink-0">
              <div class="text-3xl font-black text-white tabular-nums">${fmtDayClock(state.gameMinutes)}</div>
              <div class="text-xs text-sky-200/80 mt-1">Bulan ${state.month} • Hari ke-${state.dayOfMonth} • Rating ⭐ ${state.reputation.toFixed(1)}</div>
            </div>
            <div class="grid grid-cols-2 gap-3.5 shrink-0">
              <button data-app="pencari" class="ph-app relative rounded-3xl bg-white/10 hover:bg-white/20 border border-white/15 p-4 flex flex-col items-center gap-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-2xl shadow-lg">🔎</div>
                <span class="text-xs font-bold text-white">Pencari Kos</span>
                ${appN > 0 ? `<span class="absolute top-2 right-2 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">${appN}</span>` : ''}
              </button>
              <button data-app="wassap" class="ph-app relative rounded-3xl bg-white/10 hover:bg-white/20 border border-white/15 p-4 flex flex-col items-center gap-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center text-2xl shadow-lg">💬</div>
                <span class="text-xs font-bold text-white">Wassap</span>
                ${unreadWA > 0 ? `<span class="absolute top-2 right-2 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">${unreadWA}</span>` : ''}
              </button>
              <button data-app="bank" class="ph-app rounded-3xl bg-white/10 hover:bg-white/20 border border-white/15 p-4 flex flex-col items-center gap-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-2xl shadow-lg">🏦</div>
                <span class="text-xs font-bold text-white">KosBank</span>
              </button>
              ${bankLoanTile}
              <button data-app="loan-pinjol" class="ph-app rounded-3xl bg-white/10 hover:bg-white/20 border border-white/15 p-4 flex flex-col items-center gap-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-600 flex items-center justify-center shadow-lg" aria-hidden="true"><svg viewBox="0 0 24 24" class="h-7 w-7 text-white" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.2" /><circle cx="12" cy="11" r="3.2" /><path d="M12 9.2v3.6m1.2-2.7c-.3-.4-.7-.6-1.2-.6-.7 0-1.2.4-1.2 1s.5.8 1.2 1c.7.2 1.2.5 1.2 1s-.5 1-1.2 1c-.5 0-.9-.2-1.2-.6M10 18h4" /></svg></div>
                <span class="text-xs font-bold text-white">Dana Kilat</span>
              </button>
              <button data-app="promo" class="ph-app rounded-3xl bg-white/10 hover:bg-white/20 border border-white/15 p-4 flex flex-col items-center gap-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-400 to-pink-600 flex items-center justify-center text-2xl shadow-lg">📣</div>
                <span class="text-xs font-bold text-white">Promosi</span>
              </button>
              ${state.account?.provider === 'google' ? `<button data-app="ranking" class="ph-app rounded-3xl bg-white/10 hover:bg-white/20 border border-white/15 p-4 flex flex-col items-center gap-2 transition">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-400 to-indigo-600 flex items-center justify-center text-2xl shadow-lg">🏆</div>
                <span class="text-xs font-bold text-white">Ranking</span>
              </button>` : ''}
            </div>
            <div class="rounded-2xl bg-slate-950/60 border border-white/10 p-3 text-[11px] text-slate-300 flex items-center justify-between shrink-0">
              <span>Kas Tersedia</span>
              <span class="font-extrabold text-emerald-300 tabular-nums">Rp ${fmtRp(state.money)}</span>
            </div>
          </div>`;
        root.querySelectorAll('.ph-app').forEach((btn) => {
          btn.onclick = () => {
            state.phoneApp = btn.dataset.app;
            if (state.phoneApp === 'pencari' && state.applicantsUnread > 0) {
              state.applicantsUnread = 0;
              updateBadge();
              scheduleAutoSave();
            }
            if (state.phoneApp === 'wassap') state.whatsappView = 'list';
            renderPhone();
            if (state.phoneApp === 'ranking') loadPlayerRankings();
          };
        });
        return;
      }

      if (state.phoneApp !== 'ranking') stopRankingAutoRefresh();
      if (state.phoneApp === 'ranking') {
        startRankingAutoRefresh();
        const displayedRankings = getLiveRankingPlayers();
        const rankRows = displayedRankings.map((player) => {
          const rank = Number.isSafeInteger(player.rank) ? player.rank : 0;
          const money = Number.isSafeInteger(player.money) ? player.money : 0;
          const gold = Number.isSafeInteger(player.gold) ? player.gold : 0;
          const goldPrice = Number.isSafeInteger(player.goldPrice) ? player.goldPrice : 0;
          const totalWealth = Number.isSafeInteger(player.totalWealth) ? player.totalWealth : 0;
          const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
          return `
            <div class="rounded-xl border ${player.isMe ? 'border-amber-300/60 bg-amber-950/35' : 'border-white/10 bg-slate-800/80'} p-2.5">
              <div class="flex items-start gap-2">
                <div class="w-8 shrink-0 pt-0.5 text-center text-xs font-black text-amber-200">${medal}</div>
                <div class="min-w-0 flex-1">
                  <div class="truncate text-[11px] font-extrabold text-white">${escapeHtml(player.kosName)}</div>
                  ${player.isMe ? '<div class="text-[9px] font-semibold text-amber-200">Akun Anda</div>' : ''}
                </div>
                <div class="shrink-0 text-right">
                  <div class="text-[10px] font-extrabold text-emerald-300">Rp ${fmtRp(money)}</div>
                  <div class="text-[9px] font-bold text-amber-200">${gold.toLocaleString('id-ID')} Emas</div>
                </div>
              </div>
              <div class="mt-1 flex items-center justify-between gap-2 border-t border-white/10 pt-1 text-[8px]">
                <span class="text-slate-400">Emas @ Rp ${fmtRp(goldPrice)}/gr</span>
                <span class="text-right font-bold text-sky-200">Progres ranking • Rp ${fmtRp(totalWealth)}</span>
              </div>
            </div>`;
        }).join('');
        root.innerHTML = `
          <div class="bg-violet-700 px-3.5 py-3 shrink-0">
            <div class="flex items-center justify-between gap-2">
              <div class="font-extrabold text-sm text-white">🏆 Top 50 Ranking</div>
              <button id="ranking-refresh-btn" type="button" ${state.rankingLoading ? 'disabled' : ''} class="game-btn rounded-lg bg-violet-950/55 px-2 py-1 text-[10px] font-extrabold text-white hover:bg-violet-950 disabled:opacity-50">↻ Segarkan</button>
            </div>
            <div class="mt-1 text-[9px] text-violet-100">Top 50 • Live • Saldo dan nilai emas saat ini, dikurangi modal awal Rp 25 jt</div>
          </div>
          <div class="flex-1 overflow-y-auto phone-scroll p-3 space-y-2 text-xs">
            ${state.rankingLoading && displayedRankings.length === 0 ? '<div class="py-8 text-center text-slate-300">Mengambil data ranking...</div>' : ''}
            ${state.rankingError ? `<div role="alert" class="rounded-xl border border-rose-400/30 bg-rose-950/60 p-3 text-[10px] text-rose-200">${escapeHtml(state.rankingError)}</div>` : ''}
            ${!state.rankingLoading && !state.rankingError && displayedRankings.length === 0
              ? '<div class="py-8 text-center text-[10px] leading-relaxed text-slate-400">Belum ada progres tersimpan untuk ditampilkan. Ranking akan terisi setelah player menyimpan permainan.</div>'
              : ''}
            ${rankRows}
          </div>`;
        root.querySelector('#ranking-refresh-btn')?.addEventListener('click', () => loadPlayerRankings({ skipSave: false }));
        return;
      }

      if (state.phoneApp === 'pencari') {
        const emptyCount = state.rooms.filter((r) => !r.tenant && !r.bankSeized).length;
        if (state.securityLevel < 1) {
          root.innerHTML = `
            <div class="bg-sky-800 px-4 py-3 shrink-0">
              <div class="font-extrabold text-sm text-white">🔎 Pencari Kos</div>
              <div class="mt-1 text-[10px] text-sky-100">Pencarian calon penyewa terbuka setelah Pos Security mencapai Level 1.</div>
            </div>
            <div class="flex-1 flex items-center justify-center p-5 text-center">
              <div class="max-w-xs rounded-2xl border border-amber-300/25 bg-amber-950/35 p-4">
                <div class="text-3xl">🛡️</div>
                <div class="mt-2 text-sm font-black text-amber-100">Bangun Pos Security</div>
                <div class="mt-1 text-[10px] leading-relaxed text-slate-300">Setelah Pos Security Level 1 selesai dibangun, calon penyewa dan promosi pencarian akan dibuka.</div>
              </div>
            </div>`;
          return;
        }
        root.innerHTML = `
          <div class="bg-sky-700 px-3 py-3 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <div class="font-extrabold text-sm text-white">🔎 Pencari Kos</div>
            <div class="ml-auto flex items-center gap-1.5">
              <span class="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">${emptyCount} Kamar Kosong</span>
              <button id="applicant-regenerate-btn" type="button" ${emptyCount === 0 ? 'disabled' : ''} class="game-btn rounded-lg bg-sky-950/50 px-2 py-1 text-[9px] font-extrabold text-white hover:bg-sky-950 disabled:cursor-not-allowed disabled:opacity-50" title="Buat ulang daftar calon penghuni">↻ Cari Lagi</button>
            </div>
          </div>
          <div class="flex-1 overflow-y-auto phone-scroll p-3 space-y-2.5">
            ${state.applicants.length === 0
              ? `<div class="text-center text-xs text-slate-400 py-10">Belum ada calon penghuni masuk. Aktifkan iklan di aplikasi <b>Promosi</b> atau tunggu sebentar.</div>`
              : state.applicants.map((a) => `
                <div class="rounded-2xl bg-slate-800 border border-white/10 p-3 space-y-2">
                  <div class="flex items-center gap-2.5">
                    <img src="${a.avatar}" class="w-11 h-11 rounded-full border border-sky-400/50 object-cover" alt="" />
                    <div class="min-w-0 flex-1">
                      <div class="font-extrabold text-xs text-white truncate">${a.name}</div>
                      <div class="text-[10px] text-sky-300">${a.job} • Budget Rp ${fmtRp(a.budget)}</div>
                    </div>
                  </div>
                  <p class="text-[10px] text-slate-300 leading-relaxed">"${a.bio}"</p>
                  <div class="text-[10px] text-amber-200 bg-amber-950/50 border border-amber-500/30 rounded-xl px-2 py-1">Sifat: ${a.habit.label}</div>
                  <div class="grid grid-cols-2 gap-1.5">
                    <button data-reject="${a.id}" class="py-1.5 rounded-xl bg-slate-700 hover:bg-rose-600 text-[11px] font-bold text-white">Tolak</button>
                    <button data-accept="${a.id}" class="py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[11px] font-extrabold text-slate-950">Terima</button>
                  </div>
                </div>`).join('')}
          </div>`;
        document.getElementById('applicant-regenerate-btn')?.addEventListener('click', regenerateApplicants);
        root.querySelectorAll('[data-accept]').forEach((b) => { b.onclick = () => acceptApplicant(b.dataset.accept); });
        root.querySelectorAll('[data-reject]').forEach((b) => { b.onclick = () => rejectApplicant(b.dataset.reject); });
        return;
      }

      if (state.phoneApp === 'wassap') {
        ensureTrashCollectorChat();
        const chatAvatar = (chat, size = 'w-12 h-12') => {
          const safeAvatar = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(chat.avatar || '') ? chat.avatar : '';
          return safeAvatar
            ? `<img src="${safeAvatar}" alt="" class="${size} rounded-full object-cover" />`
            : `<div class="${size} rounded-full bg-[#dfe5e7] text-[#54656f] flex items-center justify-center text-xl">${chat.id === 'developer-support' ? '☕' : chat.id === TRASH_COLLECTOR_CHAT_ID ? '🚛' : chat.isGroup ? '👥' : '👤'}</div>`;
        };
        const getChatActionPriority = (chat) => {
          if (!chat) return { isPriority: false, needsAction: false, label: '' };
          const trashPickupState = state.randomEvents?.trashPickup;
          const trashBusy = trashPickupState && trashPickupState.status !== 'idle';
          if (chat.id === TRASH_COLLECTOR_CHAT_ID && !trashBusy && getFullTrashCenterBlocks().length > 0) {
            return { isPriority: true, needsAction: true, label: 'Angkut TC' };
          }
          if (!chat.isGroup && state.rooms.some((room) => room.motorTheftPending && room.tenant?.id === chat.id)) {
            return { isPriority: true, needsAction: true, label: 'Motor Hilang' };
          }
          const arrearsChatRoom = !chat.isGroup
            ? state.rooms.find((room) => room.tenant?.rentDecisionPending && room.tenant?.id === chat.id)
            : null;
          if (arrearsChatRoom) {
            const arrearsCount = getTenantArrearsCount(arrearsChatRoom.tenant);
            return { isPriority: true, needsAction: true, label: arrearsCount > 0 ? `Menunggak ${arrearsCount}×` : 'Menunggak' };
          }
          if (chat.id === 'wedding-rental' && state.randomEvents?.wedding?.status === 'offered') {
            return { isPriority: true, needsAction: true, label: 'Sewa Lahan' };
          }
          const romanceEv = state.randomEvents?.romance;
          if (romanceEv && chat.id === romanceEv.chatId && ['pending_choice', 'marriage_decision'].includes(romanceEv.status)) {
            return {
              isPriority: true,
              needsAction: true,
              label: romanceEv.status === 'marriage_decision' ? 'Izin Nikah' : 'Butuh Respon'
            };
          }
          if (chat.priority) return { isPriority: true, needsAction: true, label: 'Prioritas' };
          if (chat.id === 'developer-support' && !chat.developerMessageRead) {
            return { isPriority: true, needsAction: false, label: 'Prioritas' };
          }
          return { isPriority: false, needsAction: false, label: '' };
        };

        if (state.whatsappView !== 'chat') {
          const filter = state.whatsappFilter || 'all';
          const visibleChats = state.chats.filter((chat) => chat.id !== 'system-notifications');
          const priorityCount = visibleChats.filter((chat) => getChatActionPriority(chat).isPriority).length;
          const totalUnreadChats = visibleChats.filter((chat) => (chat.unread || 0) > 0).length;
          const filteredChats = visibleChats.filter((chat) => {
            if (filter === 'unread') return (chat.unread || 0) > 0;
            if (filter === 'priority') return getChatActionPriority(chat).isPriority;
            if (filter === 'groups') return chat.isGroup;
            return filter === 'all' || getConversationCategory(chat) === filter;
          });
          const chats = sortConversationsByLatest(filteredChats)
            .map((chat, idx) => ({ chat, idx, meta: getChatActionPriority(chat) }))
            .sort((a, b) => (Number(b.meta.needsAction) - Number(a.meta.needsAction)) || (Number(b.meta.isPriority) - Number(a.meta.isPriority)) || (a.idx - b.idx))
            .map(({ chat }) => chat);
          root.innerHTML = `
            <div class="flex-1 min-h-0 flex flex-col bg-white text-[#111b21]">
              <header class="shrink-0 bg-[#075e54] text-white shadow-sm">
                <div class="h-14 px-4 flex items-center justify-between gap-2">
                  <h2 class="text-xl font-medium tracking-tight">Wassap</h2>
                  <div class="flex items-center gap-2 text-lg">
                    <button id="wa-mark-all-read" type="button" ${totalUnreadChats === 0 ? 'disabled' : ''} class="game-btn rounded-full border border-white/25 bg-white/10 px-2 py-1 text-[9.5px] font-bold text-white hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45" title="Tandai semua chat sudah dibaca" aria-label="Tandai semua dibaca">✓✓ Dibaca</button>
                    <button id="wa-search-toggle" type="button" class="game-btn hover:opacity-80" aria-label="Cari chat">⌕</button>
                  </div>
                </div>
                ${state.whatsappSearchOpen ? `
                  <div class="px-3 pb-2">
                    <input id="wa-search-input" type="search" placeholder="Cari chat" class="w-full rounded-lg bg-white px-3 py-2 text-sm text-[#111b21] outline-none" />
                  </div>` : ''}
                <div class="flex h-11 items-stretch gap-1 overflow-x-auto px-2 text-[10px] font-bold uppercase tracking-wide">
                  ${[['all', 'Semua'], ['priority', priorityCount > 0 ? `Prioritas (${priorityCount})` : 'Prioritas'], ['unread', 'Belum dibaca'], ['operations', 'Operasional'], ['tenants', 'Penghuni'], ['services', 'Layanan']].map(([key, label]) => `
                    <button data-wa-filter="${key}" class="shrink-0 border-b-[3px] px-2 ${filter === key ? 'border-white text-white' : 'border-transparent text-white/70'}">${label}</button>`).join('')}
                </div>
              </header>
              <div id="wa-chat-list" class="flex-1 overflow-y-auto phone-scroll bg-white">
                ${chats.length ? chats.map((chat) => {
                  const messages = Array.isArray(chat.messages) ? chat.messages : [];
                  const last = messages[messages.length - 1];
                  const previewPrefix = !last || last.from === 'system' ? '' : last.from === 'me' ? 'Anda: ' : chat.isGroup && last.sender ? `${last.sender}: ` : '';
                  const preview = last ? `${previewPrefix}${last.text}` : 'Belum ada pesan';
                  const formattedLastTime = formatChatMessageTime(last);
                  const stamp = formattedLastTime.replace(/^[A-Za-z]{3},\s*/, '');
                  const searchText = `${chat.name} ${preview}`.toLocaleLowerCase();
                  const meta = getChatActionPriority(chat);
                  const priorityBadge = meta.needsAction
                    ? `<span class="shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-rose-700">⚠ ${escapeHtml(meta.label)}</span>`
                    : meta.isPriority
                      ? `<span class="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-amber-800">${escapeHtml(meta.label)}</span>`
                      : '';
                  const isUnread = (chat.unread || 0) > 0;
                  const rowHighlight = meta.needsAction
                    ? 'bg-rose-50/75 border-l-4 border-l-rose-500'
                    : meta.isPriority
                      ? 'bg-amber-50/75 border-l-4 border-l-amber-400'
                      : '';
                  return `
                    <div data-wa-row="${escapeHtml(chat.id)}" data-search="${escapeHtml(searchText)}" class="w-full min-h-[72px] px-3 flex items-center gap-2 hover:bg-[#f5f6f6] border-b border-[#e9edef] ${rowHighlight}">
                      <button type="button" data-wa-chat="${escapeHtml(chat.id)}" class="min-w-0 flex-1 flex items-center gap-3 py-2 text-left">
                        ${chatAvatar(chat)}
                        <span class="min-w-0 flex-1">
                          <span class="flex items-center justify-between gap-2">
                            <span class="flex min-w-0 items-center gap-1.5 text-[14px] font-medium text-[#111b21]">
                              <span class="truncate">${escapeHtml(chat.name)}</span>
                              ${priorityBadge}
                            </span>
                            <span class="shrink-0 text-[10px] ${isUnread ? 'text-[#00a884] font-bold' : 'text-[#667781]'}">${escapeHtml(stamp)}</span>
                          </span>
                          <span class="mt-1 flex items-center justify-between gap-2">
                            <span class="truncate text-[11px] ${meta.needsAction ? 'font-semibold text-rose-800/90' : 'text-[#667781]'}">${escapeHtml(preview)}</span>
                            ${isUnread ? `<span class="shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-[#25d366] text-white text-[10px] font-bold flex items-center justify-center">${chat.unread}</span>` : ''}
                          </span>
                        </span>
                      </button>
                      ${isUnread ? `<button type="button" data-wa-mark-read="${escapeHtml(chat.id)}" class="game-btn shrink-0 rounded-lg border border-emerald-300 bg-emerald-50 px-1.5 py-1 text-[8.5px] font-extrabold text-emerald-800 hover:bg-emerald-100" title="Tandai chat ini sudah dibaca" aria-label="Tandai ${escapeHtml(chat.name)} sudah dibaca">✓</button>` : ''}
                    </div>`;
                }).join('') : `<div class="px-5 py-12 text-center text-sm text-[#667781]">${filter === 'priority' ? 'Tidak ada pesan prioritas yang membutuhkan tindakan.' : 'Tidak ada chat pada kategori ini.'}</div>`}
              </div>
            </div>`;

          document.getElementById('wa-mark-all-read')?.addEventListener('click', () => {
            const marked = markAllConversationsRead(state.chats, state.gameMinutes);
            if (marked > 0) {
              scheduleAutoSave();
              showToast(`${marked} percakapan ditandai sudah dibaca.`, 'info', 2000);
            }
            updateBadge();
            renderPhone();
          });
          document.getElementById('wa-search-toggle').onclick = () => {
            state.whatsappSearchOpen = !state.whatsappSearchOpen;
            renderPhone();
            if (state.whatsappSearchOpen) document.getElementById('wa-search-input')?.focus();
          };
          document.querySelectorAll('[data-wa-filter]').forEach((button) => {
            button.onclick = () => {
              state.whatsappFilter = button.dataset.waFilter;
              renderPhone();
            };
          });
          document.querySelectorAll('[data-wa-mark-read]').forEach((button) => {
            button.onclick = (event) => {
              event.stopPropagation();
              const target = state.chats.find((chat) => chat.id === button.dataset.waMarkRead);
              if (target && markConversationRead(target, state.gameMinutes)) scheduleAutoSave();
              updateBadge();
              renderPhone();
            };
          });
          document.querySelectorAll('[data-wa-chat]').forEach((button) => {
            button.onclick = () => {
              state.activeChatId = button.dataset.waChat;
              state.whatsappView = 'chat';
              const selected = state.chats.find((chat) => chat.id === state.activeChatId);
              if (selected && markConversationRead(selected, state.gameMinutes)) scheduleAutoSave();
              updateBadge();
              renderPhone();
            };
          });
          const searchInput = document.getElementById('wa-search-input');
          if (searchInput) {
            searchInput.oninput = () => {
              const query = searchInput.value.trim().toLocaleLowerCase();
              document.querySelectorAll('[data-wa-row]').forEach((row) => {
                row.classList.toggle('hidden', !row.dataset.search.includes(query));
              });
            };
          }
          return;
        }

        const ch = state.chats.find((chat) => chat.id === state.activeChatId) || state.chats[0];
        if (!ch) return;
        const previousChatScroll = document.getElementById('wa-scroll');
        const shouldAutoScroll = !previousChatScroll
          || previousChatScroll.scrollHeight - previousChatScroll.scrollTop - previousChatScroll.clientHeight < 80;
        const previousScrollTop = previousChatScroll?.scrollTop || 0;
        const arrearsRoom = !ch.isGroup
          ? state.rooms.find((room) => room.tenant?.rentDecisionPending && room.tenant?.id === ch.id)
          : null;
        const motorTheftRoom = !ch.isGroup
          ? state.rooms.find((room) => room.motorTheftPending && room.tenant?.id === ch.id)
          : null;
        const motorTheftCompensation = motorTheftRoom
          ? Math.max(0, Number(motorTheftRoom.motorTheftCompensation) || MOTOR_THEFT_COMPENSATION)
          : 0;
        const weddingEvent = state.randomEvents?.wedding;
        const romanceEvent = state.randomEvents?.romance;
        const trashPickup = state.randomEvents?.trashPickup;
        const fullTrashBlocks = getFullTrashCenterBlocks();
        const isTrashCollectorChat = ch.id === TRASH_COLLECTOR_CHAT_ID;
        const trashPickupChoiceBar = isTrashCollectorChat ? (() => {
          const isBusy = trashPickup && trashPickup.status !== 'idle';
          const targetIds = isBusy ? (trashPickup.targetBlockIds || []) : fullTrashBlocks.map((b) => b.id);
          const targetLabel = targetIds.length ? formatBlockIdList(targetIds) : '';
          const pickupCost = calculateTrashPickupCost(fullTrashBlocks.length);
          let statusLine = `Semua Trash Center bersih. (Biaya Rp ${fmtRp(TRASH_PICKUP_COST_PER_BLOCK)}/TC)`;
          if (isBusy) {
            const sd = getGameDay(trashPickup.scheduledGameMinutes || state.gameMinutes);
            const sm = Math.floor((sd - 1) / DAYS_PER_MONTH) + 1;
            const sdom = ((sd - 1) % DAYS_PER_MONTH) + 1;
            statusLine = trashPickup.status === 'scheduled'
              ? `Terjadwal ${fmtShortDate(sm, sdom)} ${fmtDayClock(trashPickup.scheduledGameMinutes)} (${targetLabel})`
              : `Tim sampah sedang ${trashPickup.status === 'collecting' ? 'mengangkut' : 'dalam perjalanan'} (${targetLabel})`;
          } else if (fullTrashBlocks.length) {
            statusLine = `Trash Center penuh: ${targetLabel} (${fullTrashBlocks.length} TC) • Biaya Rp ${fmtRp(pickupCost)}`;
          }
          return `<div class="shrink-0 border-t border-emerald-200 bg-emerald-50 px-3 py-2">
            <div class="mb-1.5 text-[10px] font-bold ${fullTrashBlocks.length && !isBusy ? 'text-rose-800' : 'text-emerald-950'}">${escapeHtml(statusLine)}</div>
            <button data-trash-pickup="request" ${!fullTrashBlocks.length || isBusy ? 'disabled' : ''} class="game-btn w-full rounded-lg bg-emerald-600 px-2 py-2 text-[10px] font-extrabold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-400">${isBusy ? '🚛 Tim Sampah Terjadwal' : fullTrashBlocks.length ? `🚛 Ambil Sampah (${escapeHtml(targetLabel)}) • Rp ${fmtRp(pickupCost)}` : '🚛 Ambil Sampah (Tidak Ada yang Penuh)'}</button>
          </div>`;
        })() : '';
        const weddingChoiceOpen = ch.id === 'wedding-rental' && weddingEvent?.status === 'offered';
        const romanceChoiceOpen = ch.id === romanceEvent?.chatId && ['pending_choice', 'marriage_decision'].includes(romanceEvent?.status);
        const isRandomEventChat = ch.id === 'wedding-rental' || ch.id === romanceEvent?.chatId;
        const randomEventChoices = weddingChoiceOpen ? `
          <div class="shrink-0 border-t border-amber-200 bg-amber-50 px-3 py-2">
            <div class="mb-1.5 text-[10px] font-bold text-amber-950">Tawaran sewa halaman parkir: Rp 20.000.000 untuk acara dua hari.</div>
            <div class="grid grid-cols-2 gap-1.5">
              <button data-wedding-choice="accept" class="game-btn rounded-lg bg-emerald-600 px-2 py-2 text-[10px] font-extrabold text-white">Terima Sewa</button>
              <button data-wedding-choice="decline" class="game-btn rounded-lg bg-rose-600 px-2 py-2 text-[10px] font-extrabold text-white">Tolak</button>
            </div>
          </div>` : romanceChoiceOpen ? (romanceEvent.status === 'marriage_decision' ? (() => {
            const hostRoom = getTenantRoomById(romanceEvent.tenantAId);
            const rentUpdate = calculateCohabitRentUpdate(hostRoom?.rentPrice || 0);
            return `
            <div class="shrink-0 border-t border-pink-200 bg-rose-50 px-3 py-2">
              <div class="mb-1.5 text-[10px] font-bold text-rose-950">Pasangan ini ingin menikah & tinggal bersama. Tambahan biaya +25% (+Rp ${fmtRp(rentUpdate.surcharge)}/bln → Rp ${fmtRp(rentUpdate.newRent)}/bln). Penyewa bisa setuju atau menolak.</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button data-romance-choice="allow" class="game-btn rounded-lg bg-emerald-600 px-2 py-2 text-[10px] font-extrabold text-white">Izinkan (+25%)</button>
                <button data-romance-choice="separate" class="game-btn rounded-lg bg-slate-700 px-2 py-2 text-[10px] font-extrabold text-white">Tetap Terpisah</button>
              </div>
            </div>`;
          })() : `
            <div class="shrink-0 border-t border-pink-200 bg-rose-50 px-3 py-2">
              <div class="mb-1.5 text-[10px] font-bold text-rose-950">Pilih tanggapan untuk curhatan penyewa.</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button data-romance-choice="support" class="game-btn rounded-lg bg-pink-600 px-2 py-2 text-[10px] font-extrabold text-white">Dukung</button>
                <button data-romance-choice="ignore" class="game-btn rounded-lg bg-slate-700 px-2 py-2 text-[10px] font-extrabold text-white">Abaikan</button>
              </div>
            </div>`) : '';
        if (markConversationRead(ch, state.gameMinutes)) scheduleAutoSave();
        const openChatPriority = getChatActionPriority(ch);
        updateBadge();
        root.innerHTML = `
          <div class="flex-1 min-h-0 flex flex-col bg-[#efeae2] text-[#111b21]">
            <header class="h-14 shrink-0 bg-[#075e54] text-white flex items-center gap-2 px-2 shadow-sm">
              <button id="wa-back" class="game-btn w-8 h-9 text-xl" aria-label="Kembali ke daftar chat">‹</button>
              ${chatAvatar(ch, 'w-9 h-9')}
              <div class="min-w-0 flex-1">
                <div class="truncate text-[13px] font-semibold">${escapeHtml(ch.name)}</div>
                <div class="truncate text-[10px] ${openChatPriority.needsAction ? 'font-bold text-amber-200' : 'text-white/75'}">${openChatPriority.needsAction ? `⚠ Butuh tindakan: ${escapeHtml(openChatPriority.label)}` : ch.isGroup ? 'Grup penghuni kos' : ch.id === 'developer-support' ? 'Developer game' : isTrashCollectorChat ? 'Layanan angkut sampah kos' : ({ operations: 'Pengelola dan operasional', tenants: 'Penghuni kos', services: 'Layanan dan mitra', system: 'Notifikasi game' }[getConversationCategory(ch)] || 'Percakapan')}</div>
              </div>
              <div class="flex items-center gap-3 pr-1 text-lg text-white/95" aria-hidden="true"><span>⌕</span><span>⋮</span></div>
            </header>
            <div id="wa-scroll" class="flex-1 overflow-y-auto phone-scroll p-3 space-y-2" style="background-color:#efeae2;background-image:radial-gradient(circle at 20% 20%,rgba(17,27,33,.035) 0 1px,transparent 1.5px);background-size:18px 18px">
              ${(ch.messages || []).map((message) => message.from === 'system'
                ? `<div class="mx-auto max-w-[92%] rounded-lg bg-[#fff4c4] px-2.5 py-1.5 text-center text-[10px] leading-relaxed text-[#54656f] shadow-sm">${escapeHtml(message.text)}</div>`
                : `<div class="max-w-[84%] rounded-lg px-2.5 py-1.5 shadow-sm ${message.from === 'me' ? 'ml-auto rounded-tr-none bg-[#d9fdd3] text-[#111b21]' : 'mr-auto rounded-tl-none bg-white text-[#111b21]'}">
                    ${ch.isGroup && message.from !== 'me' ? `<div class="mb-0.5 text-[10px] font-semibold text-[#075e54]">${escapeHtml(message.sender)}</div>` : ''}
                    ${message.priority ? '<div class="mb-1.5 w-fit rounded-full bg-amber-100 px-2 py-0.5 text-[8px] font-black uppercase tracking-wide text-amber-800">Pesan prioritas</div>' : ''}
                    <div class="whitespace-pre-wrap break-words text-[12px] leading-snug">${escapeHtml(message.text)}</div>
                    ${message.kind === 'developerSupport' ? `
                      <div class="mt-3 grid gap-1.5 border-t border-slate-200 pt-2">
                        <a href="https://saweria.co/Cookiiieeesss" target="_blank" rel="noopener noreferrer" class="game-btn flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300">☕ Support Dev</a>
                        <button data-dev-support-later="${escapeHtml(ch.id)}" ${ch.supportLaterSent ? 'disabled' : ''} class="game-btn rounded-lg border border-emerald-300/50 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:cursor-default disabled:opacity-60">${ch.supportLaterSent ? 'Aku Supportnya nanti ya ✓' : 'Aku Supportnya nanti ya'}</button>
                      </div>` : ''}
                    <div class="mt-1 flex justify-end gap-1 text-[9px] text-[#667781]">${escapeHtml(formatChatMessageTime(message))}${message.from === 'me' ? `<span class="${message.status === 'read' ? 'text-[#53bdeb]' : 'text-[#667781]'}">${message.status === 'read' || message.status === 'delivered' ? '✓✓' : '✓'}</span>` : ''}</div>
                  </div>`).join('')}
            </div>
            ${arrearsRoom ? `<div class="shrink-0 border-t border-rose-200 bg-rose-50 px-2 py-2">
              <div class="mb-1.5 text-[10px] font-bold text-rose-950">⚠ Prioritas — Tunggakan sewa kamar ${escapeHtml(arrearsRoom.label)}: Rp ${fmtRp(arrearsRoom.tenant?.rentArrears || 0)} • Sudah ${getTenantArrearsCount(arrearsRoom.tenant)}× menunggak</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button data-arrears-keep="${escapeHtml(arrearsRoom.label)}" class="game-btn rounded-lg bg-emerald-600 px-2 py-2 text-[10px] font-extrabold text-white hover:bg-emerald-500">Pertahankan</button>
                <button data-arrears-evict="${escapeHtml(arrearsRoom.label)}" class="game-btn rounded-lg bg-rose-600 px-2 py-2 text-[10px] font-extrabold text-white hover:bg-rose-500">Usir Penyewa</button>
              </div>
            </div>` : ''}
            ${motorTheftRoom ? `<div class="shrink-0 border-t border-amber-200 bg-amber-50 px-2 py-2">
              <div class="mb-1.5 text-[10px] font-bold text-amber-950">Pilih tanggapan untuk kerugian motor: Rp ${fmtRp(motorTheftCompensation)}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button data-motor-theft-compensate="${escapeHtml(motorTheftRoom.label)}" class="game-btn rounded-lg bg-emerald-600 px-2 py-2 text-[10px] font-extrabold text-white hover:bg-emerald-500">Ganti Rugi</button>
                <button data-motor-theft-decline="${escapeHtml(motorTheftRoom.label)}" class="game-btn rounded-lg bg-rose-600 px-2 py-2 text-[10px] font-extrabold text-white hover:bg-rose-500">Biarkan Pindah</button>
              </div>
            </div>` : ''}
            ${randomEventChoices}
            ${trashPickupChoiceBar}
            ${ch.id === 'developer-support' || isRandomEventChat || isTrashCollectorChat ? `<div class="shrink-0 bg-[#f0f2f5] px-3 py-2 text-center text-[10px] text-[#667781]">${isTrashCollectorChat ? 'Gunakan tombol Ambil Sampah di atas untuk menjadwalkan tim sampah.' : isRandomEventChat && !weddingChoiceOpen && !romanceChoiceOpen ? 'Belum ada keputusan yang perlu dipilih.' : ch.id === 'developer-support' ? 'Pilih balasan di pesan developer di atas.' : 'Pilih salah satu tanggapan di atas.'}</div>` : `<div class="shrink-0 bg-[#f0f2f5] px-2 py-2">
              <div class="flex items-center gap-1.5">
                <input id="wa-input" type="text" placeholder="Ketik pesan" class="min-w-0 flex-1 rounded-full border border-[#e9edef] bg-white px-3.5 py-2.5 text-[12px] text-[#111b21] outline-none placeholder:text-[#667781]" />
                <button id="wa-send" class="h-9 w-9 shrink-0 rounded-full bg-[#00a884] text-white text-lg font-bold shadow-sm" aria-label="Kirim pesan">➤</button>
              </div>
            </div>`}
          </div>`;

        document.querySelectorAll('[data-dev-support-later]').forEach((button) => {
          button.onclick = () => sendDeveloperSupportLater(ch);
        });
        document.querySelectorAll('[data-arrears-keep]').forEach((button) => {
          button.onclick = () => resolveLateRentDecision(true, button.dataset.arrearsKeep);
        });
        document.querySelectorAll('[data-arrears-evict]').forEach((button) => {
          button.onclick = () => resolveLateRentDecision(false, button.dataset.arrearsEvict);
        });
        document.querySelectorAll('[data-motor-theft-compensate]').forEach((button) => {
          button.onclick = () => resolveMotorTheft(button.dataset.motorTheftCompensate, true);
        });
        document.querySelectorAll('[data-motor-theft-decline]').forEach((button) => {
          button.onclick = () => resolveMotorTheft(button.dataset.motorTheftDecline, false);
        });
        document.querySelectorAll('[data-wedding-choice]').forEach((button) => {
          button.onclick = () => resolveWeddingRental(button.dataset.weddingChoice);
        });
        document.querySelectorAll('[data-romance-choice]').forEach((button) => {
          button.onclick = () => resolveTenantRomanceChoice(button.dataset.romanceChoice);
        });
        document.querySelectorAll('[data-trash-pickup]').forEach((button) => {
          button.onclick = () => requestTrashPickup();
        });

        document.getElementById('wa-back').onclick = () => {
          state.whatsappView = 'list';
          renderPhone();
        };
        const sc = document.getElementById('wa-scroll');
        if (sc) sc.scrollTop = shouldAutoScroll ? sc.scrollHeight : previousScrollTop;
        const send = () => {
          const inp = document.getElementById('wa-input');
          const txt = inp?.value.trim();
          if (!txt) return;
          sendOwnerWhatsAppMessage(ch, txt);
        };
        document.getElementById('wa-send')?.addEventListener('click', send);
        document.getElementById('wa-input')?.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            send();
          }
        });
        return;
      }

      if (state.phoneApp === 'bank') {
        const occ = state.rooms.filter((r) => r.tenant && !r.bankSeized).length;
        const estDaily = state.rooms.reduce((sum, room) => sum + (room.tenant && !room.bankSeized ? getDailyRentAmount(room.rentPrice) : 0), 0);
        const pendingTotal = getPendingRentTotal();
        const nextBillDay = state.rooms
          .filter((room) => room.tenant && !room.bankSeized)
          .reduce((next, room) => Math.min(next, Number(room.tenant.nextRentBillDay) || state.day + 1), Infinity);
        const boughtCount = getPurchasedPlotsCount();
        const ownedPlots = state.kavlingPlots.filter((p) => p.status !== 'owned_npc' && !p.mergedInto);
        const estKavRev = state.kavlingPlots.reduce((s, p) => s + (p.status === 'built' && KAVLING_UPGRADES[p.builtType] ? KAVLING_UPGRADES[p.builtType].monthlyRev : 0), 0);
        const marketTrend = getGoldMarketTrend();
        const goldMaxTrade = Math.max(1, Math.floor(state.gold), Math.floor(state.money / state.goldMarket.price));
        const goldAmountOptions = [...new Set([1, 2, 5, 10, 20, 50, 100, goldMaxTrade])]
          .filter((amount) => amount <= goldMaxTrade)
          .sort((a, b) => a - b)
          .map((amount) => `<option value="${amount}" ${amount === 1 ? 'selected' : ''}>${amount} gram${amount === goldMaxTrade && amount > 1 ? ' (maksimal)' : ''}</option>`)
          .join('');
        const marketTrendLabel = { up: '▲ Naik', down: '▼ Turun', flat: '• Stabil' }[marketTrend];
        const marketTrendColor = { up: 'text-emerald-300', down: 'text-rose-300', flat: 'text-slate-300' }[marketTrend];
        root.innerHTML = `
          <div class="bg-amber-600 px-3.5 py-3 shrink-0">
            <div class="font-extrabold text-sm text-white">🏦 KosBank Juragan</div>
            <div class="flex gap-1 mt-2">
              ${[['overview','Ringkas'],['emas','Emas'],['kamar','Kamar'],['kavling','Kavling'],['mutasi','Mutasi']].map(([k, lbl]) => `
                <button data-btab="${k}" class="flex-1 py-1 rounded-lg text-[10px] font-bold ${state.bankTab === k ? 'bg-slate-950 text-amber-300' : 'bg-white/20 text-white'}">${lbl}</button>`).join('')}
            </div>
          </div>
          <div class="flex-1 overflow-y-auto phone-scroll p-3 space-y-2.5 text-xs">
            ${state.bankTab === 'overview' ? `
              <div class="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-amber-400/35 p-3.5">
                <div class="text-[10px] text-slate-400">Saldo Kas Saat Ini</div>
                <div class="text-xl font-black text-emerald-300 tabular-nums mt-0.5">Rp ${fmtRp(state.money)}</div>
                <div class="text-[10px] text-slate-300 mt-2">Tagihan Kos/Hari (sewa bulanan ÷ 30): <b>Rp ${fmtRp(estDaily)}</b> (${occ}/${state.rooms.length})</div>
                <div class="text-[9.5px] text-amber-200 mt-0.5">${Number.isFinite(nextBillDay) ? `Tagihan berikutnya: Hari ke-${nextBillDay}` : 'Belum ada penyewa untuk ditagih'} • 00.00</div>
                <div class="text-[10px] text-sky-300 mt-0.5">Usaha Kavling/Bln: <b>Rp ${fmtRp(estKavRev)}</b> (${boughtCount} rumah dibeli)</div>
                <div class="text-[10px] text-amber-200 mt-0.5"><span class="inline-flex items-center gap-1">${goldIconMarkup(12)} Emas: <b>${state.gold}</b></span> • ⚡ Boost Speed: <b>${state.speedBoosts.length}</b></div>
                ${pendingTotal > 0 ? `<button id="bank-collect-btn" class="mt-2.5 w-full py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px]">💵 Collect Tagihan (Rp ${fmtRp(pendingTotal)})</button>` : ''}
              </div>
              <div class="space-y-1.5">
                <div class="font-bold text-slate-300 text-[11px]">Ekspansi Blok Kos</div>
                ${state.blocks.map((b) => {
                  const roomCount = getBlockRoomCount(b);
                  const remaining = MAX_ROOMS_PER_BLOCK - roomCount;
                  return `
                    <div class="rounded-xl bg-slate-800 border border-white/10 p-2.5 space-y-2">
                      <div class="flex items-center justify-between gap-2">
                        <div class="min-w-0">
                          <div class="font-bold text-white">${b.name} (${b.col})</div>
                          <div class="text-[10px] text-slate-400">${b.building ? `Konstruksi ${b.buildRoomCount} kamar • Sisa <span data-build-countdown="${b.id}">${formatConstructionTime(b.buildLeft)}</span>` : `${roomCount}/${MAX_ROOMS_PER_BLOCK} kamar • Rp ${fmtRp(RAB_PER_ROOM)} per kamar`}</div>
                        </div>
                        ${remaining === 0 ? `<span class="text-[10px] font-bold text-emerald-300">Aktif</span>` : b.building ? `<span class="text-[10px] font-bold text-sky-300">⏳</span>` : ''}
                      </div>
                      ${remaining > 0 && !b.building ? `
                        ${renderBuildSpeedSelector(b.id)}
                        ${renderPaymentMethodSelector('block')}
                        <div class="grid ${remaining > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">
                          <button data-build="${b.id}" data-room-count="1" class="rounded-lg bg-amber-400 hover:bg-amber-300 px-2 py-1.5 text-slate-950 font-extrabold text-[10px]">+1 Kamar • ${formatPaymentAmount(state.paymentMethods.block, RAB_PER_ROOM, 10)}</button>
                          ${remaining > 1 ? `<button data-build="${b.id}" data-room-count="${remaining}" class="rounded-lg bg-emerald-400 hover:bg-emerald-300 px-2 py-1.5 text-slate-950 font-extrabold text-[10px]">${roomCount === 0 ? 'Bangun 4' : `Lengkapi ${remaining}`} • ${formatPaymentAmount(state.paymentMethods.block, RAB_PER_ROOM * remaining, 10 * remaining)}</button>` : ''}
                        </div>` : ''}
                    </div>`;
                }).join('')}
              </div>` : state.bankTab === 'emas' ? `
              <div class="rounded-2xl bg-gradient-to-br from-amber-950/80 to-slate-900 border border-amber-300/35 p-3.5 space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="text-[10px] text-slate-400">Harga Emas game • 1 gram</div>
                    <div class="text-lg font-black text-amber-200 tabular-nums">Rp ${fmtRp(state.goldMarket.price)}</div>
                  </div>
                  <span class="rounded-full bg-slate-950/70 px-2 py-1 text-[10px] font-extrabold ${marketTrendColor}">${marketTrendLabel}</span>
                </div>
                ${renderGoldMarketChart()}
                <div class="grid grid-cols-2 gap-2 text-[10px]">
                  <div class="rounded-xl bg-slate-950/60 p-2"><span class="text-slate-400">Saldo Kas</span><div class="font-extrabold text-emerald-300">Rp ${fmtRp(state.money)}</div></div>
                  <div class="rounded-xl bg-slate-950/60 p-2"><span class="text-slate-400">Saldo Emas</span><div class="font-extrabold text-amber-200">${state.gold} Emas</div></div>
                </div>
                <label class="block space-y-1 text-[10px] font-bold text-slate-300" for="gold-trade-amount">
                  Jumlah Emas
                  <select id="gold-trade-amount" class="game-select game-select-gold w-full">${goldAmountOptions}</select>
                </label>
                <div id="gold-trade-preview" class="rounded-xl bg-slate-950/60 p-2 text-[10px] text-slate-300"></div>
                <div class="grid grid-cols-2 gap-2">
                  <button data-gold-trade="buy" class="game-btn py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px]"><span class="inline-flex items-center justify-center gap-1.5">${goldIconMarkup(14)}<span>Beli Emas</span></span></button>
                  <button data-gold-trade="sell" class="game-btn py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px]">💰 Jual Emas</button>
                </div>
                <p class="text-[9px] leading-relaxed text-slate-400">Harga acuan Emas mengikuti nilai per gram versi game. Perubahan harga bergerak acak tiap 7 hari game dan tidak mengambil data atau berita nyata.</p>
              </div>` : state.bankTab === 'kamar' ? (() => {
                const roomFilter = state.roomBlockFilter || 'all';
                const builtBlocks = state.blocks.filter((b) => getBlockRoomCount(b) > 0);
                const activeFilter = roomFilter === 'all' || state.blocks.some((b) => b.id === roomFilter) ? roomFilter : 'all';
                const filteredBlocks = activeFilter === 'all' ? state.blocks : state.blocks.filter((b) => b.id === activeFilter);
                const filteredRooms = activeFilter === 'all' ? state.rooms : state.rooms.filter((rm) => rm.blockId === activeFilter);
                const filterChip = (id, label, count) => {
                  const active = activeFilter === id;
                  return `<button type="button" data-room-block-filter="${id}" class="game-btn shrink-0 rounded-xl px-2.5 py-1 text-[9.5px] font-extrabold border ${active ? 'bg-sky-500 text-slate-950 border-sky-300' : 'bg-slate-800 text-slate-300 border-white/10 hover:bg-slate-700'}">${label} <span class="${active ? 'text-slate-900' : 'text-slate-400'}">(${count})</span></button>`;
                };
                return `
              <div class="space-y-2.5">
                <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 phone-scroll" aria-label="Filter blok kamar">
                  ${filterChip('all', 'Semua', state.rooms.length)}
                  ${state.blocks.map((block) => filterChip(block.id, `Blok ${block.id}`, state.rooms.filter((rm) => rm.blockId === block.id).length)).join('')}
                </div>
                <section class="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-950/65 via-slate-900 to-slate-800 p-3 space-y-2.5">
                  <div class="flex items-start gap-2">
                    <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-400/15 text-lg">🗑️</span>
                    <div class="min-w-0 flex-1">
                      <div class="text-[11px] font-black uppercase tracking-wide text-emerald-200">Upgrade Tambahan</div>
                      <div class="text-[10px] font-bold text-white">Trash Center Blok • 660 L</div>
                      <div class="mt-0.5 text-[9px] leading-relaxed text-slate-300">Tempat pembuangan besar di sisi kanan blok. Harga acuan unit outdoor 660 L.</div>
                    </div>
                  </div>
                  <div class="space-y-1.5">
                    ${filteredBlocks.map((block) => {
                      const active = Boolean(block.trashCenterPurchased);
                      const available = getBlockRoomCount(block) > 0;
                      const tcLv = getTrashCenterLevel(block);
                      const tcCap = getTrashCenterCapacity(block);
                      const nextTc = active ? getNextTrashCenterUpgrade(block) : null;
                      const canUpgrade = Boolean(nextTc && state.money >= nextTc.cost);
                      return `<div class="flex items-center justify-between gap-2 rounded-xl border ${active ? 'border-emerald-400/25 bg-emerald-950/35' : 'border-white/10 bg-slate-950/40'} px-2.5 py-2">
                        <div class="min-w-0">
                          <div class="text-[10px] font-bold text-white">${block.name} ${active ? `<span class="text-[8.5px] text-amber-300">• Lv ${tcLv}/${MAX_TRASH_CENTER_LEVEL}</span>` : ''}</div>
                          <div class="text-[9px] ${active ? (block.trashCenterFull ? 'text-rose-300 font-bold' : 'text-emerald-300') : 'text-slate-400'}">${active ? (block.trashCenterFull ? `PENUH! (${block.trashCenterCount || 0}/${tcCap}) • Angkut Rp ${fmtRp(TRASH_PICKUP_COST_PER_BLOCK)}/TC` : `Terpasang • ${block.trashCenterCount || 0}/${tcCap} kantong`) : available ? `Rp ${fmtRp(TRASH_CENTER_INSTALL_COST)}` : 'Bangun kamar dulu'}</div>
                          ${nextTc ? `<div class="text-[8.5px] text-sky-300/90 mt-0.5">Upgrade Lv ${nextTc.level}: ${nextTc.capacity} kantong • Rp ${fmtRp(nextTc.cost)}</div>` : ''}
                        </div>
                        ${!active
                          ? `<button data-trash-center="${block.id}" ${!available ? 'disabled' : ''} class="game-btn shrink-0 rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:bg-slate-700 disabled:text-slate-400">Pasang</button>`
                          : nextTc
                            ? `<button data-upgrade-trash-center="${block.id}" ${!canUpgrade ? 'disabled' : ''} class="game-btn shrink-0 rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400">Upgrade Lv ${nextTc.level}</button>`
                            : `<span class="shrink-0 rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold bg-emerald-500/20 text-emerald-200">✓ MAX</span>`}
                      </div>`;
                    }).join('')}
                  </div>
                </section>
                ${filteredRooms.length === 0 ? `<div class="rounded-2xl border border-white/10 bg-slate-800/70 px-3 py-6 text-center text-[11px] text-slate-400">Belum ada kamar yang dibangun di ${activeFilter === 'all' ? 'kos ini' : `Blok ${activeFilter}`}.${builtBlocks.length ? ' Pilih blok lain atau bangun kamar dulu.' : ''}</div>` : filteredRooms.map((rm) => {
                  const redeemCost = Math.max(1, Number(rm.seizedValue) || RAB_PER_ROOM);
                  return `
                  <div class="rounded-2xl bg-slate-800 border ${rm.bankSeized ? 'border-rose-400/45' : 'border-white/10'} p-2.5 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-extrabold text-white">Kamar ${rm.label} <span class="text-[9px] text-sky-300">WC Dalam</span></span>
                      <span class="text-[10px] font-bold ${rm.bankSeized ? 'text-rose-300' : rm.tenant ? 'text-emerald-300' : 'text-slate-400'}">${rm.bankSeized ? 'Disita Bank 🔒' : rm.tenant ? (rm.coTenant ? `💑 ${rm.tenant.name.split(' ')[0]} &amp; ${rm.coTenant.name.split(' ')[0]}` : rm.tenant.name.split(' ')[0]) : 'Kosong'} • Rp ${fmtRp(rm.rentPrice)}</span>
                    </div>
                    ${rm.bankSeized ? `<button data-redeem-room="${rm.label}" class="game-btn w-full rounded-xl bg-rose-600 hover:bg-rose-500 px-2.5 py-2 text-[10px] font-extrabold text-white">🔓 Tebus Sitaan Bank • Rp ${fmtRp(redeemCost)}</button>` : ''}
                    ${rm.tenant && rm.coTenant ? `<div class="rounded-lg border border-rose-400/35 bg-rose-950/45 px-2 py-1 text-[9px] font-bold text-rose-100">💍 Menikah • Tinggal Bersama: ${escapeHtml(rm.tenant.name)} &amp; ${escapeHtml(rm.coTenant.name)}${rm.cohabitSurcharge > 0 ? ` <span class="text-amber-200">(+25%: +Rp ${fmtRp(rm.cohabitSurcharge)})</span>` : ''}</div>` : ''}
                    ${rm.tenant ? `<div class="grid grid-cols-2 gap-1 text-[9px]"><div class="rounded-lg bg-slate-950/70 px-2 py-1 text-sky-200">Kenyamanan <b>${getTenantComfort(rm)}%</b></div><div class="rounded-lg bg-slate-950/70 px-2 py-1 text-emerald-200">Kepuasan <b>${getTenantSatisfaction(rm)}%</b></div>${getTenantArrearsCount(rm.tenant) > 0 ? `<div class="col-span-2 rounded-lg border ${rm.tenant.rentDecisionPending ? 'border-rose-400/35 bg-rose-950/45 text-rose-200' : 'border-amber-400/30 bg-amber-950/40 text-amber-200'} px-2 py-1 font-bold flex items-center justify-between gap-1"><span>${rm.tenant.rentDecisionPending ? '⏰ Sedang Menunggak' : '📋 Riwayat Tunggakan'}</span><span>${getTenantArrearsCount(rm.tenant)}× menunggak</span></div>` : ''}</div>` : ''}
                    <div class="grid grid-cols-2 gap-1.5">
                      ${Object.entries(UPGRADE_DEFS).map(([k, d]) => {
                        const lv = getRoomAssetLevel(rm.upgrades?.[k]);
                        const nextTier = getNextRoomUpgradeTier(k, lv);
                        const currentTier = getRoomUpgradeTier(k, lv);
                        const maxed = !nextTier;
                        const cantAfford = Boolean(nextTier && state.money < nextTier.cost);
                        const dots = Array.from({ length: MAX_ROOM_UPGRADE_LEVEL }, (_, idx) => `<span class="inline-block h-1.5 w-1.5 rounded-full ${idx < lv ? 'bg-emerald-400' : 'bg-slate-600'}"></span>`).join('');
                        return `
                        <button data-up="${rm.label}:${k}" ${maxed || cantAfford ? 'disabled' : ''} title="${maxed ? `${currentTier?.label || d.name} (Level maksimum)` : `${nextTier.detail} • +Rp ${fmtRp(nextTier.rentAdd)}/bln • +${nextTier.comfort} nyaman`}" class="px-2 py-1.5 rounded-xl text-left text-[9px] font-bold border ${maxed ? 'bg-emerald-950/65 border-emerald-500/40 text-emerald-200' : cantAfford ? 'cursor-not-allowed bg-slate-950 border-slate-700 text-slate-500 opacity-70' : 'bg-slate-900 border-white/10 text-slate-100 hover:bg-sky-600/25 hover:border-sky-400/40'}">
                          <span class="flex items-center justify-between gap-1">
                            <span class="truncate">${d.icon} ${d.name}</span>
                            <span class="shrink-0 rounded bg-slate-950/70 px-1 py-0.5 text-[7.5px] font-black ${maxed ? 'text-emerald-300' : 'text-sky-300'}">Lv ${lv}/${MAX_ROOM_UPGRADE_LEVEL}</span>
                          </span>
                          <span class="mt-0.5 flex items-center gap-0.5">${dots}<span class="ml-1 truncate text-[7.5px] font-semibold opacity-80">${maxed ? currentTier?.label || 'Maks' : nextTier.label}</span></span>
                          <span class="mt-0.5 flex items-center justify-between gap-1 text-[7.5px] font-extrabold">
                            <span class="${maxed ? 'text-emerald-300' : 'text-amber-300'}">${maxed ? '✓ MAX' : `Rp ${fmtRp(nextTier.cost)}`}</span>
                            ${maxed ? '' : `<span class="text-emerald-300">+${Math.round(nextTier.rentAdd / 1000)}rb</span>`}
                          </span>
                        </button>`;
                      }).join('')}
                    </div>
                  </div>`;
                }).join('')}
              </div>`;
              })() : state.bankTab === 'kavling' ? `
              <div class="rounded-2xl bg-slate-800/80 border border-sky-400/30 p-2.5 space-y-1.5">
                <div class="font-extrabold text-white flex justify-between"><span>Rumah Kampung Dibeli</span><span class="text-sky-300">${boughtCount} Unit</span></div>
                <div class="grid grid-cols-2 gap-1 text-[9px] text-center">
                  <div class="rounded-lg p-1 ${boughtCount >= 1 ? 'bg-emerald-900/60 text-emerald-200' : 'bg-slate-900 text-slate-400'}">1 Rmh: <b>Warung</b></div>
                  <div class="rounded-lg p-1 ${boughtCount >= 2 ? 'bg-emerald-900/60 text-emerald-200' : 'bg-slate-900 text-slate-400'}">2 Sejajar: <b>Indomart/Alfa</b></div>
                  <div class="rounded-lg p-1 ${boughtCount >= 4 ? 'bg-emerald-900/60 text-emerald-200' : 'bg-slate-900 text-slate-400'}">4 Rmh: <b>Mushola</b></div>
                  <div class="rounded-lg p-1 ${boughtCount >= 20 ? 'bg-emerald-900/60 text-emerald-200' : 'bg-slate-900 text-slate-400'}">20 Rmh: <b>Arena</b></div>
                </div>
              </div>
              <div class="space-y-1.5">
                ${ownedPlots.length === 0
                  ? `<div class="text-slate-400 text-[11px] text-center py-5">Klik rumah kampung mana saja di peta 3D untuk menawar & membelinya!</div>`
                  : ownedPlots.map((p) => `
                    <div class="rounded-xl bg-slate-800 border border-white/10 p-2.5 flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <div class="font-bold text-white truncate">Kavling #${p.num} • ${p.status === 'built' ? KAVLING_UPGRADES[p.builtType].name : 'Fondasi'}</div>
                        <div class="text-[9.5px] text-slate-400">${p.status === 'built' ? `+Rp ${fmtRp(KAVLING_UPGRADES[p.builtType].monthlyRev)}/bln` : p.status === 'building' ? `Konstruksi ${Math.ceil(p.buildLeft)} dtk` : 'Siap di-upgrade'}</div>
                      </div>
                      <button data-goto-plot="${p.id}" class="shrink-0 px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-[10px]">Lihat</button>
                    </div>`).join('')}
              </div>` : `
              <div class="space-y-1.5">
                ${state.transactions.length === 0 ? `<div class="text-slate-400 text-center py-6">Belum ada transaksi.</div>` : state.transactions.map((t) => `
                  <div class="rounded-xl bg-slate-800/80 border border-white/10 p-2 flex justify-between gap-2">
                    <div class="min-w-0">
                      <div class="text-[10px] font-semibold text-white truncate">${t.desc}</div>
                      <div class="text-[9px] text-slate-400">${t.time}</div>
                    </div>
                    <div class="text-[10px] font-extrabold tabular-nums whitespace-nowrap ${t.currency === 'gold' ? 'text-amber-300' : t.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${t.currency === 'gold' ? `${t.amount >= 0 ? '+' : '-'}${Math.abs(t.amount).toLocaleString('id-ID')} Emas` : `${t.amount >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(t.amount))}`}</div>
                  </div>`).join('')}
              </div>`}
          </div>`;
        root.querySelectorAll('[data-btab]').forEach((b) => { b.onclick = () => { state.bankTab = b.dataset.btab; renderPhone(); }; });
        root.querySelectorAll('[data-room-block-filter]').forEach((btn) => {
          btn.onclick = () => {
            state.roomBlockFilter = btn.dataset.roomBlockFilter || 'all';
            renderPhone();
          };
        });
        root.querySelectorAll('[data-trash-center]').forEach((button) => {
          button.onclick = () => buyBlockTrashCenter(button.dataset.trashCenter);
        });
        root.querySelectorAll('[data-upgrade-trash-center]').forEach((button) => {
          button.onclick = () => upgradeBlockTrashCenter(button.dataset.upgradeTrashCenter);
        });
        root.querySelectorAll('[data-redeem-room]').forEach((button) => {
          button.onclick = () => redeemBankSeizedRoom(button.dataset.redeemRoom);
        });
        const goldTradeAmount = root.querySelector('#gold-trade-amount');
        const goldTradePreview = root.querySelector('#gold-trade-preview');
        const updateGoldTradePreview = () => {
          if (!goldTradePreview) return;
          const amount = Number(goldTradeAmount?.value);
          const total = amount * state.goldMarket.price;
          goldTradePreview.textContent = Number.isSafeInteger(amount) && amount > 0 && Number.isSafeInteger(total)
            ? `${amount} Emas • Beli Rp ${fmtRp(total)} • Jual Rp ${fmtRp(total)}`
            : 'Masukkan jumlah Emas yang valid.';
        };
        goldTradeAmount?.addEventListener('change', updateGoldTradePreview);
        updateGoldTradePreview();
        root.querySelectorAll('[data-gold-trade]').forEach((button) => {
          button.onclick = () => tradeGold(button.dataset.goldTrade, goldTradeAmount?.value);
        });
        root.querySelectorAll('[data-build]').forEach((b) => {
          b.onclick = () => startBuildBlock(b.dataset.build, Number(b.dataset.roomCount), getSelectedBuildSpeedBoost(root, b.dataset.build), state.paymentMethods.block);
        });
        bindPaymentMethodSelector(root, 'block', () => renderPhoneIfOpen(true));
        root.querySelectorAll('[data-up]').forEach((b) => {
          b.onclick = () => { const [rl, k] = b.dataset.up.split(':'); buyRoomUpgrade(rl, k); };
        });
        root.querySelectorAll('[data-goto-plot]').forEach((b) => {
          b.onclick = () => focusPlot(b.dataset.gotoPlot, true);
        });
        document.getElementById('bank-collect-btn')?.addEventListener('click', () => openRentModal(false));
        return;
      }

      if (state.phoneApp === 'promo') {
        const searchUnlocked = state.securityLevel >= 1;
        root.innerHTML = `
          <div class="bg-fuchsia-700 px-4 py-3 shrink-0">
            <div class="font-extrabold text-sm text-white">📣 Promosi Kos</div>
            ${searchUnlocked ? '' : '<div class="mt-1 text-[10px] font-semibold text-amber-100">Bangun Pos Security Level 1 untuk membuka pencarian penyewa.</div>'}
            <div class="flex gap-1 mt-2">
              <button data-ptab="digital" class="flex-1 py-1 rounded-lg text-[10px] font-bold ${state.promoTab === 'digital' ? 'bg-slate-950 text-fuchsia-300' : 'bg-white/20 text-white'}">Digital Ads</button>
              <button data-ptab="kol" class="flex-1 py-1 rounded-lg text-[10px] font-bold ${state.promoTab === 'kol' ? 'bg-slate-950 text-fuchsia-300' : 'bg-white/20 text-white'}">KOL & Kampus</button>
            </div>
          </div>
          <div class="flex-1 overflow-y-auto phone-scroll p-3 space-y-2.5 text-xs">
            ${(PROMO_DEFS[state.promoTab] || []).map((p) => `
              <div class="rounded-2xl bg-slate-800 border border-white/10 p-3 space-y-1.5">
                <div class="font-extrabold text-white">${p.icon} ${p.name}</div>
                <p class="text-[10px] text-slate-300">${p.desc}</p>
                <div class="flex items-center justify-between pt-1">
                  <span class="text-[10px] font-bold text-amber-300">Rp ${fmtRp(p.cost)} • ${p.dur} dtk</span>
                  <button data-promo="${state.promoTab}:${p.id}" ${searchUnlocked ? '' : 'disabled'} class="px-3 py-1 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-white font-extrabold text-[10px] disabled:cursor-not-allowed disabled:opacity-45">${searchUnlocked ? 'Aktifkan' : 'Terkunci'}</button>
                </div>
              </div>`).join('')}
          </div>`;
        root.querySelectorAll('[data-ptab]').forEach((b) => { b.onclick = () => { state.promoTab = b.dataset.ptab; renderPhone(); }; });
        root.querySelectorAll('[data-promo]').forEach((b) => {
          b.onclick = () => { const [c, id] = b.dataset.promo.split(':'); activatePromo(c, id); };
        });
      }
    }
