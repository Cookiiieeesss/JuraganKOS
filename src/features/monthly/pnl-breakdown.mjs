export const PNL_LINE_DEFS = Object.freeze({
  rev: Object.freeze([
    Object.freeze({ key: 'sewa_kos', label: 'Sewa Kamar Kos' }),
    Object.freeze({ key: 'usaha_kavling', label: 'Usaha Kavling Kampung' }),
    Object.freeze({ key: 'sewa_parkir', label: 'Sewa Halaman / Hajatan' }),
    Object.freeze({ key: 'kerja', label: 'Kerja Sampingan' }),
    Object.freeze({ key: 'hadiah', label: 'Hadiah Misi & Check-in' }),
    Object.freeze({ key: 'rev_lain', label: 'Pemasukan Lainnya' })
  ]),
  opex: Object.freeze([
    Object.freeze({ key: 'gaji_security', label: 'Gaji & Rekrut Security' }),
    Object.freeze({ key: 'gaji_usaha', label: 'Gaji & Rekrut Pekerja Usaha' }),
    Object.freeze({ key: 'promo', label: 'Biaya Promosi & Iklan' }),
    Object.freeze({ key: 'bunga_pinjaman', label: 'Bunga Pinjaman' }),
    Object.freeze({ key: 'pajak', label: 'Pajak Usaha (0,5% omzet)' }),
    Object.freeze({ key: 'insiden', label: 'Kompensasi & Insiden' }),
    Object.freeze({ key: 'opex_lain', label: 'Operasional Lainnya' })
  ]),
  capex: Object.freeze([
    Object.freeze({ key: 'bangun_blok', label: 'Pembangunan Blok & Kamar' }),
    Object.freeze({ key: 'upgrade_kamar', label: 'Upgrade Aset Kamar' }),
    Object.freeze({ key: 'keamanan_portal', label: 'Pos Security & Portal' }),
    Object.freeze({ key: 'trash_center', label: 'Trash Center Blok' }),
    Object.freeze({ key: 'kavling_capex', label: 'Pembelian & Upgrade Kavling' }),
    Object.freeze({ key: 'capex_lain', label: 'Investasi & Aset Lainnya' })
  ])
});

export function createEmptyPnlDetails() {
  return { rev: {}, opex: {}, capex: {}, cashflow: { loanProceeds: 0, loanPrincipalPaid: 0, goldBuy: 0, goldSell: 0 } };
}

export function sanitizePnlDetails(raw) {
  const clean = createEmptyPnlDetails();
  if (!raw || typeof raw !== 'object') return clean;
  for (const bucket of ['rev', 'opex', 'capex']) {
    const src = raw[bucket];
    if (!src || typeof src !== 'object') continue;
    for (const [k, v] of Object.entries(src)) {
      const n = Math.max(0, Number(v) || 0);
      if (n > 0) clean[bucket][k] = n;
    }
  }
  const cf = raw.cashflow;
  if (cf && typeof cf === 'object') {
    for (const k of ['loanProceeds', 'loanPrincipalPaid', 'goldBuy', 'goldSell']) {
      clean.cashflow[k] = Math.max(0, Number(cf[k]) || 0);
    }
  }
  return clean;
}

export function classifyPnlTransaction(amount, desc = '', category = 'opex') {
  const text = String(desc || '').toLowerCase();
  const absAmount = Math.abs(Number(amount) || 0);
  if (absAmount <= 0) return null;

  if (category === 'gold-market') {
    return amount >= 0
      ? { bucket: 'cashflow', key: 'goldSell' }
      : { bucket: 'cashflow', key: 'goldBuy' };
  }
  if (category === 'liability') {
    return amount >= 0
      ? { bucket: 'cashflow', key: 'loanProceeds' }
      : { bucket: 'cashflow', key: 'loanPrincipalPaid' };
  }

  if (amount >= 0) {
    if (text.includes('collect tagihan sewa') || text.includes('sewa kamar')) return { bucket: 'rev', key: 'sewa_kos' };
    if (text.includes('kavling #')) return { bucket: 'rev', key: 'usaha_kavling' };
    if (text.includes('halaman parkir') || text.includes('hajatan')) return { bucket: 'rev', key: 'sewa_parkir' };
    if (category === 'work' || text.includes('hasil kerja')) return { bucket: 'rev', key: 'kerja' };
    if (category === 'mission' || text.includes('hadiah') || text.includes('check-in')) return { bucket: 'rev', key: 'hadiah' };
    return { bucket: 'rev', key: 'rev_lain' };
  }

  if (category === 'capex') {
    if (text.includes('trash center')) return { bucket: 'capex', key: 'trash_center' };
    if (text.includes('pos security') || text.includes('upgrade gerbang') || text.includes('portal')) return { bucket: 'capex', key: 'keamanan_portal' };
    if (text.includes('kavling') || text.includes('beli rumah') || text.includes('gabung')) return { bucket: 'capex', key: 'kavling_capex' };
    if (text.includes('bangun blok') || text.includes('kamar baru') || (text.includes('bangun') && text.includes('blok'))) return { bucket: 'capex', key: 'bangun_blok' };
    if (text.includes('upgrade ') && (text.includes('kamar') || text.includes('(lv '))) return { bucket: 'capex', key: 'upgrade_kamar' };
    return { bucket: 'capex', key: 'capex_lain' };
  }

  if (category === 'tax' || text.includes('pajak')) return { bucket: 'opex', key: 'pajak' };
  if (text.includes('security') || text.includes('satpam')) return { bucket: 'opex', key: 'gaji_security' };
  if (text.includes('pekerja ')) return { bucket: 'opex', key: 'gaji_usaha' };
  if (text.includes('promosi')) return { bucket: 'opex', key: 'promo' };
  if (text.includes('bunga')) return { bucket: 'opex', key: 'bunga_pinjaman' };
  if (text.includes('kompensasi') || text.includes('preman')) return { bucket: 'opex', key: 'insiden' };
  return { bucket: 'opex', key: 'opex_lain' };
}

export function addPnlDetailAmount(details, bucket, key, amount) {
  const safe = sanitizePnlDetails(details);
  const val = Math.max(0, Number(amount) || 0);
  if (val <= 0) return safe;
  if (bucket === 'cashflow') {
    if (key in safe.cashflow) safe.cashflow[key] += val;
    return safe;
  }
  if (!safe[bucket]) return safe;
  safe[bucket][key] = (safe[bucket][key] || 0) + val;
  return safe;
}

export function buildPnlSectionRows(bucket, bucketMap = {}, totalAmount = 0) {
  const defs = PNL_LINE_DEFS[bucket] || [];
  const rows = [];
  let sum = 0;
  for (const def of defs) {
    const val = Math.max(0, Number(bucketMap?.[def.key]) || 0);
    if (val > 0) {
      rows.push({ key: def.key, label: def.label, amount: val });
      sum += val;
    }
  }
  const safeTotal = Math.max(0, Number(totalAmount) || 0);
  const diff = Math.round(safeTotal - sum);
  if (diff > 1) {
    rows.push({ key: 'untracked', label: 'Tercatat sebelum rincian aktif', amount: diff });
  }
  return rows;
}
