# Struktur kode Juragan Kos

`index.html` sekarang hanya memuat kerangka halaman dan menghubungkan stylesheet serta entry game. Kode baru ditempatkan berdasarkan tanggung jawabnya agar perubahan fitur tidak perlu mengedit satu file HTML besar.

```text
src/
  styles/
    game.css                 Gaya HUD, menu, modal, dan layout responsif
  game/
    main.js                  Entry kecil untuk runtime game
    sections/                Bagian runtime sesuai urutan eksekusi
      core/                  Error global, konstanta, state, audio
      world/                 Renderer, shader, lingkungan, dan blok Kos
      actors/                Manusia, NPC, dan lalu lintas
      economy/               Tagihan mingguan dan laporan bulanan
      ui/                    HUD, aplikasi HP, toast, dan notifikasi
      minigames/             Pekerjaan, memancing, dan trading
      input/                 Keyboard, pointer, dan event listeners
      features/              Menu, setting, save, dan load
      runtime/               Loop animasi dan startup
      manifest.mjs           Urutan bagian runtime untuk Vite dan pemeriksaan
    npc/
      walkway.js             Pencarian jalur warga kampung di luar area Kos
    world/
      facilities.js          Mesh warung, minimarket, mushola, dan lapangan
  features/
    ads/
      admob-bridge.js        Penghubung transisi bulanan dengan Android
      admob-native.js        Consent dan penayangan AdMob native
    finance/
      loan-system.mjs        Perhitungan pinjaman, tenor, bunga, dan penyitaan
    monthly/
      monthly-transition.mjs Satu kali transisi bulan dan callback iklan
    progression/
      progression-system.mjs XP, level, dan misi harian
```

API backend tetap berada di `api/`, konfigurasi AdMob pusat di `admob.config.json`, dan pengujian di `tests/`.

Bagian di `game/sections/` dirangkai sesuai `manifest.mjs` oleh Vite. Bagian lama tetap berada dalam satu scope JavaScript karena banyak rutin berbagi state Three.js; runtime browser tetap satu modul agar urutan dan perilaku game sama. Modul mandiri seperti navigation, facility mesh, pinjaman, misi, AdMob, dan transisi bulan bisa diperbaiki tanpa mengedit bagian lain.
