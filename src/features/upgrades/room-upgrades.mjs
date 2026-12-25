export const MAX_ROOM_UPGRADE_LEVEL = 3;

export const ROOM_UPGRADE_LEVEL_DEFS = Object.freeze({
  kasur: Object.freeze([
    Object.freeze({ level: 1, label: 'Kasur Single', cost: 2_800_000, rentAdd: 180_000, comfort: 8, satisfaction: 2, detail: 'Rangka kayu, kasur busa, selimut & 2 bantal.' }),
    Object.freeze({ level: 2, label: 'Kasur Queen Springbed', cost: 4_900_000, rentAdd: 300_000, comfort: 13, satisfaction: 4, detail: 'Dipan lebar empuk, headboard busa & duvet.' }),
    Object.freeze({ level: 3, label: 'King Hotel + Nakas', cost: 7_800_000, rentAdd: 480_000, comfort: 19, satisfaction: 6, detail: 'King suite trim emas, nakas, lampu tidur & karpet.' })
  ]),
  meja: Object.freeze([
    Object.freeze({ level: 1, label: 'Meja Laptop', cost: 1_500_000, rentAdd: 110_000, comfort: 4, satisfaction: 1, detail: 'Meja kayu, laptop & kursi kerja standar.' }),
    Object.freeze({ level: 2, label: 'Meja Dual Monitor', cost: 3_200_000, rentAdd: 200_000, comfort: 7, satisfaction: 2, detail: 'Meja lebar, 2 monitor & kursi ergonomis.' }),
    Object.freeze({ level: 3, label: 'Setup Gaming RGB', cost: 5_600_000, rentAdd: 340_000, comfort: 11, satisfaction: 4, detail: 'PC tower RGB, strip LED, monitor lebar & kursi pro.' })
  ]),
  ac: Object.freeze([
    Object.freeze({ level: 1, label: 'AC 0.5 PK Standard', cost: 4_500_000, rentAdd: 320_000, comfort: 10, satisfaction: 3, detail: 'Unit indoor standar & blower outdoor.' }),
    Object.freeze({ level: 2, label: 'AC 1 PK Inverter', cost: 6_800_000, rentAdd: 450_000, comfort: 15, satisfaction: 5, detail: 'Indoor hemat daya LED suhu & pipa ganda.' }),
    Object.freeze({ level: 3, label: 'AC 1.5 PK Smart Plasma', cost: 9_500_000, rentAdd: 620_000, comfort: 21, satisfaction: 7, detail: 'Panel premium emas & kondensor outdoor dual-fan.' })
  ]),
  tv: Object.freeze([
    Object.freeze({ level: 1, label: 'LED TV 32"', cost: 2_600_000, rentAdd: 150_000, comfort: 4, satisfaction: 1, detail: 'TV layar datar 32" & meja kayu.' }),
    Object.freeze({ level: 2, label: 'Smart TV 43" + Soundbar', cost: 4_400_000, rentAdd: 260_000, comfort: 8, satisfaction: 3, detail: 'Layar 43", soundbar & rak credenza modern.' }),
    Object.freeze({ level: 3, label: 'Cinema 55" Theater', cost: 7_200_000, rentAdd: 420_000, comfort: 12, satisfaction: 5, detail: 'TV 55", backlit ambient, subwoofer & 2 speaker tower.' })
  ]),
  wifi: Object.freeze([
    Object.freeze({ level: 1, label: 'Router 30 Mbps', cost: 1_200_000, rentAdd: 120_000, comfort: 8, satisfaction: 2, detail: 'Router 2 antena standar untuk kamar.' }),
    Object.freeze({ level: 2, label: 'Dual-Band 100 Mbps', cost: 2_400_000, rentAdd: 200_000, comfort: 12, satisfaction: 4, detail: 'Router 4 antena cepat & LED status cyan.' }),
    Object.freeze({ level: 3, label: 'WiFi 6 Mesh 300 Mbps', cost: 4_200_000, rentAdd: 310_000, comfort: 17, satisfaction: 6, detail: 'Sistem mesh tower ganda + repeater plafon.' })
  ]),
  kompor: Object.freeze([
    Object.freeze({ level: 1, label: 'Kompor 2 Tungku', cost: 1_900_000, rentAdd: 130_000, comfort: 6, satisfaction: 1, detail: 'Kompor gas stainless & tabung hijau.' }),
    Object.freeze({ level: 2, label: 'Kompor Kaca + Hood', cost: 3_600_000, rentAdd: 230_000, comfort: 10, satisfaction: 3, detail: 'Top kaca hitam, cooker hood & tabung biru.' }),
    Object.freeze({ level: 3, label: 'Kitchen Set Induksi', cost: 6_200_000, rentAdd: 380_000, comfort: 15, satisfaction: 5, detail: 'Top marmer, kompor induksi, kabinet atas & lampu.' })
  ])
});

export function getRoomAssetLevel(rawValue) {
  if (rawValue === true) return 1;
  const num = Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.max(0, Math.min(MAX_ROOM_UPGRADE_LEVEL, Math.floor(num)));
}

export function getRoomUpgradeTier(key, level) {
  const tiers = ROOM_UPGRADE_LEVEL_DEFS[key];
  const safeLevel = getRoomAssetLevel(level);
  if (!tiers || safeLevel < 1) return null;
  return tiers[safeLevel - 1] || null;
}

export function getNextRoomUpgradeTier(key, currentValue) {
  const tiers = ROOM_UPGRADE_LEVEL_DEFS[key];
  if (!tiers) return null;
  const currentLevel = getRoomAssetLevel(currentValue);
  if (currentLevel >= MAX_ROOM_UPGRADE_LEVEL) return null;
  return tiers[currentLevel] || null;
}

export function getRoomAssetComfortPoints(upgrades = {}) {
  return Object.keys(ROOM_UPGRADE_LEVEL_DEFS).reduce((sum, key) => {
    const tier = getRoomUpgradeTier(key, upgrades?.[key]);
    return sum + (tier ? tier.comfort : 0);
  }, 0);
}

export function getRoomAssetSatisfactionBonus(upgrades = {}) {
  return Object.keys(ROOM_UPGRADE_LEVEL_DEFS).reduce((sum, key) => {
    const tier = getRoomUpgradeTier(key, upgrades?.[key]);
    return sum + (tier ? tier.satisfaction : 0);
  }, 0);
}
