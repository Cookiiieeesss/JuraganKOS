    /* =====================================================================
     * 3. STATE UTAMA GAME
     * ===================================================================== */
    let movementTokenClockSec = 0;
    const state = {
      kosName: getPendingKosName() || 'KOS SEJAHTERA',
      money: 25_000_000,
      reputation: 4.6,
      liabilityAssetRating: 100,
      loans: { contracts: [], lastProcessedDay: 1 },
      gold: 0,
      goldMarket: {
        price: GOLD_MARKET_BASE_PRICE,
        previousPrice: GOLD_MARKET_BASE_PRICE,
        lastUpdatedDay: 1,
        history: [{ day: 1, price: GOLD_MARKET_BASE_PRICE }]
      },
      welcomeGoldGranted: false,
      paymentMethods: { block: 'cash', plot: 'cash', facility: 'cash' },
      speedBoosts: [],
      dailyCheckIn: { lastDate: '', day: 0 },
      dailyCheckInDismissed: false,
      dailyCheckInResult: null,
      progression: { xp: 0, missionDay: 0, boardVersion: 0, missions: [] },
      randomEvents: {
        wedding: { status: 'idle', nextCheckDay: getNextLandRentalOfferDay(1), scheduleVersion: 2, id: '', renterName: '', offerDay: 0, expiresDay: 0, startDay: 0, endDay: 0, startGameMinutes: 0, endGameMinutes: 0 },
        romance: { status: 'idle', nextCheckDay: 6, id: '', tenantAId: '', tenantBId: '', stage: 0, supportCount: 0, nextMessageDay: 0, chatId: '' },
        preman: { status: 'idle', nextCheckDay: 9, id: '', name: 'Preman Kampung', demandDay: 0, punishDay: 0, resumeSpeed: 10, lastOutcome: 'none' },
        trashPickup: { status: 'idle', targetBlockIds: [], scheduledGameMinutes: 0, requestedDay: 0, emptiedBlockIds: [], crewPhase: 'to-bin', crewTimer: 0 },
        usedRomanceTenantIds: []
      },
      weddingTentMesh: null,
      trashTruckMesh: null,
      day: 1,
      month: 1,
      gameRunId: createGameRunId(),
      dayOfMonth: 1,
      gameMinutes: START_MINUTES, // Mulai pukul 07:00
      weather: createWeatherState(START_MINUTES),
      simSeconds: 0,
      timeSpeed: 10,              // Kecepatan permainan tetap 10×
      savedSpeedBeforePnl: 10,
      menuOpen: true,
      hasSessionStarted: false,
      clientIp: '127.0.0.1',
      account: null,
      saveSource: 'server',
      lastSavedAt: null,
      cachedSaveData: null,
      cachedSaveNeedsSync: false,
      saveFailureNotified: false,
      settings: {
        audioOn: false,
        ambienceOn: true,
        defaultSpeed: 10,
        speedPresetVersion: 3,
        lightingMode: 'auto',
        roofMode: 'auto',
        showAllRoomHud: false,
        hideHudMetrics: false,
        graphicsQuality: 'ultra',
        autoSave: true
      },
      autoSaveTimer: 0,
      saveDebounceId: null,
      lightingMode: 'auto',
      lightingTime: 7.0,
      lightingTransition: null,
      securityLevel: 0,
      securityHired: false,
      securityNpc: null,
      portalLevel: 0,
      portalOpenTarget: 0,
      portalCurrentAngle: 0,
      portalManualTimer: 0,
      portalManualForceOpen: false,
      portalWaitToastAt: 0,
      securityLeverPull: 0,
      theftCount: 0,
      theftPreventedCount: 0,
      activeThief: null,
      mode: 'orbit',
      camLocked: true,            // Sudut isometrik paten seperti referensi, tetap bisa digeser
      roofMode: 'auto',           // 'auto' | 'hide' | 'solid'
      selectedBlockId: 'A',
      showAllRoomHud: false,
      hideHudMetrics: false,
      blockCardOpen: false,
      currentMap: 'tangerang',
      kavlingPlots: [],
      selectedPlotId: null,
      camGoalPos: null,
      camGoalTarget: null,
      pendingInitialGameView: false,
      roofModeBeforeEye: 'auto',
      interiorViewCamera: null,
      audioOn: false,
      phoneOpen: false,
      phoneBaseViewportHeight: 0,
      phoneApp: 'home',
      rankingPlayers: [],
      rankingLoading: false,
      rankingError: '',
      activeChatId: 'group',
      bankTab: 'overview',
      roomBlockFilter: 'all',
      loanTab: 'bank',
      loanDraft: { principal: 10_000_000, months: 12, tenorDays: 14, secured: true },
      promoTab: 'digital',
      selectedNpc: null,
      followNpc: null,
      totalIncome: 0,
      totalExpense: 0,
      monthlyRev: 0,
      monthlyTaxableRevenue: 0,
      taxDue: 0,
      monthlyWorkRev: 0,
      monthlyOpex: 0,
      monthlyCapex: 0,
      monthlyDetails: { rev: {}, opex: {}, capex: {}, cashflow: { loanProceeds: 0, loanPrincipalPaid: 0, goldBuy: 0, goldSell: 0 } },
      lastRentBillDay: 1,
      pendingRentBills: [],
      rentModalOpen: false,
      savedSpeedBeforeRent: 10,
      lateRentDecisionModalOpen: false,
      savedSpeedBeforeLateRent: 10,
      savedSpeedBeforePreman: 10,
      workModalOpen: false,
      savedSpeedBeforeWork: 10,
      pnlHistory: [],
      pnlModalOpen: false,
      pendingMonthlyAdKey: null,
      blocks: [],
      rooms: [],
      applicants: [],
      applicantsUnread: 0,
      chats: [
        {
          id: 'group', contactId: 'group', category: 'operations', name: 'Kos Sejahtera 🏠', isGroup: true, unread: 0, avatar: '',
          messages: []
        },
        {
          id: 'trash-collector', contactId: 'trash-collector', category: 'operations',
          name: 'Pak Darto · Tukang Sampah', isGroup: false, unread: 0, avatar: '',
          messages: [{ from: 'them', sender: 'Pak Darto · Tukang Sampah', text: 'Halo Pak Juragan! Kalau Trash Center di blok kos sudah penuh, klik tombol Ambil Sampah di chat ini ya (biaya Rp 500.000,- per TC, diakumulasi sesuai jumlah TC penuh). Nanti tim saya jadwalkan dan angkut sesuai blok yang penuh.', time: 'H1 07:00' }]
        },
        {
          id: 'developer-support', name: 'Developer Juragan Kos', isGroup: false, unread: 1, avatar: '', priority: true,
          developerMessageRead: false,
          supportLaterSent: false,
          messages: [{
            from: 'them', sender: 'Developer', kind: 'developerSupport', priority: true, time: 'H1 07:00',
            text: 'Halo kak 👋!\n\nMakasih ya sudah bermain Juragan Kos. Semoga game ini bisa menemani kakak saat sedang bosan dan membuat waktu luang kakak terasa lebih seru.\n\nKalau kakak berkenan, bantu support aku lewat Saweria ya. Dukungan kakak bikin aku makin semangat mengembangkan game ini supaya makin seru dan lebih bagus lagi. Makasih banyak! 💛'
          }]
        },
        {
          id: 'system-notifications', contactId: 'system-notifications', category: 'system',
          name: 'Notifikasi Game', isGroup: false, unread: 0, avatar: '',
          messages: [{ from: 'system', sender: 'Sistem', text: 'Selamat datang di Juragan Kos. Notifikasi gameplay akan muncul di percakapan ini.', time: 'H1 07:00' }]
        }
      ],
      lastGroupMessageDay: 0,
      transactions: [],
      cashHistory: [25_000_000],
      activePromos: [],
      npcs: [],
      villagers: [],
      evictingNPCs: [],
      usedMotoSlots: {},
      vehicles: [],
      kampungRiders: [],
      acFans: [],
      wifiLeds: [],
      birds: [],
      constructionDust: [],
      nextApplicantSec: 4,
      nextGuestSec: 360 + Math.random() * 360,
      nextTrashSec: 300 + Math.random() * 320,
      nextFoodDeliverySec: 600 + Math.random() * 600,
      activeFoodDelivery: null,
      nextTheftSec: 1440 * (5 + Math.random() * 5),
      clockPulseDay: 1
    };
    state.chats = normalizeConversationHistory(state.chats);
    state.chatMessageSequence = state.chats.reduce((max, chat) => chat.messages.reduce(
      (messageMax, message) => Math.max(messageMax, Number(message.sequence) || 0), max
    ), 0);

    /* =====================================================================
     * 4. SINTESIS AUDIO WEB API (TANPA URL EKSTERNAL)
     * ===================================================================== */
    const audio = {
      ctx: null,
      musicTimer: null,
      musicStep: 0,
      musicMaster: null,
      musicPlaying: false,
      getContext() {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return this.ctx;
      },
      ensure() {
        return state.audioOn ? this.getContext() : null;
      },
      startMusic() {
        if (this.musicPlaying || !state.audioOn) return;
        const ctx = this.getContext();
        if (!ctx) return;
        this.musicPlaying = true;
        this.musicStep = 0;
        this.musicMaster = ctx.createGain();
        this.musicMaster.gain.setValueAtTime(0.0001, ctx.currentTime);
        this.musicMaster.gain.setTargetAtTime(0.13, ctx.currentTime, 0.8);
        this.musicMaster.connect(ctx.destination);
        this.scheduleMusic();
      },
      stopMusic() {
        this.musicPlaying = false;
        if (this.musicTimer !== null) clearTimeout(this.musicTimer);
        this.musicTimer = null;
        if (this.musicMaster && this.ctx) {
          const previous = this.musicMaster;
          previous.gain.cancelScheduledValues(this.ctx.currentTime);
          previous.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
          setTimeout(() => {
            if (!this.musicPlaying && this.musicMaster === previous) {
              previous.disconnect();
              this.musicMaster = null;
            }
          }, 750);
        }
      },
      pluck(ctx, frequency, volume = 0.12, duration = 0.34) {
        if (!this.musicPlaying || !this.musicMaster) return;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const envelope = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(frequency * 1.45, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(frequency, ctx.currentTime + 0.11);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1500, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(540, ctx.currentTime + duration);
        envelope.gain.setValueAtTime(0.0001, ctx.currentTime);
        envelope.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.012);
        envelope.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
        osc.connect(filter);
        filter.connect(envelope);
        envelope.connect(this.musicMaster);
        osc.start();
        osc.stop(ctx.currentTime + duration + 0.02);
      },
      scheduleMusic() {
        if (!this.musicPlaying || !this.musicMaster) return;
        const ctx = this.ctx;
        const beat = this.musicStep % 16;
        const roots = [146.83, 110.00, 130.81, 110.00];
        const scale = [0, 2, 4, 7, 9, 12, 14];
        const melody = [0, 2, 4, 2, 5, 4, 2, 0, 4, 5, 6, 5, 4, 2, 1, 0];
        const bar = Math.floor(beat / 4);
        if (beat % 4 === 0) this.pluck(ctx, roots[bar], 0.20, 0.82);
        if (beat % 2 === 0 || beat === 11 || beat === 15) {
          this.pluck(ctx, roots[bar] * 2 * Math.pow(2, scale[melody[beat]] / 12), beat % 4 === 0 ? 0.115 : 0.09, 0.30);
        }
        this.musicStep = (this.musicStep + 1) % 16;
        this.musicTimer = setTimeout(() => this.scheduleMusic(), 420);
      },
      tone(freq, dur = 0.14, type = 'sine', vol = 0.08, endFreq = null) {
        try {
          const ctx = this.ensure();
          if (!ctx) return;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + dur);
          gain.gain.setValueAtTime(vol, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + dur);
        } catch (_) {}
      },
      cash()  { this.tone(880, 0.12, 'triangle', 0.09); setTimeout(() => this.tone(1320, 0.22, 'triangle', 0.08), 80); },
      wa()    { this.tone(660, 0.08, 'sine', 0.06, 920); },
      warn()  { this.tone(360, 0.16, 'sawtooth', 0.05, 280); },
      build() { this.tone(240, 0.14, 'square', 0.04, 180); setTimeout(() => this.tone(420, 0.18, 'triangle', 0.06), 110); }
    };

    const ambience = {
      enabled: false,
      natureTrack: null,
      nightTrack: null,
      mixMode: null,
      ensureTracks() {
        if (!this.natureTrack) {
          this.natureTrack = new Audio('sfx/kampung-birds-water.mp3');
          this.natureTrack.loop = true;
          this.natureTrack.preload = 'auto';
          this.natureTrack.volume = 0;
          this.natureTrack.setAttribute('playsinline', '');
        }
        if (!this.nightTrack) {
          this.nightTrack = new Audio('sfx/kampung-night-crickets.mp3');
          this.nightTrack.loop = true;
          this.nightTrack.preload = 'auto';
          this.nightTrack.volume = 0;
          this.nightTrack.setAttribute('playsinline', '');
        }
      },
      fadeTo(track, target, duration = 1300) {
        if (!track) return;
        if (track._fadeFrame) cancelAnimationFrame(track._fadeFrame);
        const from = track.volume;
        const started = performance.now();
        const step = (now) => {
          if (!this.enabled) { track.volume = 0; track._fadeFrame = 0; return; }
          const t = Math.min(1, (now - started) / duration);
          const eased = t * t * (3 - 2 * t);
          track.volume = from + (target - from) * eased;
          if (t < 1) track._fadeFrame = requestAnimationFrame(step);
          else track._fadeFrame = 0;
        };
        track._fadeFrame = requestAnimationFrame(step);
      },
      updateMix(force = false) {
        const hour = state.lightingTime;
        const night = hour >= 19.0 || hour < 5.6;
        if (!force && this.mixMode === night) return;
        this.mixMode = night;
        this.fadeTo(this.natureTrack, night ? 0.035 : 0.15);
        this.fadeTo(this.nightTrack, night ? 0.13 : 0);
      },
      playTracks() {
        if (!this.enabled || document.hidden) return;
        [this.natureTrack, this.nightTrack].forEach((track) => {
          if (track && track.paused) track.play().catch(() => {});
        });
      },
      start() {
        if (!state.hasSessionStarted || !state.settings.ambienceOn) return;
        this.ensureTracks();
        this.enabled = true;
        this.updateMix(true);
        this.playTracks();
      },
      stop() {
        this.enabled = false;
        [this.natureTrack, this.nightTrack].forEach((track) => {
          if (!track) return;
          if (track._fadeFrame) cancelAnimationFrame(track._fadeFrame);
          track._fadeFrame = 0;
          track.volume = 0;
          track.pause();
          track.currentTime = 0;
        });
      },
      door() {},
      shower() {},
      vehiclePass() {}
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        [ambience.natureTrack, ambience.nightTrack].forEach((track) => track?.pause());
      } else {
        ambience.playTracks();
      }
    });
