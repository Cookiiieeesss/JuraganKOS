    /* =====================================================================
     * 14. TAGIHAN SEWA HARIAN & LAPORAN LABA RUGI (PnL) BULANAN
     * ===================================================================== */
    function getTenantArrearsCount(tenant) {
      if (!tenant) return 0;
      const raw = Math.floor(Number(tenant.rentArrearsCount) || 0);
      if (raw > 0) return raw;
      return (tenant.rentDecisionPending || (Number(tenant.rentArrears) || 0) > 0) ? 1 : 0;
    }

    function generateDailyRentBills(newDay) {
      if (newDay <= state.lastRentBillDay) return;
      state.lastRentBillDay = newDay;
      const occupiedRooms = state.rooms.filter((room) =>
        room.tenant && !room.bankSeized && newDay >= (Number(room.tenant.nextRentBillDay) || Infinity)
      );
      if (occupiedRooms.length === 0) {
        scheduleAutoSave();
        return;
      }

      let dailyTotal = 0;
      const newArrearsRooms = [];
      const existingPendingArrears = occupiedRooms.filter((room) => room.tenant?.rentDecisionPending).length;
      occupiedRooms.forEach((room) => {
        const tenant = room.tenant;
        const rentDayIndex = Math.max(0, Math.min(DAYS_PER_MONTH - 1, Math.floor(Number(tenant.rentDayIndex) || 0)));
        const dailyShare = getRentInstallmentAmount(room.rentPrice, rentDayIndex);
        tenant.nextRentBillDay = newDay + RENT_BILL_INTERVAL_DAYS;
        tenant.rentDayIndex = (rentDayIndex + 1) % DAYS_PER_MONTH;

        if (tenant.rentDecisionPending) {
          tenant.rentArrears = Math.max(0, Number(tenant.rentArrears) || 0) + dailyShare;
          return;
        }

        const daysSinceLastArrears = newDay - Math.max(0, Number(tenant.lastArrearsDay) || 0);
        const canTriggerArrears = newDay >= 3
          && daysSinceLastArrears >= 10
          && (existingPendingArrears + newArrearsRooms.length) < 2;
        if (canTriggerArrears && Math.random() < 0.14) {
          const arrearsShare = Math.max(dailyShare, Math.round((Number(room.rentPrice) || 0) / 4));
          tenant.rentArrears = Math.max(0, Number(tenant.rentArrears) || 0) + arrearsShare;
          tenant.rentArrearsCount = Math.max(0, Math.floor(Number(tenant.rentArrearsCount) || 0)) + 1;
          tenant.rentDecisionPending = true;
          tenant.lastArrearsDay = newDay;
          newArrearsRooms.push(room);
          const arrearsChat = ensurePrivateChat(tenant);
          arrearsChat.priority = true;
          addPrivateMessage(
            tenant,
            `Maaf Pak/Bu Juragan (${fmtDateFromGameDay(newDay)}), saya sedang ada kendala keuangan sehingga menunggak sewa sekitar Rp ${fmtRp(tenant.rentArrears)} (sudah ${tenant.rentArrearsCount}× menunggak). Saya mohon dipertahankan sampai tagihan berikutnya ya 🙏`,
            'them',
            `arrears:${newDay}:${room.label}`,
            { priority: true }
          );
          return;
        }

        const arrearsAmount = Math.max(0, Number(tenant.rentArrears) || 0);
        state.pendingRentBills.push({
          id: uid('bill'),
          roomLabel: room.label,
          tenantName: tenant.name,
          monthlyRent: room.rentPrice,
          days: 1,
          amount: dailyShare + arrearsAmount,
          arrearsAmount,
          billDay: newDay
        });
        tenant.rentArrears = 0;
        dailyTotal += dailyShare + arrearsAmount;
      });
      if (newArrearsRooms.length > 0) {
        showToast(
          `⏰ ${newArrearsRooms.length} penyewa menunggak (${newArrearsRooms.map((r) => `${r.tenant.name} ${r.label}`).join(', ')}). Tindak lanjuti lewat Wassap (Prioritas)!`,
          'warn'
        );
      }
      if (dailyTotal > 0) showToast(`Tagihan sewa harian (${fmtDateFromGameDay(newDay)}): Rp ${fmtRp(dailyTotal)}.`, 'success');
      scheduleAutoSave();
      updateHUD();
      updateRoomLabels();
      renderPhoneIfOpen();
    }

    function ensureLateRentWhatsAppAlerts() {
      const pending = getPendingLateRentRooms();
      if (!pending.length) return 0;
      pending.forEach((room) => {
        const tenant = room.tenant;
        if (!tenant) return;
        const arrearsChat = ensurePrivateChat(tenant);
        arrearsChat.priority = true;
        const arrearsCount = getTenantArrearsCount(tenant);
        addPrivateMessage(
          tenant,
          `Maaf Pak/Bu Juragan (${fmtDateFromGameDay(state.day)}), saya masih menunggak sewa Rp ${fmtRp(tenant.rentArrears)} (sudah ${arrearsCount}× menunggak). Mohon keputusan Bapak/Ibu lewat Wassap ya 🙏`,
          'them',
          `arrears-pending:${room.label}:${tenant.id}:${Math.floor(Number(tenant.lastArrearsDay) || state.day)}`,
          { priority: true }
        );
      });
      return pending.length;
    }

    function openLateRentChat(roomLabel = null) {
      const room = roomLabel
        ? state.rooms.find((item) => item.label === roomLabel && item.tenant?.rentDecisionPending)
        : getPendingLateRentRooms()[0];
      if (!room?.tenant) return false;
      ensureLateRentWhatsAppAlerts();
      state.phoneApp = 'wassap';
      state.activeChatId = room.tenant.id;
      state.whatsappView = 'chat';
      togglePhone(true);
      return true;
    }

    function getPendingLateRentRooms() {
      return state.rooms.filter((room) => room.tenant?.rentDecisionPending);
    }

    function showNextLateRentDecision(autoPause = false) {
      const pending = getPendingLateRentRooms();
      if (pending.length === 0) {
        closeLateRentDecisionModal();
        return;
      }
      ensureLateRentWhatsAppAlerts();
      openLateRentChat(pending[0].label);
      if (autoPause) {
        showToast(`⏰ ${pending.length} penyewa menunggak menunggu keputusan di Wassap (Prioritas).`, 'warn');
      }
    }

    function closeLateRentDecisionModal() {
      state.lateRentDecisionModalOpen = false;
      document.getElementById('late-rent-decision-modal')?.classList.add('hidden');
      if (state.timeSpeed === 0 && !state.pnlModalOpen && !state.rentModalOpen && !state.workModalOpen && state.savedSpeedBeforeLateRent > 0) {
        setSpeed(state.savedSpeedBeforeLateRent);
      }
    }

    function renderLateRentDecisionModal() {
      const room = getPendingLateRentRooms()[0];
      const sub = document.getElementById('late-rent-sub');
      const body = document.getElementById('late-rent-body');
      if (!room || !room.tenant || !body) return;
      const tenant = room.tenant;
      const pendingCount = getPendingLateRentRooms().length;
      if (sub) sub.textContent = `Kamar ${room.label} • ${tenant.name} • ${pendingCount} keputusan menunggu`;
      const arrearsCount = getTenantArrearsCount(tenant);
      body.innerHTML = `
        <p>${escapeHtml(tenant.name)} menunggak pembayaran sewa sebesar <b class="text-amber-200">Rp ${fmtRp(tenant.rentArrears)}</b> (sudah <b class="text-rose-300">${arrearsCount}× menunggak</b>).</p>
        <p class="rounded-xl bg-slate-800 p-3 text-slate-300">Pertahankan penyewa untuk menggabungkan tunggakan ke tagihan berikutnya, atau usir penyewa dari kamar. Tunggakan tidak berbunga.</p>`;
    }

    function resolveLateRentDecision(keepTenant, targetRoomLabel = null) {
      const room = targetRoomLabel
        ? state.rooms.find((item) => item.label === targetRoomLabel && item.tenant?.rentDecisionPending)
        : getPendingLateRentRooms()[0];
      if (!room || !room.tenant) {
        closeLateRentDecisionModal();
        return;
      }
      const tenant = room.tenant;
      const arrears = Math.max(0, Number(tenant.rentArrears) || 0);
      tenant.rentDecisionPending = false;
      const arrearsChat = state.chats.find((item) => item.id === tenant.id);
      if (arrearsChat && !room.motorTheftPending) arrearsChat.priority = false;
      if (keepTenant) {
        addPrivateMessage(tenant, `Baik, saya pertahankan dulu. Tunggakan Rp ${fmtRp(arrears)} digabung ke tagihan berikutnya ya.`, 'me');
        addPrivateMessage(tenant, 'Terima kasih banyak Pak/Bu Juragan atas pengertiannya 🙏 Saya akan segera lunasi pada tagihan berikutnya.', 'them');
        showToast(`${tenant.name} dipertahankan; tunggakan Rp ${fmtRp(arrears)} masuk tagihan berikutnya.`, 'success');
      } else {
        const roomPendingBills = state.pendingRentBills.filter((bill) => bill.roomLabel === room.label);
        const pendingBillsTotal = roomPendingBills.reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);
        const totalSettled = arrears + pendingBillsTotal;
        if (totalSettled > 0) {
          if (roomPendingBills.length > 0) {
            state.pendingRentBills = state.pendingRentBills.filter((bill) => bill.roomLabel !== room.label);
          }
          recordTransaction(
            totalSettled,
            `Pelunasan tunggakan sewa saat keluar — Kamar ${room.label} (${tenant.name})`,
            'income',
            'rev'
          );
        }
        tenant.rentArrears = 0;
        addPrivateMessage(tenant, `Maaf, karena tunggakan Rp ${fmtRp(arrears)} belum terbayar, saya terpaksa meminta Anda pindah dan biaya kos tertunggak tetap harus dilunasi.`, 'me');
        addPrivateMessage(
          tenant,
          totalSettled > 0
            ? `Baik Pak/Bu, saya mengerti. Tunggakan sebesar Rp ${fmtRp(totalSettled)} saya lunasi sekarang dan saya segera pindah dari kamar ${room.label}. Terima kasih 🙏`
            : 'Baik Pak/Bu, saya mengerti. Terima kasih sudah pernah mengizinkan saya tinggal di sini 🙏',
          'them'
        );
        evictTenant(
          room,
          totalSettled > 0
            ? `karena menunggak sewa (tunggakan Rp ${fmtRp(totalSettled)} sudah dilunasi)`
            : `karena menunggak sewa Rp ${fmtRp(arrears)}`
        );
      }
      scheduleAutoSave();
      updateHUD();
      renderPhoneIfOpen();

      if (getPendingLateRentRooms().length > 0 && state.lateRentDecisionModalOpen) renderLateRentDecisionModal();
      else closeLateRentDecisionModal();
    }

    function getPendingRentTotal() {
      return state.pendingRentBills.reduce((s, b) => s + b.amount, 0);
    }

    function openRentModal(autoPause = false) {
      if (state.pendingRentBills.length === 0) return;
      if (autoPause && state.timeSpeed > 0 && !state.rentModalOpen) {
        state.savedSpeedBeforeRent = state.timeSpeed;
        setSpeed(0);
      }
      state.rentModalOpen = true;
      renderRentModal();
      document.getElementById('rent-collect-modal')?.classList.remove('hidden');
    }

    function closeRentModal() {
      state.rentModalOpen = false;
      document.getElementById('rent-collect-modal')?.classList.add('hidden');
      if (state.timeSpeed === 0 && !state.pnlModalOpen && !state.workModalOpen && !state.lateRentDecisionModalOpen && state.savedSpeedBeforeRent > 0) {
        setSpeed(state.savedSpeedBeforeRent);
      }
    }

    function renderRentModal() {
      const sub = document.getElementById('rent-modal-sub');
      const body = document.getElementById('rent-modal-body');
      const btn = document.getElementById('rent-collect-btn');
      const total = getPendingRentTotal();
      if (sub) sub.textContent = `${state.pendingRentBills.length} tagihan harian siap collect (sewa bulanan ÷ 30 hari)`;
      if (btn) btn.textContent = `Collect Rp ${fmtRp(total)}`;
      if (!body) return;
      body.innerHTML = `
        <div class="rounded-2xl bg-emerald-950/60 border border-emerald-400/35 p-3 flex items-center justify-between">
          <div>
            <div class="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">Total Siap Di-Collect</div>
            <div class="text-lg font-black text-white tabular-nums">Rp ${fmtRp(total)}</div>
          </div>
          <span class="text-2xl">💰</span>
        </div>
        <div class="space-y-1.5">
          ${state.pendingRentBills.map((b) => `
            <div class="rounded-xl bg-slate-800/80 border border-white/10 p-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-bold text-white truncate">Kamar ${b.roomLabel} • ${b.tenantName}</div>
                <div class="text-[10px] text-slate-400">Hr ${b.billDay} • ${Math.max(1, Math.floor(Number(b.days) || 1))} hari × Rp ${fmtRp(b.monthlyRent)} ÷ 30${b.arrearsAmount ? ` + tunggakan Rp ${fmtRp(b.arrearsAmount)}` : ''}</div>
              </div>
              <div class="font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">+Rp ${fmtRp(b.amount)}</div>
            </div>`).join('')}
        </div>`;
    }

    function collectPendingRent(roomLabel = null) {
      const billsToCollect = roomLabel
        ? state.pendingRentBills.filter((bill) => bill.roomLabel === roomLabel)
        : state.pendingRentBills;
      if (billsToCollect.length === 0) {
        if (state.rentModalOpen) closeRentModal();
        return;
      }
      const total = billsToCollect.reduce((sum, bill) => sum + (Number(bill.amount) || 0), 0);
      const count = billsToCollect.length;
      state.pendingRentBills = roomLabel
        ? state.pendingRentBills.filter((bill) => bill.roomLabel !== roomLabel)
        : [];
      const scopeLabel = roomLabel ? `Kamar ${roomLabel}` : 'seluruh kamar';
      recordTransaction(total, `Collect Tagihan Sewa Harian ${scopeLabel} (${count} tagihan, sewa bulanan/30)`, 'income', 'rev');
      recordDailyMissionEvent('collect-rent');
      audio.cash();
      showToast(`✅ Berhasil collect Rp ${fmtRp(total)} dari ${scopeLabel}!`, 'success', 2000);
      addGroupMessage('Sistem', `Tagihan sewa harian ${scopeLabel} (${count} tagihan, Rp ${fmtRp(total)}) telah masuk ke KosBank.`, 'system');
      if (state.rentModalOpen) closeRentModal();
      updateHUD();
      updateRoomLabels();
      renderPhoneIfOpen();
    }

    function checkMonthRollover(newDay, { showReport = true, silent = false } = {}) {
        const newMonth = Math.floor((newDay - 1) / DAYS_PER_MONTH) + 1;
      const newDayOfMonth = ((newDay - 1) % DAYS_PER_MONTH) + 1;
      if (newMonth > state.month) {
        // Sewa kos sudah ditagih harian melalui tombol Collect, jadi tidak ditagih ganda di sini.
        const occCount = state.rooms.filter((r) => r.tenant && !r.bankSeized).length;
        // Pendapatan usaha kavling sudah tercatat satu per satu saat ada pembelian, infak, atau sesi olahraga.
        if (state.securityHired) {
          recordTransaction(-SECURITY_MONTHLY_SALARY, `Gaji Bulanan Security (${state.securityNpc?.name || 'Satpam'})`, 'expense', 'opex');
        }
        state.kavlingPlots.forEach((plot) => {
          const cfg = KAVLING_UPGRADES[plot.builtType];
          if (plot.status === 'built' && plot.staffHired && cfg?.workerMonthlySalary) {
            recordTransaction(-cfg.workerMonthlySalary, `Gaji Bulanan Pekerja ${cfg.name} Kavling #${plot.num}`, 'expense', 'opex');
          }
        });
        const assessedTax = calculateKosMonthlyTax(state.monthlyTaxableRevenue);
        state.taxDue = Math.max(0, Number(state.taxDue) || 0) + assessedTax;
        const taxPayment = Math.min(state.taxDue, Math.max(0, Number(state.money) || 0));
        if (taxPayment > 0) {
          recordTransaction(
            -taxPayment,
            `Pembayaran Pajak Usaha${assessedTax > 0 ? ` (0,5% omzet Rp ${fmtRp(state.monthlyTaxableRevenue)})` : ' (tunggakan)'}`,
            'expense',
            'tax'
          );
          state.taxDue = Math.max(0, state.taxDue - taxPayment);
        }
        if (state.taxDue > 0 && !silent) {
          showToast(`Pajak belum terbayar Rp ${fmtRp(state.taxDue)}. Sisa akan dibawa ke bulan berikutnya.`, 'warn');
        }
        const operatingProfit = state.monthlyRev - state.monthlyOpex;
        const net = operatingProfit - state.monthlyCapex;
        const margin = state.monthlyRev > 0 ? Math.round((net / state.monthlyRev) * 100) : 0;
        const monthDetails = sanitizePnlDetails(state.monthlyDetails);
        state.pnlHistory.unshift({
          month: state.month,
          rev: state.monthlyRev,
          workRev: state.monthlyWorkRev,
          opex: state.monthlyOpex,
          capex: state.monthlyCapex,
          operatingProfit,
          taxPaid: taxPayment,
          net, margin, occ: occCount, totalRooms: getRentableRoomCount(),
          details: monthDetails
        });
        if (state.pnlHistory.length > 12) state.pnlHistory.pop();
        state.pendingMonthlyAdKey = `${state.gameRunId}-month-${newMonth}`;
        state.month = newMonth;
        state.dayOfMonth = newDayOfMonth;
        state.monthlyRev = 0; state.monthlyTaxableRevenue = 0; state.monthlyWorkRev = 0; state.monthlyOpex = 0; state.monthlyCapex = 0;
        state.monthlyDetails = createEmptyPnlDetails();
        if (showReport && !state.workModalOpen) openPnlModal(true);
      } else {
        state.dayOfMonth = newDayOfMonth;
      }
    }

    function getMonthlyTaxDue() {
      return Math.max(0, Number(state.taxDue) || 0)
        + calculateKosMonthlyTax(state.monthlyTaxableRevenue);
    }

    function openPnlModal(autoPause = false) {
      if (autoPause && state.timeSpeed > 0) {
        state.savedSpeedBeforePnl = state.timeSpeed;
        setSpeed(0);
      }
      state.pnlModalOpen = true;
      document.getElementById('pnl-close-btn')?.classList.toggle('hidden', Boolean(state.pendingMonthlyAdKey));
      renderPnlModal();
      document.getElementById('pnl-modal')?.classList.remove('hidden');
    }

    function finishPnlModal() {
      state.pnlModalOpen = false;
      document.getElementById('pnl-modal')?.classList.add('hidden');
      if (state.timeSpeed === 0 && !state.rentModalOpen && !state.workModalOpen && !state.lateRentDecisionModalOpen && state.savedSpeedBeforePnl > 0) {
        setSpeed(state.savedSpeedBeforePnl);
      }
    }

    let monthlyTransitionPromise = null;
    function closePnlModal() {
      const transitionKey = state.pendingMonthlyAdKey;
      if (!transitionKey) {
        finishPnlModal();
        return;
      }
      if (monthlyTransitionPromise) return monthlyTransitionPromise;
      monthlyTransitionPromise = window.JKMonthlyTransition.runOnce(transitionKey, {
        showAd: () => window.JKAdMob?.showMonthlyInterstitial?.(),
        onComplete: () => {
          state.pendingMonthlyAdKey = null;
          finishPnlModal();
          saveGameNow(false);
          showNextLateRentDecision(true);
        }
      }).finally(() => { monthlyTransitionPromise = null; });
      return monthlyTransitionPromise;
    }

    function deriveCurrentMonthDetailsFromTransactions() {
      const monthStartDay = (Math.max(1, Number(state.month) || 1) - 1) * DAYS_PER_MONTH + 1;
      const monthEndDay = monthStartDay + DAYS_PER_MONTH - 1;
      let derived = createEmptyPnlDetails();
      for (const tx of state.transactions || []) {
        if (tx.currency === 'gold') continue;
        const dayMatch = String(tx.time || '').match(/^H(\d+)\b/);
        if (dayMatch) {
          const txDay = Number(dayMatch[1]);
          if (txDay < monthStartDay || txDay > monthEndDay) continue;
        }
        const entry = classifyPnlTransaction(tx.amount, tx.desc, tx.category);
        if (entry && entry.bucket !== 'cashflow') {
          derived = addPnlDetailAmount(derived, entry.bucket, entry.key, Math.abs(tx.amount));
        }
      }
      return derived;
    }

    function renderPnlRowList(rows, { prefix = '', colorClass = 'text-slate-200', baseRev = 0, emptyText = 'Belum ada transaksi.' } = {}) {
      if (!rows.length) return `<div class="text-[10px] text-slate-400 italic py-0.5">${emptyText}</div>`;
      return rows.map((row) => {
        const share = baseRev > 0 ? ` <span class="text-[9px] text-slate-400">(${Math.round((row.amount / baseRev) * 100)}%)</span>` : '';
        return `<div class="flex items-center justify-between gap-2 text-[10.5px]">
          <span class="text-slate-300 truncate">${escapeHtml(row.label)}${share}</span>
          <span class="font-bold ${colorClass} tabular-nums shrink-0">${prefix}Rp ${fmtRp(row.amount)}</span>
        </div>`;
      }).join('');
    }

    function renderPnlModal() {
      const sub = document.getElementById('pnl-modal-sub');
      const body = document.getElementById('pnl-modal-body');
      if (!body) return;
      const curRev = Math.max(0, Number(state.monthlyRev) || 0);
      const curOpex = Math.max(0, Number(state.monthlyOpex) || 0);
      const curCapex = Math.max(0, Number(state.monthlyCapex) || 0);
      const curOperating = curRev - curOpex;
      const curNet = curOperating - curCapex;
      const curMargin = curRev > 0 ? Math.round((curNet / curRev) * 100) : 0;
      const opMargin = curRev > 0 ? Math.round((curOperating / curRev) * 100) : 0;
      const curOcc = state.rooms.filter((r) => r.tenant && !r.bankSeized).length;
      const totalRooms = getRentableRoomCount();
      const occPct = totalRooms > 0 ? Math.round((curOcc / totalRooms) * 100) : 0;

      const storedDetails = sanitizePnlDetails(state.monthlyDetails);
      const hasStoredLines = Object.keys(storedDetails.rev).length > 0
        || Object.keys(storedDetails.opex).length > 0
        || Object.keys(storedDetails.capex).length > 0;
      const details = hasStoredLines ? storedDetails : deriveCurrentMonthDetailsFromTransactions();
      const revRows = buildPnlSectionRows('rev', details.rev, curRev);
      const opexRows = buildPnlSectionRows('opex', details.opex, curOpex);
      const capexRows = buildPnlSectionRows('capex', details.capex, curCapex);
      const cf = storedDetails.cashflow || { loanProceeds: 0, loanPrincipalPaid: 0, goldBuy: 0, goldSell: 0 };

      const monthStartDay = (Math.max(1, Number(state.month) || 1) - 1) * DAYS_PER_MONTH + 1;
      const monthEndDay = monthStartDay + DAYS_PER_MONTH - 1;
      const recentTx = (state.transactions || []).filter((tx) => {
        if (tx.currency === 'gold') return false;
        const m = String(tx.time || '').match(/^H(\d+)\b/);
        if (!m) return true;
        const d = Number(m[1]);
        return d >= monthStartDay && d <= monthEndDay;
      }).slice(0, 12);

      const estTax = calculateKosMonthlyTax(state.monthlyTaxableRevenue);
      const totalTaxObligation = getMonthlyTaxDue();
      const debtMonthly = getMonthlyDebtDue();
      const totalDebt = getTotalOutstandingDebt();
      const dateStr = fmtShortDate(state.month, state.dayOfMonth);
      if (sub) sub.textContent = `${dateStr} • Bulan ${state.month} • Okupansi ${curOcc}/${totalRooms} (${occPct}%)`;

      body.innerHTML = `
        <div class="grid grid-cols-2 gap-2">
          <div class="rounded-xl bg-emerald-950/45 border border-emerald-400/25 p-2.5">
            <div class="text-[9px] uppercase tracking-wider text-emerald-300 font-bold">Total Pendapatan</div>
            <div class="text-sm font-black text-emerald-200 tabular-nums mt-0.5">+Rp ${fmtRp(curRev)}</div>
          </div>
          <div class="rounded-xl bg-sky-950/45 border border-sky-400/25 p-2.5">
            <div class="text-[9px] uppercase tracking-wider text-sky-300 font-bold">Laba Operasional</div>
            <div class="text-sm font-black ${curOperating >= 0 ? 'text-sky-200' : 'text-rose-300'} tabular-nums mt-0.5">${curOperating >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(curOperating))}</div>
            <div class="text-[9px] text-slate-400">Margin ops ${opMargin}%</div>
          </div>
          <div class="rounded-xl bg-amber-950/45 border border-amber-400/25 p-2.5">
            <div class="text-[9px] uppercase tracking-wider text-amber-300 font-bold">Belanja Modal (Capex)</div>
            <div class="text-sm font-black text-amber-200 tabular-nums mt-0.5">-Rp ${fmtRp(curCapex)}</div>
          </div>
          <div class="rounded-xl ${curNet >= 0 ? 'bg-indigo-950/60 border-indigo-400/35' : 'bg-rose-950/60 border-rose-400/35'} border p-2.5">
            <div class="text-[9px] uppercase tracking-wider ${curNet >= 0 ? 'text-indigo-200' : 'text-rose-200'} font-bold">Laba / Rugi Bersih</div>
            <div class="text-sm font-black ${curNet >= 0 ? 'text-emerald-300' : 'text-rose-300'} tabular-nums mt-0.5">${curNet >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(curNet))}</div>
            <div class="text-[9px] text-slate-300">Margin bersih ${curMargin}%</div>
          </div>
        </div>

        <div class="rounded-2xl bg-slate-800/80 border border-emerald-400/20 p-3 space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-extrabold text-emerald-200">
            <span>A. Rincian Pendapatan</span>
            <span class="tabular-nums">+Rp ${fmtRp(curRev)}</span>
          </div>
          <div class="space-y-1 pt-1 border-t border-white/10">
            ${renderPnlRowList(revRows, { prefix: '+', colorClass: 'text-emerald-300', baseRev: curRev, emptyText: 'Belum ada pendapatan bulan ini.' })}
          </div>
        </div>

        <div class="rounded-2xl bg-slate-800/80 border border-rose-400/20 p-3 space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-extrabold text-rose-200">
            <span>B. Beban Operasional &amp; Pajak</span>
            <span class="tabular-nums">-Rp ${fmtRp(curOpex)}</span>
          </div>
          <div class="space-y-1 pt-1 border-t border-white/10">
            ${renderPnlRowList(opexRows, { prefix: '-', colorClass: 'text-rose-300', baseRev: curRev, emptyText: 'Belum ada beban operasional bulan ini.' })}
          </div>
          <div class="pt-1.5 mt-1 border-t border-white/10 flex justify-between text-[10px] text-amber-200/90">
            <span>Estimasi pajak berjalan (0,5% omzet Rp ${fmtRp(state.monthlyTaxableRevenue)})</span>
            <b class="tabular-nums">Rp ${fmtRp(estTax)}</b>
          </div>
        </div>

        <div class="rounded-2xl bg-slate-800/80 border border-amber-400/20 p-3 space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-extrabold text-amber-200">
            <span>C. Belanja Modal (Capex / Aset)</span>
            <span class="tabular-nums">-Rp ${fmtRp(curCapex)}</span>
          </div>
          <div class="space-y-1 pt-1 border-t border-white/10">
            ${renderPnlRowList(capexRows, { prefix: '-', colorClass: 'text-amber-300', emptyText: 'Belum ada pembangunan/upgrade aset bulan ini.' })}
          </div>
        </div>

        <div class="rounded-2xl bg-slate-800/80 border border-white/10 p-3 space-y-1.5">
          <div class="text-[11px] font-extrabold text-sky-200">D. Posisi Kas, Liabilitas &amp; Non-Laba</div>
          <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] pt-1 border-t border-white/10">
            <span class="text-slate-300">Kas KosBank: <b class="text-emerald-300 tabular-nums">Rp ${fmtRp(state.money)}</b></span>
            <span class="text-slate-300 text-right">Saldo Emas: <b class="text-amber-200 tabular-nums">${state.gold} gr</b></span>
            <span class="text-slate-300">Hutang Aktif: <b class="text-rose-300 tabular-nums">Rp ${fmtRp(totalDebt)}</b></span>
            <span class="text-slate-300 text-right">Cicilan/bln: <b class="text-rose-200 tabular-nums">Rp ${fmtRp(debtMonthly)}</b></span>
            <span class="text-slate-300">Pajak Terutang: <b class="text-amber-200 tabular-nums">Rp ${fmtRp(totalTaxObligation)}</b></span>
            <span class="text-slate-300 text-right">Pencairan Pinj: <b class="text-sky-200 tabular-nums">Rp ${fmtRp(cf.loanProceeds)}</b></span>
            <span class="text-slate-300">Pokok Pinj Dibayar: <b class="text-slate-200 tabular-nums">Rp ${fmtRp(cf.loanPrincipalPaid)}</b></span>
            <span class="text-slate-300 text-right">Emas Net: <b class="text-amber-200 tabular-nums">${cf.goldSell - cf.goldBuy >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(cf.goldSell - cf.goldBuy))}</b></span>
          </div>
        </div>

        <div class="rounded-2xl bg-slate-800/70 border border-white/10 p-3 space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-extrabold text-slate-200">
            <span>E. Mutasi Terbaru Bulan Ini</span>
            <span class="text-[9.5px] font-semibold text-slate-400">${recentTx.length} terakhir</span>
          </div>
          <div class="space-y-1 pt-1 border-t border-white/10 max-h-40 overflow-y-auto phone-scroll pr-1">
            ${recentTx.length === 0
              ? '<div class="text-[10px] text-slate-400 italic">Belum ada mutasi kas bulan ini.</div>'
              : recentTx.map((tx) => `
                <div class="flex items-center justify-between gap-2 text-[10px]">
                  <span class="min-w-0 truncate text-slate-300"><span class="text-slate-500 mr-1">${escapeHtml(tx.time || '')}</span>${escapeHtml(tx.desc || '-')}</span>
                  <span class="font-bold tabular-nums shrink-0 ${tx.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${tx.amount >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(tx.amount))}</span>
                </div>`).join('')}
          </div>
        </div>

        <div class="space-y-2">
          <div class="font-extrabold text-slate-200 text-[11px] uppercase tracking-wider">F. Riwayat Bulanan</div>
          ${state.pnlHistory.length === 0
            ? `<div class="text-slate-400 text-[11px] bg-slate-800/40 rounded-xl p-3 text-center">Belum ada rekap bulan selesai. Laporan otomatis terbuka setiap masuk Bulan Baru (Hari ke-1).</div>`
            : state.pnlHistory.map((h) => {
              const hOp = Number.isFinite(Number(h.operatingProfit)) ? Number(h.operatingProfit) : (Number(h.rev) || 0) - (Number(h.opex) || 0);
              const hDetails = sanitizePnlDetails(h.details);
              const hRevRows = buildPnlSectionRows('rev', hDetails.rev, h.rev);
              const hOpexRows = buildPnlSectionRows('opex', hDetails.opex, h.opex);
              const hCapexRows = buildPnlSectionRows('capex', hDetails.capex, h.capex);
              return `
              <details class="rounded-xl bg-slate-800/60 border border-white/10 p-2.5">
                <summary class="flex items-center justify-between cursor-pointer list-none gap-2">
                  <div>
                    <div class="font-bold text-white">Bulan ${h.month} • ${h.occ}/${h.totalRooms} Kamar</div>
                    <div class="text-[10px] text-slate-400">Rev Rp ${fmtRp(h.rev)} • Ops ${hOp >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(hOp))} • Capex Rp ${fmtRp(h.capex)}</div>
                  </div>
                  <div class="text-right shrink-0">
                    <div class="font-extrabold tabular-nums ${h.net >= 0 ? 'text-emerald-300' : 'text-rose-400'}">${h.net >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(h.net))}</div>
                    <div class="text-[9.5px] text-slate-400">Margin ${h.margin}% ▾</div>
                  </div>
                </summary>
                <div class="mt-2 pt-2 border-t border-white/10 space-y-2 text-[10px]">
                  <div>
                    <div class="font-bold text-emerald-200 mb-0.5">Pendapatan</div>
                    ${renderPnlRowList(hRevRows, { prefix: '+', colorClass: 'text-emerald-300', baseRev: h.rev })}
                  </div>
                  <div>
                    <div class="font-bold text-rose-200 mb-0.5">Beban Operasional &amp; Pajak</div>
                    ${renderPnlRowList(hOpexRows, { prefix: '-', colorClass: 'text-rose-300', baseRev: h.rev })}
                  </div>
                  <div>
                    <div class="font-bold text-amber-200 mb-0.5">Belanja Modal (Capex)</div>
                    ${renderPnlRowList(hCapexRows, { prefix: '-', colorClass: 'text-amber-300' })}
                  </div>
                </div>
              </details>`;
            }).join('')}
        </div>`;
      const archivedHistories = Array.isArray(state.cachedSaveData?.accountHistory) ? state.cachedSaveData.accountHistory : [];
      if (archivedHistories.length > 0) {
        body.insertAdjacentHTML('beforeend', `<div class="mt-3 space-y-2"><div class="font-extrabold text-sky-200 text-[11px] uppercase tracking-wider">Riwayat akun tertaut</div>${archivedHistories.map((archive) => `
          <div class="rounded-xl border border-sky-300/20 bg-slate-900/75 p-2.5">
            <div class="text-[10px] font-bold text-white">${escapeHtml(archive.account || 'Akun sebelumnya')} • ${escapeHtml(archive.kosName || 'Juragan Kos')}</div>
            <div class="mt-1 text-[9px] text-slate-300">${Array.isArray(archive.pnlHistory) ? archive.pnlHistory.length : 0} rekap PnL • ${Array.isArray(archive.transactions) ? archive.transactions.length : 0} transaksi tersimpan</div>
          </div>`).join('')}</div>`);
      }
    }
