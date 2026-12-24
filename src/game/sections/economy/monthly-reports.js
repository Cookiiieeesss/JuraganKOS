    /* =====================================================================
     * 14. TAGIHAN KOS MINGGUAN & LAPORAN LABA RUGI (PnL) BULANAN
     * ===================================================================== */
    function generateWeeklyRentBill(newDay) {
      if (newDay <= state.lastRentBillDay) return;
      state.lastRentBillDay = newDay;
      const occRooms = state.rooms.filter((r) => r.tenant && !r.bankSeized && newDay >= (Number(r.tenant.nextRentBillDay) || Infinity));
      if (occRooms.length === 0) {
        scheduleAutoSave();
        return;
      }

      let addedTotal = 0;
      let payableCount = 0;
      const lateRooms = [];
      occRooms.forEach((rm) => {
        const weeklyShare = getWeeklyRentAmount(rm.rentPrice);
        const tenant = rm.tenant;
        tenant.nextRentBillDay = Math.max(newDay + 1, Number(tenant.nextRentBillDay) || newDay) + RENT_BILL_INTERVAL_DAYS;
        if (Math.random() < TENANT_LATE_PAYMENT_CHANCE) {
          tenant.rentArrears = Math.max(0, Number(tenant.rentArrears) || 0) + weeklyShare;
          tenant.rentDecisionPending = true;
          lateRooms.push({ name: tenant.name, roomLabel: rm.label, amount: tenant.rentArrears });
          return;
        }
        const arrearsAmount = Math.max(0, Number(tenant.rentArrears) || 0);
        state.pendingRentBills.push({
          id: uid('bill'),
          roomLabel: rm.label,
          tenantName: tenant.name,
          monthlyRent: rm.rentPrice,
          amount: weeklyShare + arrearsAmount,
          arrearsAmount,
          billDay: newDay
        });
        tenant.rentArrears = 0;
        addedTotal += weeklyShare + arrearsAmount;
        payableCount++;
      });
      if (payableCount > 0) {
        addGroupMessage('Sistem', `💵 Tagihan sewa mingguan Hari ke-${newDay} siap ditagih (${payableCount} kamar, total Rp ${fmtRp(addedTotal)}).`, 'system');
        showToast(`💵 Tagihan mingguan ${payableCount} kamar: Rp ${fmtRp(addedTotal)}.`, 'success');
      }
      if (lateRooms.length > 0) {
        lateRooms.forEach((late) => {
          addGroupMessage('Sistem', `⏰ ${late.name} (Kamar ${late.roomLabel}) terlambat membayar sewa Rp ${fmtRp(late.amount)}. Menunggu keputusan Juragan.`, 'system');
        });
        showToast(`⏰ ${lateRooms.length} penyewa terlambat membayar. Tentukan langkah selanjutnya.`, 'warn');
        showNextLateRentDecision(true);
      }
      audio.wa();
      scheduleAutoSave();
      updateHUD();
      updateRoomLabels();
    }

    function getPendingLateRentRooms() {
      return state.rooms.filter((room) => room.tenant?.rentDecisionPending);
    }

    function showNextLateRentDecision(autoPause = true) {
      const pending = getPendingLateRentRooms();
      if (pending.length === 0) {
        closeLateRentDecisionModal();
        return;
      }
      if (autoPause && !state.lateRentDecisionModalOpen && state.timeSpeed > 0) {
        state.savedSpeedBeforeLateRent = state.timeSpeed;
        setSpeed(0);
      }
      state.lateRentDecisionModalOpen = true;
      renderLateRentDecisionModal();
      document.getElementById('late-rent-decision-modal')?.classList.remove('hidden');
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
      body.innerHTML = `
        <p>${escapeHtml(tenant.name)} terlambat membayar sewa minggu ini sebesar <b class="text-amber-200">Rp ${fmtRp(tenant.rentArrears)}</b>.</p>
        <p class="rounded-xl bg-slate-800 p-3 text-slate-300">Pertahankan penyewa untuk menggabungkan tunggakan dengan tagihan minggu depan, atau usir penyewa. Tunggakan tidak berbunga.</p>`;
    }

    function resolveLateRentDecision(keepTenant) {
      const room = getPendingLateRentRooms()[0];
      if (!room || !room.tenant) {
        showNextLateRentDecision(false);
        return;
      }
      const tenant = room.tenant;
      const arrears = Math.max(0, Number(tenant.rentArrears) || 0);
      tenant.rentDecisionPending = false;
      if (keepTenant) {
        addGroupMessage('Sistem', `Juragan mempertahankan ${tenant.name} (Kamar ${room.label}). Tunggakan Rp ${fmtRp(arrears)} akan digabung ke tagihan minggu depan.`, 'system');
        showToast(`${tenant.name} dipertahankan; tunggakan masuk tagihan minggu depan.`, 'success');
      } else {
        tenant.rentArrears = 0;
        evictTenant(room);
        addGroupMessage('Sistem', `Tunggakan sewa Rp ${fmtRp(arrears)} dihapus setelah ${tenant.name} diusir.`, 'system');
      }
      scheduleAutoSave();
      updateHUD();
      renderPhoneIfOpen();

      if (getPendingLateRentRooms().length > 0) renderLateRentDecisionModal();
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
      if (sub) sub.textContent = `${state.pendingRentBills.length} tagihan siap klaim (sewa bulanan × 7/30 hari)`;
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
                <div class="text-[10px] text-slate-400">Hr ${b.billDay} • Rp ${fmtRp(b.monthlyRent)} × 7/30 hari${b.arrearsAmount ? ` + tunggakan Rp ${fmtRp(b.arrearsAmount)}` : ''}</div>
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
      recordTransaction(total, `Collect Tagihan Kos Mingguan ${scopeLabel} (${count} tagihan, 7/30 bulanan)`, 'income', 'rev');
      recordDailyMissionEvent('collect-rent');
      audio.cash();
      showToast(`✅ Berhasil collect Rp ${fmtRp(total)} dari ${scopeLabel}!`, 'success');
      addGroupMessage('Sistem', `Tagihan sewa mingguan ${scopeLabel} (${count} tagihan, Rp ${fmtRp(total)}) telah masuk ke KosBank.`, 'system');
      if (state.rentModalOpen) closeRentModal();
      updateHUD();
      updateRoomLabels();
      renderPhoneIfOpen();
    }

    function checkMonthRollover(newDay) {
        const newMonth = Math.floor((newDay - 1) / DAYS_PER_MONTH) + 1;
      const newDayOfMonth = ((newDay - 1) % DAYS_PER_MONTH) + 1;
      if (newMonth > state.month) {
        // Sewa kos sudah ditagih mingguan melalui tombol Collect, jadi tidak ditagih ganda di sini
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
        if (state.taxDue > 0) {
          showToast(`Pajak belum terbayar Rp ${fmtRp(state.taxDue)}. Sisa akan dibawa ke bulan berikutnya.`, 'warn');
        }
        const net = state.monthlyRev - state.monthlyOpex - state.monthlyCapex;
        const margin = state.monthlyRev > 0 ? Math.round((net / state.monthlyRev) * 100) : 0;
        state.pnlHistory.unshift({
          month: state.month,
          rev: state.monthlyRev,
          workRev: state.monthlyWorkRev,
          opex: state.monthlyOpex,
          capex: state.monthlyCapex,
          net, margin, occ: occCount, totalRooms: getRentableRoomCount()
        });
        if (state.pnlHistory.length > 12) state.pnlHistory.pop();
        state.pendingMonthlyAdKey = `${state.gameRunId}-month-${newMonth}`;
        state.month = newMonth;
        state.dayOfMonth = newDayOfMonth;
        state.monthlyRev = 0; state.monthlyTaxableRevenue = 0; state.monthlyWorkRev = 0; state.monthlyOpex = 0; state.monthlyCapex = 0;
        if (!state.workModalOpen) openPnlModal(true);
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
      openPriorityDeveloperMessage();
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
        }
      }).finally(() => { monthlyTransitionPromise = null; });
      return monthlyTransitionPromise;
    }

    function renderPnlModal() {
      const sub = document.getElementById('pnl-modal-sub');
      const body = document.getElementById('pnl-modal-body');
      if (!body) return;
      const curNet = state.monthlyRev - state.monthlyOpex - state.monthlyCapex;
      const curOcc = state.rooms.filter((r) => r.tenant && !r.bankSeized).length;
      if (sub) sub.textContent = `Bulan ${state.month} • Hari ke-${state.dayOfMonth} (Okupansi ${curOcc}/${getRentableRoomCount()})`;
      body.innerHTML = `
        <div class="rounded-2xl bg-slate-800/80 border border-white/10 p-3 space-y-2">
          <div class="font-extrabold text-indigo-200 text-xs">Bulan Berjalan (Bln ${state.month})</div>
          <div class="flex justify-between"><span class="text-slate-300">Total Pemasukan (Usaha, Kerja & Hadiah)</span><span class="font-bold text-emerald-300 tabular-nums">+Rp ${fmtRp(state.monthlyRev)}</span></div>
          <div class="flex justify-between text-[11px] pl-2 text-slate-400"><span>↳ Termasuk Hasil Kerja Sampingan</span><span class="tabular-nums text-amber-300">Rp ${fmtRp(state.monthlyWorkRev)}</span></div>
          <div class="flex justify-between"><span class="text-slate-300">Biaya Operasional & Promo</span><span class="font-bold text-rose-300 tabular-nums">-Rp ${fmtRp(state.monthlyOpex)}</span></div>
          <div class="flex justify-between"><span class="text-slate-300">Belanja Modal (Bangun/Upgrade)</span><span class="font-bold text-amber-300 tabular-nums">-Rp ${fmtRp(state.monthlyCapex)}</span></div>
          <div class="border-t border-white/10 pt-2 flex justify-between text-sm">
            <span class="font-extrabold text-white">Laba / Rugi Bersih</span>
            <span class="font-black tabular-nums ${curNet >= 0 ? 'text-emerald-300' : 'text-rose-400'}">${curNet >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(curNet))}</span>
          </div>
        </div>
        <div class="space-y-2">
          <div class="font-extrabold text-slate-200 text-[11px] uppercase tracking-wider">Riwayat Bulanan</div>
          ${state.pnlHistory.length === 0
            ? `<div class="text-slate-400 text-[11px] bg-slate-800/40 rounded-xl p-3 text-center">Belum ada rekap bulan selesai. Laporan otomatis terbuka setiap masuk Bulan Baru (Hari ke-1).</div>`
            : state.pnlHistory.map((h) => `
              <div class="rounded-xl bg-slate-800/60 border border-white/10 p-2.5 flex items-center justify-between">
                <div>
                  <div class="font-bold text-white">Bulan ${h.month} • ${h.occ}/${h.totalRooms} Kamar</div>
                  <div class="text-[10px] text-slate-400">Rev Rp ${fmtRp(h.rev)} • Beban Rp ${fmtRp(h.opex + h.capex)}</div>
                </div>
                <div class="text-right">
                  <div class="font-extrabold tabular-nums ${h.net >= 0 ? 'text-emerald-300' : 'text-rose-400'}">${h.net >= 0 ? '+' : '-'}Rp ${fmtRp(Math.abs(h.net))}</div>
                  <div class="text-[10px] text-slate-400">Margin ${h.margin}%</div>
                </div>
              </div>`).join('')}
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
