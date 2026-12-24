    /* =====================================================================
     * 16. FITUR KERJA: 3 MINI-GAME 30 DETIK (BANGUN RUMAH, MANCING, TRADING)
     * ===================================================================== */
    const workGame = {
      activeType: null,
      rafId: null,
      running: false,
      lastTs: 0,
      elapsed: 0,
      duration: 30.0,
      level: 1,
      canvas: null,
      ctx: null,
      cssW: 480,
      cssH: 260,
      data: {},

      open() {
        if (state.timeSpeed > 0 && !state.workModalOpen) {
          state.savedSpeedBeforeWork = state.timeSpeed;
          setSpeed(0);
        }
        state.workModalOpen = true;
        this.stopLoop();
        this.activeType = null;
        this.renderPicker();
        document.getElementById('work-modal')?.classList.remove('hidden');
      },

      close() {
        this.stopLoop();
        this.activeType = null;
        state.workModalOpen = false;
        document.getElementById('work-modal')?.classList.add('hidden');
        if (state.timeSpeed === 0 && !state.pnlModalOpen && !state.rentModalOpen && !state.lateRentDecisionModalOpen && state.savedSpeedBeforeWork > 0) {
          setSpeed(state.savedSpeedBeforeWork);
        }
      },

      stopLoop() {
        this.running = false;
        if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      },

      mountCanvas(heightPx = 250) {
        const wrap = document.getElementById('wk-canvas-wrap');
        if (!wrap) return null;
        wrap.innerHTML = `<canvas id="wk-canvas" class="work-canvas rounded-2xl border border-white/15 bg-slate-950"></canvas>`;
        const c = document.getElementById('wk-canvas');
        const rectW = Math.max(260, Math.floor(wrap.clientWidth || 480));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.cssW = rectW;
        this.cssH = heightPx;
        c.width = rectW * dpr;
        c.height = heightPx * dpr;
        c.style.height = `${heightPx}px`;
        const ctx = c.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.canvas = c;
        this.ctx = ctx;
        return c;
      },

      flashMsg(text, colorCls = 'text-amber-300') {
        const el = document.getElementById('wk-flash');
        if (!el) return;
        el.textContent = text;
        el.className = `absolute top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/90 border border-white/20 text-xs font-black pointer-events-none speed-flash ${colorCls}`;
      },

      renderPicker() {
        document.getElementById('work-modal-title').textContent = '🛠️ Kerja Sampingan Juragan';
        document.getElementById('work-modal-sub').textContent = 'Durasi 30 detik • Bangun/Mancing: 150rb–500rb • Trading: 500rb–1jt';
        const body = document.getElementById('work-modal-body');
        if (!body) return;
        body.innerHTML = `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button data-wk-start="build" class="game-btn text-left rounded-2xl bg-gradient-to-br from-amber-900/60 to-slate-800 border border-amber-400/40 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div class="text-3xl mb-1.5">🔨</div>
                <div class="font-black text-sm text-white">Bangun Rumah</div>
                <p class="text-[10.5px] text-slate-300 mt-1 leading-relaxed">Pukul paku tepat di area hijau! Tiap 5 detik kecepatan paku bertambah cepat.</p>
              </div>
              <div class="text-[10px] font-bold text-amber-300">★1 150rb • ★2 250rb • ★3 500rb →</div>
            </button>
            <button data-wk-start="fish" class="game-btn text-left rounded-2xl bg-gradient-to-br from-sky-900/60 to-slate-800 border border-sky-400/40 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div class="text-3xl mb-1.5">🎣</div>
                <div class="font-black text-sm text-white">Mancing</div>
                <p class="text-[10.5px] text-slate-300 mt-1 leading-relaxed">Lempar kail lalu tap ikan yang muncul di permukaan! Tiap 5 detik ikan makin cepat muncul & hilang.</p>
              </div>
              <div class="text-[10px] font-bold text-sky-300">★1 150rb • ★2 250rb • ★3 500rb →</div>
            </button>
            <button data-wk-start="trade" class="game-btn text-left rounded-2xl bg-gradient-to-br from-emerald-900/60 to-slate-800 border border-emerald-400/40 p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <div class="text-3xl mb-1.5">📈</div>
                <div class="font-black text-sm text-white">Trading</div>
                <p class="text-[10.5px] text-slate-300 mt-1 leading-relaxed">Tebak candle naik atau turun! Waspada fakeout, sinyal RSI/MA5 & mean reversion.</p>
              </div>
              <div class="text-[10px] font-bold text-emerald-300">★1 500rb • ★2 750rb • ★3 1jt →</div>
            </button>
          </div>
          <div class="mt-3 rounded-2xl bg-slate-800/70 border border-white/10 p-2.5 text-center text-[10.5px] font-bold text-slate-200 space-y-1">
            <div>Bangun Rumah &amp; Mancing: <span class="text-slate-300">⭐ Rp ${fmtRp(WORK_REWARDS[1])}</span> • <span class="text-amber-300">⭐⭐ Rp ${fmtRp(WORK_REWARDS[2])}</span> • <span class="text-emerald-300">⭐⭐⭐ Rp ${fmtRp(WORK_REWARDS[3])}</span></div>
            <div>Trading Candlestick: <span class="text-slate-300">⭐ Rp ${fmtRp(TRADE_REWARDS[1])}</span> • <span class="text-amber-300">⭐⭐ Rp ${fmtRp(TRADE_REWARDS[2])}</span> • <span class="text-emerald-300">⭐⭐⭐ Rp ${fmtRp(TRADE_REWARDS[3])}</span></div>
          </div>
        `;
        body.querySelectorAll('[data-wk-start]').forEach((b) => {
          b.onclick = () => this.start(b.dataset.wkStart);
        });
      },

      start(type) {
        this.stopLoop();
        this.activeType = type;
        this.elapsed = 0;
        this.level = 1;
        this.lastTs = performance.now();
        this.running = true;
        if (type === 'build') this.setupBuild();
        else if (type === 'fish') this.setupFish();
        else if (type === 'trade') this.setupTrade();
        this.rafId = requestAnimationFrame((ts) => this.loop(ts));
      },

      updateTimerHud(extraLabel = '') {
        const left = Math.max(0, this.duration - this.elapsed);
        const tEl = document.getElementById('wk-timer');
        if (tEl) {
          tEl.textContent = `${left.toFixed(1)}d`;
          tEl.className = `text-sm font-black tabular-nums ${left <= 7 ? 'text-rose-400 animate-pulse' : 'text-white'}`;
        }
        const bar = document.getElementById('wk-timebar');
        if (bar) {
          bar.style.width = `${(left / this.duration) * 100}%`;
          bar.className = `h-full rounded-full transition-[width] duration-75 ${left <= 7 ? 'bg-rose-500' : left <= 15 ? 'bg-amber-400' : 'bg-emerald-400'}`;
        }
        if (extraLabel) {
          const lEl = document.getElementById('wk-level');
          if (lEl) lEl.textContent = extraLabel;
        }
      },

      loop(ts) {
        if (!this.running) return;
        const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
        this.lastTs = ts;
        this.elapsed += dt;

        const newLv = Math.min(6, Math.floor(this.elapsed / 5) + 1);
        const leveledUp = newLv > this.level;
        if (leveledUp) this.level = newLv;

        if (this.activeType === 'build') this.tickBuild(dt, leveledUp);
        else if (this.activeType === 'fish') this.tickFish(dt, leveledUp);
        else if (this.activeType === 'trade') this.tickTrade(dt);

        if (this.elapsed >= this.duration) {
          this.finish();
          return;
        }
        this.rafId = requestAnimationFrame((nts) => this.loop(nts));
      },

      finish() {
        this.stopLoop();
        const type = this.activeType;
        let stars = 0, label = '', statHtml = '';

        if (type === 'build') {
          label = 'Bangun Rumah';
          const d = this.data;
          stars = d.score >= 30 ? 3 : d.score >= 16 ? 2 : d.score >= 1 ? 1 : 0;
          statHtml = `Skor Paku: <b>${d.score}</b> • Paku Tertanam: <b>${d.nailsDone}</b> • Sempurna: <b>${d.perfects}×</b>`;
        } else if (type === 'fish') {
          label = 'Mancing';
          const d = this.data;
          stars = d.score >= 11 ? 3 : d.score >= 6 ? 2 : d.score >= 1 ? 1 : 0;
          statHtml = `Total Poin Ikan: <b>${d.score}</b> • Ikan Tertangkap: <b>${d.caught}</b> ekor`;
        } else {
          label = 'Trading Candle';
          const d = this.data;
          if (d.lockedSide) this.settleTrade(true);
          const total = d.wins + d.losses;
          const acc = total > 0 ? Math.round((d.wins / total) * 100) : 0;
          stars = (d.wins >= 7 || (d.wins >= 6 && acc >= 65)) ? 3 : (d.wins >= 5 || (d.wins >= 4 && acc >= 55)) ? 2 : d.wins >= 1 ? 1 : 0;
          statHtml = `Benar: <b>${d.wins}</b> • Salah: <b>${d.losses}</b> • Akurasi: <b>${acc}%</b>`;
        }

        const rewardTable = type === 'trade' ? TRADE_REWARDS : WORK_REWARDS;
        const reward = rewardTable[stars] || 0;
        if (reward > 0) {
          recordTransaction(reward, `Hasil Kerja ${label} (${stars}⭐)`, 'income', 'work');
          audio.cash();
          showToast(`🛠️ Gaji ${label} cair! ${'⭐'.repeat(stars)} (+Rp ${fmtRp(reward)})`, 'success');
          updateHUD();
          renderPhoneIfOpen();
        } else {
          audio.warn();
          showToast(`Belum ada poin pada kerja ${label}. Coba lagi!`, 'warn');
        }

        const body = document.getElementById('work-modal-body');
        if (!body) return;
        const starView = [1, 2, 3].map((i) => `<span class="text-4xl ${i <= stars ? 'text-amber-300 drop-shadow' : 'text-slate-700'}">★</span>`).join('');
        body.innerHTML = `
          <div class="rounded-2xl bg-slate-800/80 border border-white/10 p-5 text-center space-y-3">
            <div class="text-xs font-extrabold uppercase tracking-wider text-sky-300">Selesai • ${label}</div>
            <div class="flex items-center justify-center gap-2">${starView}</div>
            <div class="text-2xl font-black tabular-nums ${reward > 0 ? 'text-emerald-300' : 'text-slate-400'}">${reward > 0 ? `+Rp ${fmtRp(reward)}` : 'Rp 0,-'}</div>
            <p class="text-[11px] text-slate-300">${statHtml}</p>
            <div class="grid grid-cols-3 gap-2 pt-2">
              <button id="wk-retry-btn" class="game-btn py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs">Main Lagi</button>
              <button id="wk-menu-btn" class="game-btn py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs">Pilih Kerja</button>
              <button id="wk-done-btn" class="game-btn py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs">Selesai</button>
            </div>
          </div>`;
        document.getElementById('wk-retry-btn').onclick = () => this.start(type);
        document.getElementById('wk-menu-btn').onclick = () => this.renderPicker();
        document.getElementById('wk-done-btn').onclick = () => this.close();
      },

      /* ---------- MINI-GAME 1: BANGUN RUMAH (PUKUL PAKU) ---------- */
      setupBuild() {
        document.getElementById('work-modal-title').textContent = '🔨 Bangun Rumah — Pukul Paku';
        document.getElementById('work-modal-sub').textContent = 'Tekan tepat di zona hijau! Speed naik tiap 5 detik (★1: 1 • ★2: 16 • ★3: 30)';
        const body = document.getElementById('work-modal-body');
        body.innerHTML = `
          <div class="space-y-2.5">
            <div class="flex items-center justify-between text-[11px]">
              <span id="wk-level" class="font-extrabold text-amber-300">Speed Lv 1</span>
              <span class="font-bold text-slate-200">Skor: <b id="wk-score" class="text-emerald-300">0</b> • Paku: <b id="wk-nails">0</b></span>
              <span id="wk-timer" class="text-sm font-black tabular-nums text-white">30.0d</span>
            </div>
            <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden"><div id="wk-timebar" class="h-full bg-emerald-400 rounded-full" style="width:100%"></div></div>
            <div id="wk-canvas-wrap" class="relative"><span id="wk-flash" class="hidden"></span></div>
            <button id="wk-hit-btn" class="game-btn w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg">🔨 PUKUL PAKU! (Spasi / Tap)</button>
          </div>`;
        const wrap = document.getElementById('wk-canvas-wrap');
        const c = this.mountCanvas(235);
        const fl = document.createElement('span'); fl.id = 'wk-flash'; fl.className = 'hidden'; wrap.appendChild(fl);

        this.data = {
          marker: 0.5, dir: 1, score: 0, perfects: 0, nailsDone: 0, nailDepth: 0,
          hammerAnim: 0, shake: 0, sparks: []
        };
        const hit = () => this.hitNail();
        c.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(); });
        document.getElementById('wk-hit-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); hit(); });
      },

      hitNail() {
        if (!this.running || this.activeType !== 'build') return;
        const d = this.data;
        const dist = Math.abs(d.marker - 0.5);
        const zoneHalf = Math.max(0.085, 0.145 - (this.level - 1) * 0.011);
        const perfHalf = 0.042;
        d.hammerAnim = 1.0;

        if (dist <= perfHalf) {
          d.score += 2; d.perfects += 1; d.nailDepth += 2;
          audio.cash();
          this.flashMsg('⚡ PERFECT! +2', 'text-emerald-300');
          for (let i = 0; i < 10; i++) d.sparks.push({ x: this.cssW * 0.5, y: 120 - (3 - d.nailDepth) * 14, vx: rand(-110, 110), vy: rand(-140, -30), life: 0.45, col: '#fde047' });
        } else if (dist <= zoneHalf) {
          d.score += 1; d.nailDepth += 1;
          audio.build();
          this.flashMsg('BAGUS! +1', 'text-sky-300');
          for (let i = 0; i < 5; i++) d.sparks.push({ x: this.cssW * 0.5, y: 120 - (3 - d.nailDepth) * 14, vx: rand(-70, 70), vy: rand(-90, -20), life: 0.35, col: '#fbbf24' });
        } else {
          d.shake = 0.25;
          audio.warn();
          this.flashMsg('MELESET!', 'text-rose-400');
        }
        if (d.nailDepth >= 3) { d.nailDepth = 0; d.nailsDone += 1; }
        const sEl = document.getElementById('wk-score'); if (sEl) sEl.textContent = d.score;
        const nEl = document.getElementById('wk-nails'); if (nEl) nEl.textContent = d.nailsDone;
      },

      tickBuild(dt, leveledUp) {
        const d = this.data;
        if (leveledUp) { audio.tone(540 + this.level * 55, 0.14, 'triangle', 0.08); this.flashMsg(`⚡ SPEED UP! Lv ${this.level}`, 'text-amber-300'); }
        const speed = 0.92 + (this.level - 1) * 0.38;
        d.marker += d.dir * speed * dt;
        if (d.marker >= 1) { d.marker = 1; d.dir = -1; }
        if (d.marker <= 0) { d.marker = 0; d.dir = 1; }
        if (d.hammerAnim > 0) d.hammerAnim = Math.max(0, d.hammerAnim - dt * 5.2);
        if (d.shake > 0) d.shake = Math.max(0, d.shake - dt);
        for (let i = d.sparks.length - 1; i >= 0; i--) {
          const sp = d.sparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 320 * dt; sp.life -= dt;
          if (sp.life <= 0) d.sparks.splice(i, 1);
        }
        this.updateTimerHud(`Speed Lv ${this.level} (${(1 + (this.level - 1) * 0.4).toFixed(1)}×)`);
        this.drawBuild();
      },

      drawBuild() {
        const ctx = this.ctx, W = this.cssW, H = this.cssH, d = this.data;
        ctx.save();
        ctx.clearRect(0, 0, W, H);
        const sx = d.shake > 0 ? rand(-5, 5) : 0, sy = d.shake > 0 ? rand(-4, 4) : 0;
        ctx.translate(sx, sy);

        // Latar bengkel kayu
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // Balok kayu
        const woodY = 128;
        ctx.fillStyle = '#78350f'; ctx.fillRect(W * 0.14, woodY, W * 0.72, 34);
        ctx.fillStyle = '#92400e'; ctx.fillRect(W * 0.14, woodY, W * 0.72, 10);

        // Paku besi sesuai kedalaman
        const nx = W * 0.5;
        const stickH = Math.max(8, 52 - d.nailDepth * 16);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(nx - 5, woodY - stickH, 10, stickH + 4);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(nx - 16, woodY - stickH - 7, 32, 8);

        // Palu animasi mengayun
        ctx.save();
        const pivotX = nx + 74, pivotY = woodY - 30;
        const swing = d.hammerAnim > 0 ? -0.95 * Math.sin(d.hammerAnim * Math.PI) : 0.25;
        ctx.translate(pivotX, pivotY); ctx.rotate(swing);
        ctx.fillStyle = '#b45309'; ctx.fillRect(-68, -7, 74, 12);
        ctx.fillStyle = '#475569'; ctx.fillRect(-78, -24, 24, 46);
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-78, -24, 24, 8);
        ctx.restore();

        // Percikan pukulan
        d.sparks.forEach((sp) => {
          ctx.globalAlpha = Math.max(0, sp.life * 2);
          ctx.fillStyle = sp.col; ctx.beginPath(); ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Bar timing + sweet spot hijau + titik tengah sempurna
        const bx = 24, bw = W - 48, by = 186, bh = 28;
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill(); ctx.stroke();

        const zoneHalf = Math.max(0.085, 0.145 - (this.level - 1) * 0.011);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(bx + bw * (0.5 - zoneHalf), by + 3, bw * zoneHalf * 2, bh - 6);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(bx + bw * (0.5 - 0.042), by + 3, bw * 0.084, bh - 6);

        // Jarum penunjuk bergerak
        const mx = bx + bw * d.marker;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.roundRect(mx - 5, by - 5, 10, bh + 10, 5); ctx.fill();
        ctx.restore();
      },

      /* ---------- MINI-GAME 2: MANCING (LEMPAR KAIL & TAP IKAN) ---------- */
      setupFish() {
        document.getElementById('work-modal-title').textContent = '🎣 Mancing — Tap Ikan di Permukaan';
        document.getElementById('work-modal-sub').textContent = 'Lempar kail lalu tap ikan! Muncul & hilang makin cepat tiap 5 detik (★1: 1 • ★2: 6 • ★3: 11)';
        const body = document.getElementById('work-modal-body');
        body.innerHTML = `
          <div class="space-y-2.5">
            <div class="flex items-center justify-between text-[11px]">
              <span id="wk-level" class="font-extrabold text-sky-300">Cepat Lv 1</span>
              <span class="font-bold text-slate-200">Ikan: <b id="wk-caught" class="text-sky-300">0</b> • Poin: <b id="wk-score" class="text-emerald-300">0</b></span>
              <span id="wk-timer" class="text-sm font-black tabular-nums text-white">30.0d</span>
            </div>
            <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden"><div id="wk-timebar" class="h-full bg-emerald-400 rounded-full" style="width:100%"></div></div>
            <div id="wk-canvas-wrap" class="relative"><span id="wk-flash" class="hidden"></span></div>
            <button id="wk-cast-btn" class="game-btn w-full py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg">🎣 Lempar Kail!</button>
          </div>`;
        const wrap = document.getElementById('wk-canvas-wrap');
        const c = this.mountCanvas(260);
        const fl = document.createElement('span'); fl.id = 'wk-flash'; fl.className = 'hidden'; wrap.appendChild(fl);

        this.data = {
          cast: false, bobX: this.cssW * 0.5, bobY: this.cssH * 0.45,
          fish: [], ripples: [], popups: [], spawnIn: 0.45, reelDelay: 0,
          caught: 0, score: 0
        };
        const castTo = (tx, ty) => {
          const d = this.data;
          d.cast = true;
          d.bobX = Math.max(36, Math.min(this.cssW - 36, tx));
          d.bobY = Math.max(36, Math.min(this.cssH - 58, ty));
          d.ripples.push({ x: d.bobX, y: d.bobY, r: 4, life: 0.7 });
          d.spawnIn = Math.min(d.spawnIn, 0.25);
          audio.tone(420, 0.12, 'sine', 0.06, 220);
          const b = document.getElementById('wk-cast-btn');
          if (b) b.textContent = '🐟 Tap Ikan di Permukaan Air!';
        };
        c.addEventListener('pointerdown', (e) => {
          if (!this.running || this.activeType !== 'fish') return;
          e.preventDefault();
          const rect = c.getBoundingClientRect();
          const px = (e.clientX - rect.left) * (this.cssW / rect.width);
          const py = (e.clientY - rect.top) * (this.cssH / rect.height);
          const d = this.data;
          if (!d.cast) { castTo(px, py); return; }
          // Cek tap kena ikan yang muncul di permukaan (hitbox nyaman untuk sentuhan!)
          for (let i = d.fish.length - 1; i >= 0; i--) {
            const f = d.fish[i];
            if (Math.hypot(px - f.x, py - f.y) <= f.r + 22) {
              d.caught += 1; d.score += f.pts;
              d.ripples.push({ x: f.x, y: f.y, r: 8, life: 0.8 });
              d.popups.push({ x: f.x, y: f.y - 10, text: f.pts > 1 ? `EMAS! +${f.pts}` : '+1 Ikan!', life: 0.85, col: f.pts > 1 ? '#fde047' : '#6ee7b7' });
              d.fish.splice(i, 1);
              d.cast = false;
              d.bobX = px; d.bobY = py;
              audio.cash();
              const cEl = document.getElementById('wk-caught'); if (cEl) cEl.textContent = d.caught;
              const sEl = document.getElementById('wk-score'); if (sEl) sEl.textContent = d.score;
              const b = document.getElementById('wk-cast-btn'); if (b) b.textContent = '🎣 Lempar Kail Lagi!';
              return;
            }
          }
          // Tap air kosong: pindahkan kail ke titik sentuhan
          castTo(px, py);
        });
        document.getElementById('wk-cast-btn').addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (!this.running || this.activeType !== 'fish') return;
          castTo(rand(60, this.cssW - 60), rand(55, this.cssH - 72));
        });
      },

      tickFish(dt, leveledUp) {
        const d = this.data;
        if (leveledUp) { audio.tone(600 + this.level * 50, 0.14, 'triangle', 0.08); this.flashMsg(`⚡ Lv ${this.level}! Ikan Makin Cepat`, 'text-sky-300'); }
        const visibleDur = Math.max(0.48, 1.85 - (this.level - 1) * 0.25);
        const spawnEvery = Math.max(0.32, 1.05 - (this.level - 1) * 0.14);

        d.spawnIn -= dt;
        const maxFish = this.level >= 4 ? 3 : 2;
        if (d.cast && d.spawnIn <= 0 && d.fish.length < maxFish) {
          d.spawnIn = spawnEvery * rand(0.75, 1.25);
          const gold = Math.random() < 0.22;
          const fx = rand(46, this.cssW - 46);
          const fy = rand(44, this.cssH - 68);
          d.fish.push({
            x: fx, y: fy, r: gold ? 22 : 20,
            age: 0, maxAge: visibleDur,
            pts: gold ? 2 : 1,
            col: gold ? '#facc15' : pick(['#f97316', '#38bdf8', '#fb7185', '#4ade80']),
            dir: Math.random() < 0.5 ? 1 : -1
          });
          d.ripples.push({ x: fx, y: fy, r: 5, life: 0.7 });
        }

        for (let i = d.fish.length - 1; i >= 0; i--) {
          d.fish[i].age += dt;
          if (d.fish[i].age >= d.fish[i].maxAge) d.fish.splice(i, 1);
        }
        for (let i = d.ripples.length - 1; i >= 0; i--) {
          d.ripples[i].r += dt * 42; d.ripples[i].life -= dt;
          if (d.ripples[i].life <= 0) d.ripples.splice(i, 1);
        }
        for (let i = d.popups.length - 1; i >= 0; i--) {
          d.popups[i].y -= dt * 32; d.popups[i].life -= dt;
          if (d.popups[i].life <= 0) d.popups.splice(i, 1);
        }
        this.updateTimerHud(`Cepat Lv ${this.level} • Tampil ${visibleDur.toFixed(1)}d`);
        this.drawFish();
      },

      drawFish() {
        const ctx = this.ctx, W = this.cssW, H = this.cssH, d = this.data;
        ctx.clearRect(0, 0, W, H);
        const water = ctx.createLinearGradient(0, 0, 0, H);
        water.addColorStop(0, '#075985'); water.addColorStop(0.55, '#0c4a6e'); water.addColorStop(1, '#082f49');
        ctx.fillStyle = water; ctx.fillRect(0, 0, W, H);

        // Kilau ombak ringan
        ctx.strokeStyle = 'rgba(186,230,253,0.12)'; ctx.lineWidth = 2;
        for (let y = 26; y < H - 40; y += 36) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 28) {
            const wy = y + Math.sin(x * 0.04 + this.elapsed * 2.4 + y) * 4;
            if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }
        // Daun teratai dekoratif
        [[40, 38], [W - 44, 52]].forEach(([lx, ly]) => {
          ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(lx, ly, 16, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(lx, ly); ctx.fill();
        });

        // Riak air
        d.ripples.forEach((rp) => {
          ctx.strokeStyle = `rgba(224,242,254,${Math.max(0, rp.life * 0.8)})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
        });

        // Ikan muncul di permukaan + ring hitung mundur hilangnya
        d.fish.forEach((f) => {
          const leftRatio = Math.max(0, 1 - f.age / f.maxAge);
          const scale = Math.min(1, f.age * 7) * Math.min(1, leftRatio * 5 + 0.2);
          ctx.save();
          ctx.translate(f.x, f.y);
          // Cincin sisa waktu ikan
          ctx.strokeStyle = f.pts > 1 ? '#fde047' : '#bae6fd'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, f.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * leftRatio); ctx.stroke();

          ctx.scale(f.dir * scale, scale);
          ctx.fillStyle = f.col;
          ctx.beginPath(); ctx.ellipse(0, 0, 19, 10, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-27, -9); ctx.lineTo(-27, 9); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(10, -2.5, 2.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });

        // Dermaga kayu & joran pancing di bawah tengah
        ctx.fillStyle = '#78350f'; ctx.fillRect(W * 0.36, H - 22, W * 0.28, 22);
        const rodTipX = W * 0.5 + 16, rodTipY = H - 52;
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(W * 0.5, H - 8); ctx.lineTo(rodTipX, rodTipY); ctx.stroke();

        if (d.cast) {
          ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(rodTipX, rodTipY); ctx.quadraticCurveTo((rodTipX + d.bobX) / 2, Math.min(rodTipY, d.bobY) - 24, d.bobX, d.bobY); ctx.stroke();
          ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(d.bobX, d.bobY, 7, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(d.bobX, d.bobY, 7, 0, Math.PI); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(15,23,42,0.72)';
          ctx.beginPath(); ctx.roundRect(W * 0.5 - 92, H * 0.44 - 18, 184, 34, 17); ctx.fill();
          ctx.fillStyle = '#fde047'; ctx.font = '800 12px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Tap Kolam: Lempar Kail!', W * 0.5, H * 0.44 + 3);
        }

        d.popups.forEach((p) => {
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.col; ctx.font = '900 13px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(p.text, p.x, p.y);
        });
        ctx.globalAlpha = 1;
      },

      /* ---------- MINI-GAME 3: TRADING CANDLE (CHALLENGING + FAKEOUT) ---------- */
      setupTrade() {
        document.getElementById('work-modal-title').textContent = '📈 Trading — Tebak Candle Naik / Turun';
        document.getElementById('work-modal-sub').textContent = '★1 Rp 500rb • ★2 Rp 750rb • ★3 Rp 1jt (Syarat: 1 Win • 4 Win 55% • 6 Win 65%)';
        const body = document.getElementById('work-modal-body');
        body.innerHTML = `
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span id="wk-level" class="font-extrabold text-amber-300">RSI: 50 • Sideways</span>
              <span class="font-bold text-slate-200">✅ <b id="wk-wins" class="text-emerald-300">0</b> | ❌ <b id="wk-loss" class="text-rose-400">0</b> | <b id="wk-acc" class="text-sky-300">0%</b></span>
              <span id="wk-timer" class="text-sm font-black tabular-nums text-white">30.0d</span>
            </div>
            <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden"><div id="wk-timebar" class="h-full bg-emerald-400 rounded-full" style="width:100%"></div></div>
            <div id="wk-canvas-wrap" class="relative"><span id="wk-flash" class="hidden"></span></div>
            <div class="grid grid-cols-2 gap-2">
              <button id="wk-buy-btn" class="game-btn py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg">▲ NAIK (BUY)</button>
              <button id="wk-sell-btn" class="game-btn py-3 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-black text-sm shadow-lg">▼ TURUN (SELL)</button>
            </div>
          </div>`;
        const wrap = document.getElementById('wk-canvas-wrap');
        this.mountCanvas(225);
        const fl = document.createElement('span'); fl.id = 'wk-flash'; fl.className = 'hidden'; wrap.appendChild(fl);

        // Seed 14 candle awal agar chart langsung hidup & realistis
        const hist = [];
        let p = 1000;
        for (let i = 0; i < 14; i++) {
          const o = p;
          const delta = rand(-14, 14);
          const c = o + delta;
          const h = Math.max(o, c) + rand(2, 9);
          const l = Math.min(o, c) - rand(2, 9);
          hist.push({ o, h, l, c });
          p = c;
        }
        this.data = {
          hist, open: p, cur: p, high: p, low: p,
          lockedSide: null, resolveT: 0, resolveDur: 1.65,
          outcomeUp: true, fakeout: false, targetMag: 10,
          wins: 0, losses: 0, lastSide: null, sameSideStreak: 0,
          regime: 'Sideways'
        };
        document.getElementById('wk-buy-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); this.pickTrade('up'); });
        document.getElementById('wk-sell-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); this.pickTrade('down'); });
      },

      computeRsiAndMa() {
        const h = this.data.hist;
        const maSlice = h.slice(-5);
        const ma5 = maSlice.reduce((s, x) => s + x.c, 0) / Math.max(1, maSlice.length);
        let gain = 0, loss = 0;
        const n = Math.min(6, h.length);
        for (let i = h.length - n; i < h.length; i++) {
          const ch = h[i].c - h[i].o;
          if (ch >= 0) gain += ch; else loss -= ch;
        }
        const rs = loss === 0 ? 10 : gain / loss;
        const rsi = Math.round(100 - 100 / (1 + rs));
        return { ma5, rsi };
      },

      pickTrade(side) {
        if (!this.running || this.activeType !== 'trade') return;
        const d = this.data;
        if (d.lockedSide) return;
        d.lockedSide = side;
        d.resolveT = 0;
        d.resolveDur = rand(1.35, 1.85);
        d.high = d.open; d.low = d.open;

        if (d.lastSide === side) d.sameSideStreak += 1;
        else { d.lastSide = side; d.sameSideStreak = 1; }

        const { ma5, rsi } = this.computeRsiAndMa();
        // Mekanik tidak mudah: kombinasi trend MA5, mean reversion RSI, anti-spam streak & shock acak
        let bias = (d.open > ma5 ? 0.10 : -0.10);
        if (rsi >= 68) bias -= 0.24;
        else if (rsi <= 32) bias += 0.24;
        if (d.sameSideStreak >= 3) bias += (side === 'up' ? -0.20 : 0.20);
        bias += rand(-0.46, 0.46);

        d.outcomeUp = bias >= 0;
        d.fakeout = Math.random() < 0.44;
        d.targetMag = rand(7.5, 19.0);
        audio.tone(side === 'up' ? 560 : 380, 0.08, 'sine', 0.05);

        document.getElementById('wk-buy-btn').disabled = true;
        document.getElementById('wk-sell-btn').disabled = true;
      },

      settleTrade(instant = false) {
        const d = this.data;
        if (!d.lockedSide) return;
        const finalClose = d.open + (d.outcomeUp ? d.targetMag : -d.targetMag);
        d.cur = finalClose;
        d.high = Math.max(d.high, finalClose + rand(2, 6));
        d.low = Math.min(d.low, finalClose - rand(2, 6));
        d.hist.push({ o: d.open, h: d.high, l: d.low, c: finalClose });
        if (d.hist.length > 16) d.hist.shift();

        const correct = (d.lockedSide === 'up' && d.outcomeUp) || (d.lockedSide === 'down' && !d.outcomeUp);
        if (correct) {
          d.wins += 1;
          if (!instant) { audio.cash(); this.flashMsg(d.fakeout ? '✅ BENAR! Lolos Fakeout!' : '✅ BENAR! +1 Win', 'text-emerald-300'); }
        } else {
          d.losses += 1;
          if (!instant) { audio.warn(); this.flashMsg(d.fakeout ? '❌ SALAH! Kena Fakeout!' : '❌ SALAH!', 'text-rose-400'); }
        }
        d.open = finalClose; d.cur = finalClose; d.high = finalClose; d.low = finalClose;
        d.lockedSide = null;
        const total = d.wins + d.losses;
        const acc = total > 0 ? Math.round((d.wins / total) * 100) : 0;
        const wEl = document.getElementById('wk-wins'); if (wEl) wEl.textContent = d.wins;
        const lEl = document.getElementById('wk-loss'); if (lEl) lEl.textContent = d.losses;
        const aEl = document.getElementById('wk-acc'); if (aEl) aEl.textContent = `${acc}%`;
        const b1 = document.getElementById('wk-buy-btn'), b2 = document.getElementById('wk-sell-btn');
        if (b1) b1.disabled = false;
        if (b2) b2.disabled = false;
      },

      tickTrade(dt) {
        const d = this.data;
        const { ma5, rsi } = this.computeRsiAndMa();
        d.regime = rsi >= 68 ? 'Overbought' : rsi <= 32 ? 'Oversold' : Math.abs(d.open - ma5) > 8 ? 'Trending' : 'Sideways';
        this.updateTimerHud(`RSI: ${rsi} • ${d.regime}`);

        if (d.lockedSide) {
          d.resolveT += dt;
          const p = Math.min(1, d.resolveT / d.resolveDur);
          const endDir = d.outcomeUp ? 1 : -1;
          let target;
          if (d.fakeout && p < 0.62) {
            // Gerakan jebakan dulu berlawanan arah sebelum whipsaw di detik akhir!
            target = d.open - endDir * d.targetMag * 0.72 * Math.sin((p / 0.62) * Math.PI);
          } else {
            const sub = d.fakeout ? (p - 0.62) / 0.38 : p;
            target = d.open + endDir * d.targetMag * sub;
          }
          d.cur = target + rand(-1.8, 1.8);
          d.high = Math.max(d.high, d.cur);
          d.low = Math.min(d.low, d.cur);
          if (p >= 1) this.settleTrade(false);
        } else {
          d.cur = d.open + Math.sin(this.elapsed * 7.5) * 3.2 + rand(-1.4, 1.4);
          d.high = Math.max(d.open + 3.5, d.cur);
          d.low = Math.min(d.open - 3.5, d.cur);
        }
        this.drawTrade();
      },

      drawTrade() {
        const ctx = this.ctx, W = this.cssW, H = this.cssH, d = this.data;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);

        const all = [...d.hist, { o: d.open, h: d.high, l: d.low, c: d.cur }];
        let minP = Infinity, maxP = -Infinity;
        all.forEach((c) => { minP = Math.min(minP, c.l); maxP = Math.max(maxP, c.h); });
        const pad = Math.max(8, (maxP - minP) * 0.14);
        minP -= pad; maxP += pad;
        const mapY = (val) => H - 18 - ((val - minP) / Math.max(1, maxP - minP)) * (H - 36);

        // Grid tipis harga
        ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 1;
        for (let g = 1; g <= 4; g++) {
          const gy = (H / 5) * g;
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }

        // Garis MA5 halus
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let i = 0; i < all.length; i++) {
          const slice = all.slice(Math.max(0, i - 4), i + 1);
          const ma = slice.reduce((s, x) => s + x.c, 0) / slice.length;
          const x = (i + 0.5) * (W / all.length);
          const y = mapY(ma);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Gambar setiap candlestick + wick
        const stepX = W / all.length;
        const bodyW = Math.max(6, stepX * 0.58);
        all.forEach((c, i) => {
          const cx = (i + 0.5) * stepX;
          const isUp = c.c >= c.o;
          const col = isUp ? '#22c55e' : '#ef4444';
          ctx.strokeStyle = col; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(cx, mapY(c.h)); ctx.lineTo(cx, mapY(c.l)); ctx.stroke();
          const yO = mapY(c.o), yC = mapY(c.c);
          ctx.fillStyle = col;
          ctx.fillRect(cx - bodyW / 2, Math.min(yO, yC), bodyW, Math.max(2.5, Math.abs(yC - yO)));
          if (i === all.length - 1 && d.lockedSide) {
            ctx.strokeStyle = d.lockedSide === 'up' ? '#fde047' : '#f472b6'; ctx.lineWidth = 1.5;
            ctx.strokeRect(cx - bodyW / 2 - 2, Math.min(yO, yC) - 2, bodyW + 4, Math.max(6, Math.abs(yC - yO) + 4));
          }
        });

        // Garis harga aktif
        const curY = mapY(d.cur);
        ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(250,204,21,0.75)';
        ctx.beginPath(); ctx.moveTo(0, curY); ctx.lineTo(W, curY); ctx.stroke();
        ctx.setLineDash([]);
      }
    };
