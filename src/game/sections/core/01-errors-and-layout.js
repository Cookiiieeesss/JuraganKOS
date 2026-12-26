    /* =====================================================================
     * 1. PENANGKAP ERROR GLOBAL AGAR TIDAK STUCK DI LOADING
     * ===================================================================== */
    let _fatalShown = false;
    function showFatalError(msg) {
      const box = document.getElementById('webgl-error');
      const txt = document.getElementById('webgl-error-msg');
      if (box && txt && !_fatalShown) {
        _fatalShown = true;
        txt.textContent = String(msg);
        box.classList.remove('hidden');
      }
      const ls = document.getElementById('loading-screen');
      if (ls) ls.classList.add('hidden-fade');
    }
    window.addEventListener('error', (e) => showFatalError(e.message || 'Unknown script error'));
    window.addEventListener('unhandledrejection', (e) => showFatalError(e.reason?.message || e.reason || 'Promise error'));

    const setStatus = (msg, pct = null) => {
      const el = document.getElementById('loading-status');
      const bar = document.getElementById('loading-bar');
      if (el) el.textContent = msg;
      if (bar && pct !== null) bar.style.width = `${pct}%`;
    };

    /* =====================================================================
     * 2. KONSTANTA GAME, KOORDINAT TATA LETAK (SESUAI REFERENSI), & HELPERS
     * ===================================================================== */
    const RAB_PER_ROOM = 42_000_000;
    const MOTOR_THEFT_COMPENSATION = 14_000_000;
    const PREMAN_DEMAND_AMOUNT = 5_000_000;
    const MAX_ROOMS_PER_BLOCK = 4;
    const MAX_KAVLING_PURCHASE_PRICE = 200_000_000;
    const BUILD_SECONDS = 60;
    const DAILY_CHECKIN_REWARDS = [
      { type: 'cash', amount: 500_000, preview: 'Rp 500k' },
      { type: 'gold', preview: '1–5' },
      { type: 'cash', amount: 750_000, preview: 'Rp 750k' },
      { type: 'speed', preview: '+1–5×' },
      { type: 'cash', amount: 1_000_000, preview: 'Rp 1jt' },
      { type: 'gold', preview: '1–5' },
      { type: 'cash', amount: 1_500_000, preview: 'Rp 1,5jt' },
      { type: 'speed', preview: '+1–5×' },
      { type: 'cash', amount: 2_000_000, preview: 'Rp 2jt' },
      { type: 'gold', preview: '1–5' },
      { type: 'cash', amount: 3_000_000, preview: 'Rp 3jt' },
      { type: 'speed', preview: '+1–5×' },
      { type: 'cash', amount: 5_000_000, preview: 'Rp 5jt' },
      { type: 'cash', amount: 10_000_000, preview: 'Rp 10jt' },
    ];
    const DAILY_CHECKIN_DAYS = DAILY_CHECKIN_REWARDS.length;
    const formatConstructionTime = (seconds) => {
      const remaining = Math.max(0, Math.ceil(Number(seconds) || 0));
      const minutes = Math.floor(remaining / 60);
      const secondsPart = remaining % 60;
      return `${String(minutes).padStart(2, '0')}:${String(secondsPart).padStart(2, '0')}`;
    };
    const START_MINUTES = 7 * 60;         // Game mulai pukul 07:00
    const MINUTES_PER_DAY = 24 * 60;      // 1 hari = 1440 menit game (1 menit = 1 detik pada 1×)
    const DAYS_PER_MONTH = 30;            // 1 bulan = 30 hari (PnL otomatis tiap Hari ke-1)
    const RENT_BILL_INTERVAL_DAYS = 1;    // Tagihan sewa kos dihitung setiap hari
    const getDailyRentAmount = (monthlyRent) => Math.round(Math.max(0, Number(monthlyRent) || 0) / DAYS_PER_MONTH);
    const getRentInstallmentAmount = (monthlyRent, rentDayIndex = 0) => {
      const rent = Math.max(0, Number(monthlyRent) || 0);
      const index = Math.max(0, Math.min(DAYS_PER_MONTH - 1, Math.floor(Number(rentDayIndex) || 0)));
      return Math.round(rent * (index + 1) / DAYS_PER_MONTH) - Math.round(rent * index / DAYS_PER_MONTH);
    };
    const GOLD_MARKET_BASE_PRICE = 1_500_000;
    const GOLD_MARKET_MIN_PRICE = 900_000;
    const GOLD_MARKET_MAX_PRICE = 3_000_000;
    const GOLD_MARKET_UPDATE_INTERVAL_DAYS = 7;
    const GOLD_MARKET_HISTORY_DAYS = 14;
    const getBlockRoomCount = (block) => Math.max(0, Math.min(MAX_ROOMS_PER_BLOCK, Number(block.roomCount ?? (block.built ? MAX_ROOMS_PER_BLOCK : 0))));
    const WORK_REWARDS = { 0: 0, 1: 150_000, 2: 250_000, 3: 500_000 };
    const TRADE_REWARDS = { 0: 0, 1: 500_000, 2: 750_000, 3: 1_000_000 };
    const WEEKDAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    const SECURITY_HIRE_COST = 3_000_000;
    const SECURITY_MONTHLY_SALARY = 4_000_000;
    const PORTAL_UPGRADES = [
      { level: 1, name: 'Portal 1 (Manual)', cost: 8_500_000, desc: 'Palang pintu manual di gerbang. Dibuka & ditutup oleh Security yang bertugas.' },
      { level: 2, name: 'Portal 2 (Otomatis)', cost: 28_000_000, desc: 'Barrier gate otomatis dengan sensor RFID & lampu LED merah/hijau. Sangat aman dari maling.' }
    ];

    // Daftar 64 nama kampung unik untuk Gapura di setiap mulut gang / sambungan jalan kampung
    const GAPURA_NAMES = [
      'KP. MELATI', 'KP. MAWAR', 'KP. CENDANA', 'KP. SUKAMAJU', 'KP. BABAKAN', 'KP. KEMUNING',
      'KP. SAWAH BARU', 'KP. CIBODAS', 'KP. SUKARAME', 'KP. PANGGUNG', 'KP. DUREN', 'KP. KELAPA DUA',
      'KP. AREN JAYA', 'KP. MANGGA', 'KP. RAMBUTAN', 'KP. BOJONG', 'KP. RANCA', 'KP. CIKOKOL',
      'KP. CIBUBUR', 'KP. SUKAJADI', 'KP. PASIR PUTIH', 'KP. MEKAR SARI', 'KP. HARAPAN', 'KP. BINTARO',
      'KP. JATI BARU', 'KP. DUKUH', 'KP. KEBON JERUK', 'KP. PADURENAN', 'KP. KARAWACI', 'KP. CIPONDOH',
      'KP. PINANG', 'KP. LARANGAN', 'KP. SERPONG', 'KP. PAMULANG', 'KP. PONDOK AREN', 'KP. LEGOK',
      'KP. CURUG', 'KP. BALARAJA', 'KP. TIGARAKSA', 'KP. MAUK', 'KP. RAJEG', 'KP. SEPATAN',
      'KP. PAKUHAJI', 'KP. KOSAMBI', 'KP. BENDA', 'KP. NEGLASARI', 'KP. SUKAASIH', 'KP. SUKARASA',
      'KP. TANJUNG', 'KP. KENCANA', 'KP. PERMATA', 'KP. ANGGREK', 'KP. FLAMBOYAN', 'KP. KENANGA',
      'KP. DAHLIA', 'KP. TULIP', 'KP. TERATAI', 'KP. SAKURA', 'KP. CEMPAKA', 'KP. ASOKA',
      'KP. SEROJA', 'KP. KAMBOJA', 'KP. KARTINI', 'KP. MERDEKA'
    ];
    const GAPURA_ACCENTS = [0xb91c1c, 0x047857, 0x1d4ed8, 0xb45309, 0x6d28d9, 0x0f766e, 0xbe123c, 0x0369a1];

    // Harga bangun asli Indonesia & syarat jumlah rumah kampung yang dibeli
    const KAVLING_UPGRADES = {
      warung: {
        name: 'Warung Sembako', icon: '🏪', reqBought: 1,
        cost: 65_000_000, monthlyRev: 4_500_000, buildSec: 6, repAdd: 0.05,
        workerHireCost: 1_000_000, workerMonthlySalary: 2_000_000,
        desc: 'Renovasi permanen + rolling door, etalase & chiller (±30 m²).'
      },
      indomart: {
        name: 'Minimarket Indomart', icon: '🏪', reqBought: 2, reqPair: true,
        cost: 420_000_000, monthlyRev: 26_000_000, buildSec: 10, repAdd: 0.22,
        workerHireCost: 2_000_000, workerMonthlySalary: 3_500_000,
        desc: 'Butuh 2 rumah sejajar kanan-kiri. Toko modern biru-kuning-merah, parkir, ATM & chiller.'
      },
      alfa: {
        name: 'Minimarket Alfa', icon: '🛒', reqBought: 2, reqPair: true,
        cost: 440_000_000, monthlyRev: 28_000_000, buildSec: 10, repAdd: 0.24,
        workerHireCost: 2_000_000, workerMonthlySalary: 3_500_000,
        desc: 'Butuh 2 rumah sejajar kanan-kiri. Gerai merah-kuning-biru, pintu kaca geser & parkir.'
      },
      mushola: {
        name: 'Mushola Lingkungan', icon: '🕌', reqBought: 4,
        cost: 350_000_000, monthlyRev: 500_000, buildSec: 10, repAdd: 0.30,
        workerHireCost: 750_000, workerMonthlySalary: 1_500_000,
        desc: 'Bangunan berkubah + tempat wudhu, keramik, karpet & audio.'
      },
      padel: {
        name: 'Lapangan Padel', icon: '🎾', reqBought: 20,
        cost: 650_000_000, monthlyRev: 45_000_000, buildSec: 12, repAdd: 0.25,
        workerHireCost: 2_500_000, workerMonthlySalary: 5_000_000,
        desc: '1 court kaca panoramic, rumput sintetis biru & lampu LED.'
      },
      futsal: {
        name: 'Lapangan Futsal', icon: '⚽', reqBought: 20,
        cost: 850_000_000, monthlyRev: 55_000_000, buildSec: 14, repAdd: 0.28,
        workerHireCost: 2_500_000, workerMonthlySalary: 5_000_000,
        desc: 'Lantai sintetis/interlock, jaring keliling baja, gawang & sorot LED.'
      },
      minisoccer: {
        name: 'Lapangan Mini Soccer', icon: '🏟️', reqBought: 20,
        cost: 1_850_000_000, monthlyRev: 115_000_000, buildSec: 16, repAdd: 0.45,
        workerHireCost: 3_500_000, workerMonthlySalary: 7_000_000,
        desc: 'Rumput sintetis 7v7, drainase gravel, pagar tinggi & menara lampu.'
      }
    };

    const MAPS_DATA = [
      {
        id: 'tangerang', name: 'Tangerang', badge: 'AKTIF', active: true, icon: '🌾',
        gradient: 'from-emerald-900/80 to-slate-900',
        desc: 'Lingkungan pinggiran sawah & kampung padat. Harga tanah kompetitif untuk ekspansi kos dan kavling.'
      },
      {
        id: 'bandung', name: 'Bandung', badge: 'NEXT UPDATE', active: false, icon: '⛰️',
        gradient: 'from-sky-900/60 to-slate-900',
        desc: 'Kawasan sejuk dekat kampus & kafe. Gaya arsitektur villa modern dengan permintaan mahasiswa tinggi.'
      },
      {
        id: 'jogja', name: 'Jogja', badge: 'NEXT UPDATE', active: false, icon: '🏛️',
        gradient: 'from-amber-900/60 to-slate-900',
        desc: 'Nuansa budaya & pelajar. Desain joglo bata ekspos, angkringan malam, dan biaya hidup ramah.'
      },
      {
        id: 'surabaya', name: 'Surabaya', badge: 'NEXT UPDATE', active: false, icon: '🌆',
        gradient: 'from-rose-900/60 to-slate-900',
        desc: 'Metropolitan & kawasan industri. Tarif sewa pekerja tinggi dengan kos bertingkat urban modern.'
      }
    ];

    const OWNER_PERSONALITIES = [
      { id: 'fleksibel',   label: 'Mudah Diajak Nego', minPct: 0.77, maxPct: 0.83, attempts: 4, counterStep: 0.55 },
      { id: 'ramah',       label: 'Ramah & Fleksibel', minPct: 0.84, maxPct: 0.89, attempts: 3, counterStep: 0.42 },
      { id: 'pedagang',    label: 'Jago Menawar',      minPct: 0.87, maxPct: 0.92, attempts: 3, counterStep: 0.30 },
      { id: 'tegas',       label: 'Tegas & Kaku',      minPct: 0.92, maxPct: 0.96, attempts: 2, counterStep: 0.18 },
      { id: 'sentimental', label: 'Sayang Rumah',      minPct: 0.95, maxPct: 0.99, attempts: 2, counterStep: 0.10 }
    ];
    const URGENT_KAVLING_SALE_CHANCE = 0.25;
    const OWNER_PREFIX_M = ['Pak H.', 'Pak', 'Kang', 'Mas', 'Bpk.'];
    const OWNER_PREFIX_F = ['Bu Hj.', 'Bu', 'Mbak', 'Teh', 'Ibu'];

    const ROOM_WIDTH = 3.8;
    const ROOM_DEPTH = 4.6;
    const ROOM_HEIGHT = 2.95;
    const FLOOR_Y = 0.28;
    const GATE_CENTER_X = 15.0;
    const GANG_CENTER_X = 1.0;
    const POS_SECURITY_FRONT_X = 7.6;
    const POS_SECURITY_DELIVERY_X = 10.75;
    const POS_SECURITY_DELIVERY_Z = 8.55;
    const SECURITY_GUARD_HOME = { x: 7.45, z: 8.05 };
    const SECURITY_POST_EXIT_WAYPOINTS = [
      { x: 8.1, z: 8.05 }, { x: 8.35, z: 7.45 },
      { x: 8.35, z: 6.79 }, { x: 9.55, z: 6.79 }
    ];
    const SECURITY_POST_RETURN_WAYPOINTS = [
      { x: 9.55, z: 6.79 }, { x: 8.35, z: 6.79 },
      { x: 8.35, z: 7.45 }, { x: 8.1, z: 8.05 }, SECURITY_GUARD_HOME
    ];
    const PORTAL_Z = 9.70;
    const PORTAL_ENTRY_STOP_Z = 11.40;
    const PORTAL_EXIT_STOP_Z = 8.40;
    const SPAWN_ROAD_WEST_X = -48.0;
    const SPAWN_SIDEWALK_WEST_X = -40.0;
    // Koordinat jalur biru dalam komplek kos (memutari belakang Pos Security -> sisi timur Blok A -> depan teras Blok A)
    const BLUE_PATH_BACK_Z = 3.00;
    const BLUE_PATH_TURN_X = -0.55;
    const BLUE_PATH_PARKING_Z = 4.78;

    // Batas ketat area kos & kotak halangan agar NPC selain penyewa tidak masuk/menembus tembok
    const KOS_COMPLEX_BOUNDS = { minX: -21.6, maxX: 23.6, minZ: -33.8, maxZ: 10.1 };
    const SECURITY_POST_RESTRICTED_ZONE = { minX: 6.1, maxX: 11.4, minZ: 5.5, maxZ: 9.35 };
    const KOS_EXCLUSION_BOXES = [
      KOS_COMPLEX_BOUNDS,
      { minX: 6.1, maxX: 9.1, minZ: 5.4, maxZ: 8.2 },
      { minX: 19.6, maxX: 21.6, minZ: -31.5, maxZ: -29.5 }
    ];
    function isTenantAllowedAtSecurityPost(actor) {
      return Boolean(
        actor?.isTenant
        && ['to_post', 'collecting', 'returning'].includes(actor.foodDeliveryState)
      );
    }

    function isInsideKosExclusion(pos, pad = 0) {
      return KOS_EXCLUSION_BOXES.some((box) =>
        pos.x > box.minX - pad && pos.x < box.maxX + pad &&
        pos.z > box.minZ - pad && pos.z < box.maxZ + pad
      );
    }

    function clampNonTenantOutsideKos(pos, pad = 0.65) {
      if (!pos) return;
      for (let i = 0; i < KOS_EXCLUSION_BOXES.length; i++) {
        const b = KOS_EXCLUSION_BOXES[i];
        const minX = b.minX - pad;
        const maxX = b.maxX + pad;
        const minZ = b.minZ - pad;
        const maxZ = b.maxZ + pad;
        if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
          const dLeft = Math.abs(pos.x - minX);
          const dRight = Math.abs(maxX - pos.x);
          const dBack = Math.abs(pos.z - minZ);
          const dFront = Math.abs(maxZ - pos.z);
          const m = Math.min(dLeft, dRight, dBack, dFront);
          if (m === dLeft) pos.x = minX;
          else if (m === dRight) pos.x = maxX;
          else if (m === dBack) pos.z = minZ;
          else pos.z = maxZ;
        }
      }
    }

    const TRASH_CENTER_FULL_CAPACITY = 6;
    const TRASH_COLLECTOR_CHAT_ID = 'trash-collector';
    const TRASH_PICKUP_COST_PER_BLOCK = 500_000;
    function calculateTrashPickupCost(blockCount = 0) {
      return Math.max(0, Math.floor(Number(blockCount) || 0)) * TRASH_PICKUP_COST_PER_BLOCK;
    }
    const TRASH_CENTER_UPGRADES = [
      { level: 1, capacity: 6, label: '660 L (Standar)', cost: 3_600_000, refillMinDays: 3, refillMaxDays: 6 },
      { level: 2, capacity: 12, label: '1.200 L (Jumbo)', cost: 5_500_000, refillMinDays: 6, refillMaxDays: 10 },
      { level: 3, capacity: 20, label: '2.000 L (Industri)', cost: 9_500_000, refillMinDays: 10, refillMaxDays: 15 }
    ];
    const MAX_TRASH_CENTER_LEVEL = TRASH_CENTER_UPGRADES.length;
    function getTrashCenterLevel(block) {
      const lv = Math.floor(Number(block?.trashCenterLevel) || 1);
      return Math.max(1, Math.min(MAX_TRASH_CENTER_LEVEL, lv));
    }
    function getTrashCenterTier(level = 1) {
      const lv = Math.max(1, Math.min(MAX_TRASH_CENTER_LEVEL, Math.floor(Number(level) || 1)));
      return TRASH_CENTER_UPGRADES[lv - 1];
    }
    function getTrashCenterCapacity(block) {
      return getTrashCenterTier(getTrashCenterLevel(block)).capacity;
    }
    function getNextTrashCenterUpgrade(block) {
      const nextLv = getTrashCenterLevel(block) + 1;
      return nextLv <= MAX_TRASH_CENTER_LEVEL ? getTrashCenterTier(nextLv) : null;
    }
    const COHABIT_RENT_SURCHARGE_RATE = 0.25;
    function calculateCohabitRentUpdate(currentRent = 0) {
      const baseRent = Math.max(0, Math.round(Number(currentRent) || 0));
      const surcharge = Math.round(baseRent * COHABIT_RENT_SURCHARGE_RATE);
      return { baseRent, surcharge, newRent: baseRent + surcharge };
    }
    function isNonTenantNpc(npc) {
      if (!npc) return false;
      if (npc.isTenant || npc.isStaff || npc.isThief) return false;
      if (npc.isPreman) return false;
      if (npc.isTrashCrew) return false;
      if (npc.isConstructionWorker) return false;
      if (npc.isGuest || npc.role === 'Tamu / Pasangan') return false;
      if (npc.isFoodCourier) return false;
      if (npc.role === 'Pengendara Jalan Raya' || npc.role === 'Pengendara Motor Kampung') return false;
      if (npc.role === 'Keluar Kos (Diusir)') return false;
      return true;
    }

    // Rute keliling jalan luar komplek kos (mencegah warga menabrak tembok kos / rumah)
    const PERIM_W = -25.8;
    const PERIM_E = 27.8;
    const PERIM_N = -38.0;
    const KOS_FRONTAGE_WALKWAY_Z = 12.15;
    const PERIM_S = KOS_FRONTAGE_WALKWAY_Z;

    function buildExteriorWaypoints(from, to, actor = null) {
      return getKampungBusinessWalkway(from, to, actor);
    }

    // Rute mengikuti garis biru dalam komplek kos (memutari belakang Pos Security, tidak menabrak pos!)
    function buildPathToRoom(from, rm) {
      const pts = [];
      const doorFront = new THREE.Vector3(rm.cx - 0.55, FLOOR_Y, rm.doorZ + 0.68);
      const doorInside = new THREE.Vector3(rm.cx - 0.55, FLOOR_Y, rm.doorZ - 0.62);
      if (rm.blockId === 'A') {
        if (from.x > BLUE_PATH_TURN_X + 0.5) {
          if (from.z > BLUE_PATH_BACK_Z + 0.4) pts.push(new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z));
          pts.push(new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_BACK_Z));
          pts.push(new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_PARKING_Z));
        } else if (from.z > BLUE_PATH_PARKING_Z + 0.25) {
          pts.push(new THREE.Vector3(from.x, 0.06, BLUE_PATH_PARKING_Z));
        }
        pts.push(new THREE.Vector3(rm.cx - 0.55, 0.06, BLUE_PATH_PARKING_Z));
        pts.push(doorFront);
        pts.push(doorInside);
        pts.push(rm.insidePos.clone());
      } else {
        const approachZ = rm.blockZ + ROOM_DEPTH / 2 + 1.85;
        if (from.x < BLUE_PATH_TURN_X - 0.3 && from.z > BLUE_PATH_BACK_Z + 0.4) {
          pts.push(new THREE.Vector3(from.x, 0.06, BLUE_PATH_PARKING_Z));
          pts.push(new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_PARKING_Z));
          pts.push(new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_BACK_Z));
        } else if (from.x > GANG_CENTER_X + 2.2 && from.z > BLUE_PATH_BACK_Z + 0.4) {
          pts.push(new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z));
        }
        if (Math.abs(from.x - GANG_CENTER_X) > 1.2 || from.z > BLUE_PATH_BACK_Z + 0.4) {
          pts.push(new THREE.Vector3(GANG_CENTER_X, 0.06, BLUE_PATH_BACK_Z));
        }
        pts.push(new THREE.Vector3(GANG_CENTER_X, 0.06, approachZ));
        pts.push(new THREE.Vector3(rm.cx - 0.55, 0.06, approachZ));
        pts.push(doorFront);
        pts.push(doorInside);
        pts.push(rm.insidePos.clone());
      }
      return pts;
    }

    function buildPathToRoomActivity(from, rm, target, targetOutsideRoom = false) {
      if (!rm || !target) return [];
      const fromInsideRoom = Boolean(from && from.z <= rm.doorZ);
      const targetInsideRoom = !targetOutsideRoom;
      if (fromInsideRoom === targetInsideRoom) return [target.clone()];

      const doorX = rm.cx - 0.55;
      const doorInside = new THREE.Vector3(doorX, FLOOR_Y, rm.doorZ - 0.62);
      const doorFront = new THREE.Vector3(doorX, FLOOR_Y, rm.doorZ + 0.68);
      return fromInsideRoom
        ? [doorInside, doorFront, target.clone()]
        : [doorFront, doorInside, target.clone()];
    }

    function buildPathFromRoomToInnerGate(rm, fromPos) {
      const pts = [];
      const start = fromPos || rm.terracePos;
      const doorX = rm.cx - 0.55;
      const frontWalkZ = rm.blockId === 'A'
        ? BLUE_PATH_PARKING_Z
        : rm.blockZ + ROOM_DEPTH / 2 + 1.85;
      if (start.z <= rm.doorZ) {
        pts.push(new THREE.Vector3(doorX, FLOOR_Y, rm.doorZ - 0.62));
      }
      pts.push(new THREE.Vector3(doorX, FLOOR_Y, rm.doorZ + 0.68));
      pts.push(new THREE.Vector3(doorX, 0.06, frontWalkZ));
      if (rm.blockId === 'A') {
        pts.push(new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_PARKING_Z));
        pts.push(new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_BACK_Z));
      } else {
        pts.push(new THREE.Vector3(GANG_CENTER_X, 0.06, frontWalkZ));
        pts.push(new THREE.Vector3(GANG_CENTER_X, 0.06, BLUE_PATH_BACK_Z));
      }
      pts.push(new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z));
      return pts;
    }

    function buildPathToGate(rm, fromPos = null) {
      const pts = buildPathFromRoomToInnerGate(rm, fromPos);
      pts.push(new THREE.Vector3(GATE_CENTER_X, 0.06, PORTAL_EXIT_STOP_Z));
      pts.push(new THREE.Vector3(GATE_CENTER_X, 0.08, 11.20));
      pts.push(new THREE.Vector3(POS_SECURITY_FRONT_X, 0.08, 11.20));
      pts.push(new THREE.Vector3(SPAWN_SIDEWALK_WEST_X, 0.08, 11.20));
      return pts;
    }

    function buildPathToSecurityPost(rm, fromPos, tenant = null) {
      if (tenant && !isTenantAllowedAtSecurityPost(tenant)) return [];
      const start = fromPos || rm?.terracePos;
      if (start && start.z > PORTAL_Z) {
        return [
          new THREE.Vector3(GATE_CENTER_X, 0.08, 11.20),
          new THREE.Vector3(GATE_CENTER_X, 0.06, PORTAL_EXIT_STOP_Z),
          getFoodDeliveryBoundaryPoint(0.06)
        ];
      }
      const pts = buildPathFromRoomToInnerGate(rm, fromPos);
      pts.push(
        new THREE.Vector3(GATE_CENTER_X, 0.06, PORTAL_EXIT_STOP_Z),
        getFoodDeliveryBoundaryPoint(0.06)
      );
      return pts;
    }

    // Rute masuk dari ujung jalan barat -> lewat depan Pos Security -> belok masuk portal -> ikuti jalur biru di belakang pos
    function buildPathFromWestRoadToGate(isMoto = false) {
      if (isMoto) {
        return [
          new THREE.Vector3(POS_SECURITY_FRONT_X, 0.05, 18.25),
          new THREE.Vector3(GATE_CENTER_X, 0.05, 18.25),
          new THREE.Vector3(GATE_CENTER_X, 0.05, 12.60),
          new THREE.Vector3(GATE_CENTER_X, 0.05, PORTAL_ENTRY_STOP_Z),
          new THREE.Vector3(GATE_CENTER_X, 0.05, 8.85),
          new THREE.Vector3(GATE_CENTER_X, 0.05, BLUE_PATH_BACK_Z),
          new THREE.Vector3(BLUE_PATH_TURN_X, 0.05, BLUE_PATH_BACK_Z),
          new THREE.Vector3(BLUE_PATH_TURN_X, 0.05, BLUE_PATH_PARKING_Z)
        ];
      }
      return [
        new THREE.Vector3(POS_SECURITY_FRONT_X, 0.08, 11.20),
        new THREE.Vector3(GATE_CENTER_X, 0.08, 11.20),
        new THREE.Vector3(GATE_CENTER_X, 0.06, 8.85),
        new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z)
      ];
    }

    function shouldYieldForPortal(npc, pos, target) {
      if (!npc || npc.isThief || state.portalLevel <= 0) return false;
      // Tunggu sampai palang portal terbuka cukup tinggi (>= 0.96 rad) sebelum melintasi Z = PORTAL_Z
      if (state.portalCurrentAngle >= 0.96) return false;
      if (pos.z > 12.15 || pos.z < 7.55) return false;
      return segmentCrossesGatePortal(pos, target, PORTAL_Z, GATE_CENTER_X, 3.5);
    }

    function pathWillCrossPortal(npc, pos) {
      if (!npc || !npc.walkQueue || npc.walkQueue.length === 0) return false;
      let previous = pos;
      for (const waypoint of npc.walkQueue) {
        if (segmentCrossesGatePortal(previous, waypoint, PORTAL_Z, GATE_CENTER_X, 3.5)) return true;
        previous = waypoint;
      }
      return false;
    }

    // Tata letak 5 blok sesuai gambar referensi
    const BLOCK_DEFS = [
      { id: 'A', name: 'Blok A', col: 'Kiri Depan',     xCenter: -9.5, zCenter:   0.5, built: true  },
      { id: 'B', name: 'Blok B', col: 'Kiri Tengah',    xCenter: -9.5, zCenter: -12.0, built: false },
      { id: 'C', name: 'Blok C', col: 'Kiri Belakang',  xCenter: -9.5, zCenter: -25.0, built: false },
      { id: 'D', name: 'Blok D', col: 'Kanan Tengah',   xCenter: 11.5, zCenter: -12.0, built: false },
      { id: 'E', name: 'Blok E', col: 'Kanan Belakang', xCenter: 11.5, zCenter: -25.0, built: false }
    ];
    // Parkiran motor per blok: masing-masing blok punya slot rapi berdampingan sesuai jumlah kamar (maks. 4 slot per blok).
    const MOTO_SLOT_SPACING = 1.50;
    const BLOCK_PARKING_Z_BY_ID = { A: 6.20, B: -5.90, C: -18.85, D: -5.90, E: -18.85 };
    const MOTO_SLOTS = [];
    BLOCK_DEFS.forEach((bDef) => {
      const slotZ = BLOCK_PARKING_Z_BY_ID[bDef.id] ?? (bDef.zCenter + 6.10);
      const laneZ = bDef.id === 'A' ? BLUE_PATH_PARKING_Z : bDef.zCenter + ROOM_DEPTH / 2 + 1.85;
      for (let i = 0; i < MAX_ROOMS_PER_BLOCK; i++) {
        const slotX = bDef.xCenter + (i - (MAX_ROOMS_PER_BLOCK - 1) / 2) * MOTO_SLOT_SPACING;
        MOTO_SLOTS.push({ x: slotX, z: slotZ, laneZ, blockId: bDef.id, roomIdx: i });
      }
    });
    function getRoomMotoSlotIndex(rm) {
      if (!rm) return -1;
      const numMatch = String(rm.label || '').match(/(\d+)$/);
      const roomIdx = numMatch ? Math.max(0, Math.min(MAX_ROOMS_PER_BLOCK - 1, Number(numMatch[1]) - 1)) : 0;
      return MOTO_SLOTS.findIndex((s) => s.blockId === rm.blockId && s.roomIdx === roomIdx);
    }
    const BLOCK_UNLOCK_LEVELS = { A: 1, B: 10, C: 20, D: 30, E: 40 };
    function getBlockUnlockLevel(blockId) { return BLOCK_UNLOCK_LEVELS[blockId] ?? Infinity; }
    const WEDDING_PARKING_CENTER = { x: 12.2, z: -1.5 };

    const UPGRADE_DEFS = {
      kasur:  { name: 'Kasur',      icon: '🛏️', cost: 2_800_000, rentAdd: 180_000 },
      meja:   { name: 'Meja Kerja', icon: '💻', cost: 1_500_000, rentAdd: 110_000 },
      ac:     { name: 'AC',         icon: '❄️', cost: 4_500_000, rentAdd: 320_000 },
      tv:     { name: 'TV',         icon: '📺', cost: 2_600_000, rentAdd: 150_000 },
      wifi:   { name: 'WiFi',       icon: '📶', cost: 1_200_000, rentAdd: 120_000 },
      kompor: { name: 'Kompor',     icon: '🍳', cost: 1_900_000, rentAdd: 130_000 }
    };
    // Harga item: bak sampah outdoor 660 L, acuan katalog penjual Rp 3.600.000.
    const TRASH_CENTER_INSTALL_COST = 3_600_000;

    const SECURITY_POST_UPGRADES = [
      {
        name: 'Pos Tertutup',
        cost: 12_000_000,
        repBonus: 0.10,
        satBonus: 3,
        theftCompDiscount: 0,
        desc: 'Dinding permanen, jendela kaca, meja jaga & pintu. Membuka Pencari Kos, Promosi, Hire Security & Portal. Blokir maling 25% (50% dgn satpam), tolak tamu liar 20%, tangkal preman 15%.'
      },
      {
        name: 'Pos Terpantau (CCTV)',
        cost: 20_000_000,
        repBonus: 0.15,
        satBonus: 5,
        theftCompDiscount: 0.25,
        desc: '2 kamera CCTV aktif memindai gerbang & parkiran, lampu sorot, AC pos & monitor dalam. Blokir maling 50% (75% dgn satpam), tolak tamu liar 45%, tangkal preman 40%, klaim curanmor -25%.'
      },
      {
        name: 'Pos Keamanan Modern',
        cost: 35_000_000,
        repBonus: 0.25,
        satBonus: 8,
        theftCompDiscount: 0.40,
        desc: 'Kanopi LED 2 lapis, panel surya, menara antena, command center multi-monitor & sirine otomatis. Blokir maling 75% (96% dgn satpam), tolak tamu liar 70%, tangkal preman 75%, klaim curanmor -40%.'
      }
    ];

    const PROMO_DEFS = {
      digital: [
        { id: 'ig_ads', name: 'Instagram & TikTok Ads', icon: '📲', cost: 1_200_000, dur: 45, boost: 2.2, desc: 'Calon penghuni masuk 2× lebih cepat.' },
        { id: 'olx_pro', name: 'Listing Properti Premium', icon: '🏷️', cost: 2_400_000, dur: 75, boost: 3.0, desc: 'Tarik pekerja kantoran ber-budget tinggi.' }
      ],
      whatsappView: 'list',
      whatsappFilter: 'all',
      whatsappSearchOpen: false,
      kol: [
        { id: 'tik_kol', name: 'Review Kreator Kos Lokal', icon: '🎥', cost: 3_500_000, dur: 65, boost: 3.5, desc: 'Naikkan reputasi & minat kamar instan.' },
        { id: 'univ_fly', name: 'Open House Kampus & Pabrik', icon: '🎓', cost: 5_200_000, dur: 95, boost: 4.5, desc: 'Banjir kandidat selama hampir 2 menit.' }
      ]
    };

    const HABIT_TRAITS = [
      { id: 'jorok',    label: 'Jorok (Suka Numpuk Sampah)' },
      { id: 'pasangan', label: 'Sering Bawa Pasangan' },
      { id: 'begadang', label: 'Suka Begadang & Tiduran' },
      { id: 'gamer',    label: 'Suka Main Game' },
      { id: 'masak',    label: 'Hobi Masak & Makan' },
      { id: 'rajin',    label: 'Rajin & Bersih' },
      { id: 'tenang',   label: 'Tenang & Tertib' }
    ];

    const FIRST_NAMES_F = ['Ayu', 'Citra', 'Dewi', 'Eka', 'Fitri', 'Gita', 'Hana', 'Intan', 'Kartika', 'Laras', 'Nadia', 'Putri'];
    const FIRST_NAMES_M = ['Rama', 'Bima', 'Dimas', 'Fajar', 'Gilang', 'Hendra', 'Ilham', 'Joko', 'Kevin', 'Lukman', 'Reza', 'Taufik'];
    const LAST_NAMES = ['Pratama', 'Wijaya', 'Saputra', 'Kusuma', 'Hidayat', 'Nugroho', 'Sari', 'Rahmawati', 'Lestari', 'Setiawan', 'Santoso'];
    const SHIRT_COLORS = ['#0284c7', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#4f46e5', '#16a34a', '#475569'];
    const SKIN_TONES = ['#e7b892', '#d9a47c', '#c89068', '#f0c7a4'];
    const JOBS = ['Staff IT', 'Mahasiswa S1', 'Perawat RS', 'Desainer Grafis', 'Akuntan', 'Barista', 'Guru Les', 'Supervisor Pabrik'];
    const BIOS = [
      'Rapi, bayar sewa tepat waktu, suka suasana tenang.',
      'Sering lembur kerja, cari kamar dengan WC dalam bersih.',
      'Anak rantau, butuh parkiran motor aman & akses mudah.',
      'Suka masak sederhana sendiri, hobi istirahat nyaman.'
    ];
    const rand = (min, max) => min + Math.random() * (max - min);
    const RAIN_WEATHER_PROFILES = [
      { id: 'gerimis', label: 'Gerimis', strength: 0.32, minDuration: 180, maxDuration: 480 },
      { id: 'hujan', label: 'Hujan', strength: 0.66, minDuration: 300, maxDuration: 720 },
      { id: 'badai', label: 'Hujan Badai', strength: 1, minDuration: 180, maxDuration: 600 }
    ];
    const MIN_DRY_WEATHER_MINUTES = MINUTES_PER_DAY * 2;
    const MAX_DRY_WEATHER_MINUTES = MINUTES_PER_DAY * 5;
    const createWeatherState = (fromMinute) => ({
      raining: false,
      intensity: 0,
      rainType: '',
      rainStrength: 0,
      nextChangeAt: fromMinute + rand(MIN_DRY_WEATHER_MINUTES, MAX_DRY_WEATHER_MINUTES),
      rainEndsAt: 0
    });
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const INAPPROPRIATE_OWNER_CHAT = /\b(?:cabul|mesum|ngentot|ngewe|ewe|bugil|telanjang|kontol|memek|pepek|titit|coli|masturbasi|payudara|tetek|seks)\b|(?:\b(?:kirim|minta|pengen lihat|mau lihat)\b.{0,28}\b(?:foto|video|badan|payudara|dada|pantat)\b)|(?:\b(?:foto|video)\b.{0,24}\b(?:seksi|bugil|telanjang)\b)/i;
    let _uidCounter = 1;
    const uid = (prefix = 'id') => `${prefix}_${_uidCounter++}`;
    const fmtRp = (num) => `${Math.round(num).toLocaleString('id-ID')},-`;

    const SHORT_WEEKDAY_NAMES = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const BASE_YEAR_SHORT = 26;
    const fmtShortDate = (month = state.month, dayOfMonth = state.dayOfMonth) => {
      const safeMonth = Math.max(1, Math.floor(Number(month) || 1));
      const safeDay = Math.max(1, Math.floor(Number(dayOfMonth) || 1));
      const gameDay = (safeMonth - 1) * DAYS_PER_MONTH + safeDay;
      const weekday = SHORT_WEEKDAY_NAMES[(gameDay - 1) % 7];
      const monthName = SHORT_MONTH_NAMES[(safeMonth - 1) % 12];
      const yearShort = String(BASE_YEAR_SHORT + Math.floor((safeMonth - 1) / 12)).padStart(2, '0');
      return `${weekday}, ${String(safeDay).padStart(2, '0')} ${monthName} ${yearShort}`;
    };
    const fmtDateFromGameDay = (gameDay) => {
      const safeGameDay = Math.max(1, Math.floor(Number(gameDay) || 1));
      const month = Math.floor((safeGameDay - 1) / DAYS_PER_MONTH) + 1;
      const dayOfMonth = ((safeGameDay - 1) % DAYS_PER_MONTH) + 1;
      return fmtShortDate(month, dayOfMonth);
    };
    const getGameDay = (mins = state.gameMinutes) => Math.floor(Math.max(0, mins) / MINUTES_PER_DAY) + 1;
    const getDayMinutes = (mins = state.gameMinutes) => Math.max(0, mins) % MINUTES_PER_DAY;
    const fmtDayClock = (mins = state.gameMinutes) => {
      const mTotal = Math.floor(getDayMinutes(mins));
      return String(Math.floor(mTotal / 60)).padStart(2, '0') + ':' + String(mTotal % 60).padStart(2, '0');
    };
    const fmtStamp = (mins = state.gameMinutes) => `H${getGameDay(mins)} ${fmtDayClock(mins)}`;
    const fmtChatStamp = (mins = state.gameMinutes) => `${fmtDateFromGameDay(getGameDay(mins))} ${fmtDayClock(mins)}`;
    const formatChatMessageTime = (message) => {
      if (!message) return '';
      const rawMins = message.gameMinutes ?? message.timestamp;
      if (rawMins !== null && rawMins !== undefined && Number.isFinite(Number(rawMins))) {
        return fmtChatStamp(Number(rawMins));
      }
      const rawTime = String(message.time || '').trim();
      const legacyMatch = rawTime.match(/^H(\d+)\s+(\d{1,2}:\d{2})$/);
      if (legacyMatch) return `${fmtDateFromGameDay(Number(legacyMatch[1]))} ${legacyMatch[2]}`;
      return rawTime;
    };

    const normalizeKosName = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 28);
    const getPendingKosName = () => {
      try { return normalizeKosName(sessionStorage.getItem('jk_new_kos_name')); } catch (_) { return ''; }
    };
    let kosSignContext = null;
    let kosSignTexture = null;

    function updateKosSignboard(name) {
      const cleanName = normalizeKosName(name) || 'KOS SEJAHTERA';
      state.kosName = cleanName;
      const groupChat = state.chats?.find((chat) => chat.id === 'group');
      if (groupChat) groupChat.name = `${cleanName} 🏠`;
      if (!kosSignContext) return;

      const ctx = kosSignContext;
      ctx.clearRect(0, 0, 512, 112);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 512, 112);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 500, 100);
      ctx.fillStyle = '#fde047'; ctx.textAlign = 'center';
      let fontSize = 48;
      const signName = cleanName.toLocaleUpperCase('id-ID');
      do {
        ctx.font = `bold ${fontSize}px Inter, sans-serif`;
        if (ctx.measureText(signName).width <= 460) break;
        fontSize -= 2;
      } while (fontSize >= 20);
      ctx.fillText(signName, 256, 58, 460);
      ctx.fillStyle = '#e2e8f0'; ctx.font = '600 22px Inter, sans-serif';
      ctx.fillText('Kamar Nyaman • WC Dalam • Aman', 256, 90);
      if (kosSignTexture) kosSignTexture.needsUpdate = true;
    }
