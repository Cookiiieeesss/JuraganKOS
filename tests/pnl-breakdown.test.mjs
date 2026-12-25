import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  addPnlDetailAmount,
  buildPnlSectionRows,
  classifyPnlTransaction,
  createEmptyPnlDetails,
  sanitizePnlDetails
} from '../src/features/monthly/pnl-breakdown.mjs';
import { loadGameSource } from './load-game-source.mjs';

test('classifyPnlTransaction maps revenue, opex, capex, tax, liability, and gold-market movements accurately', () => {
  assert.deepEqual(classifyPnlTransaction(350_000, 'Collect Tagihan Sewa Harian seluruh kamar (5 tagihan)', 'rev'), { bucket: 'rev', key: 'sewa_kos' });
  assert.deepEqual(classifyPnlTransaction(25_000, 'Belanja — Warung Kavling #3', 'rev'), { bucket: 'rev', key: 'usaha_kavling' });
  assert.deepEqual(classifyPnlTransaction(20_000_000, 'Sewa halaman parkir untuk hajatan pernikahan', 'rev'), { bucket: 'rev', key: 'sewa_parkir' });
  assert.deepEqual(classifyPnlTransaction(250_000, 'Hasil Kerja Ojol (3⭐)', 'work'), { bucket: 'rev', key: 'kerja' });
  assert.deepEqual(classifyPnlTransaction(500_000, 'Hadiah Daily Check-in Hari 2', 'mission'), { bucket: 'rev', key: 'hadiah' });

  assert.deepEqual(classifyPnlTransaction(-4_000_000, 'Gaji Bulanan Security (Pak Rudi)', 'opex'), { bucket: 'opex', key: 'gaji_security' });
  assert.deepEqual(classifyPnlTransaction(-3_000_000, 'Gaji Bulanan Pekerja Warung Kavling #1', 'opex'), { bucket: 'opex', key: 'gaji_usaha' });
  assert.deepEqual(classifyPnlTransaction(-500_000, 'Promosi: Brosur', 'opex'), { bucket: 'opex', key: 'promo' });
  assert.deepEqual(classifyPnlTransaction(-5_000_000, 'Pembayaran Pajak Usaha', 'tax'), { bucket: 'opex', key: 'pajak' });
  assert.deepEqual(classifyPnlTransaction(-5_000_000, 'Jatah preman / ormas kampung', 'opex'), { bucket: 'opex', key: 'insiden' });

  assert.deepEqual(classifyPnlTransaction(-3_600_000, 'Upgrade Tambahan: Trash Center Blok A', 'capex'), { bucket: 'capex', key: 'trash_center' });
  assert.deepEqual(classifyPnlTransaction(-8_500_000, 'Upgrade Gerbang: Portal 1 (Manual)', 'capex'), { bucket: 'capex', key: 'keamanan_portal' });
  assert.deepEqual(classifyPnlTransaction(-4_900_000, 'Upgrade Kasur Queen Springbed (Lv 2) — Kamar A01', 'capex'), { bucket: 'capex', key: 'upgrade_kamar' });

  assert.deepEqual(classifyPnlTransaction(10_000_000, 'Pencairan pinjaman KosBank', 'liability'), { bucket: 'cashflow', key: 'loanProceeds' });
  assert.deepEqual(classifyPnlTransaction(-1_500_000, 'Beli 1 Emas', 'gold-market'), { bucket: 'cashflow', key: 'goldBuy' });
  assert.deepEqual(classifyPnlTransaction(1_600_000, 'Jual 1 Emas', 'gold-market'), { bucket: 'cashflow', key: 'goldSell' });
});

test('addPnlDetailAmount, sanitizePnlDetails, and buildPnlSectionRows keep subtotals reconciled', () => {
  let details = createEmptyPnlDetails();
  details = addPnlDetailAmount(details, 'rev', 'sewa_kos', 600_000);
  details = addPnlDetailAmount(details, 'rev', 'kerja', 250_000);
  details = addPnlDetailAmount(details, 'cashflow', 'loanProceeds', 10_000_000);

  const sanitized = sanitizePnlDetails(details);
  assert.equal(sanitized.rev.sewa_kos, 600_000);
  assert.equal(sanitized.cashflow.loanProceeds, 10_000_000);

  const rowsExact = buildPnlSectionRows('rev', sanitized.rev, 850_000);
  assert.equal(rowsExact.length, 2);
  assert.equal(rowsExact.reduce((s, r) => s + r.amount, 0), 850_000);

  const rowsWithLegacy = buildPnlSectionRows('rev', sanitized.rev, 1_000_000);
  assert.equal(rowsWithLegacy.length, 3);
  assert.equal(rowsWithLegacy[2].key, 'untracked');
  assert.equal(rowsWithLegacy[2].amount, 150_000);
});

test('collect-all rent HUD is compact under monthly debt card and PnL modal renders detailed breakdown', async () => {
  const { combined: source, html } = await loadGameSource();
  const styles = await readFile(new URL('../src/styles/game.css', import.meta.url), 'utf8');

  assert.match(styles, /\.hud-collect-all-rent\s*\{[\s\S]{0,260}width:\s*calc\(\(min\(560px, 100%\) - 16px\) \/ 3\)/);
  assert.match(styles, /\.hud-collect-all-rent\s*\{[\s\S]{0,360}flex-direction:\s*column/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]{0,240}\.hud-collect-all-rent\s*\{[\s\S]{0,200}width:\s*calc\(\(100% - 12px\) \* 1\.18 \/ 3\)/);
  assert.ok(source.includes("const monthlyDebtCardEl = document.getElementById('hud-monthly-debt-card');"));
  assert.ok(source.includes('collectAllRentEl.style.width = `${Math.floor(monthlyRect.width)}px`;'));
  assert.match(html, /class="hud-collect-all-label"/);

  assert.ok(source.includes("from '/src/features/monthly/pnl-breakdown.mjs'"));
  assert.ok(source.includes('A. Rincian Pendapatan'));
  assert.ok(source.includes('B. Beban Operasional &amp; Pajak'));
  assert.ok(source.includes('C. Belanja Modal (Capex / Aset)'));
  assert.ok(source.includes('D. Posisi Kas, Liabilitas &amp; Non-Laba'));
  assert.ok(source.includes('E. Mutasi Terbaru Bulan Ini'));
  assert.ok(source.includes('F. Riwayat Bulanan'));
  assert.ok(source.includes('monthlyDetails: sanitizePnlDetails(state.monthlyDetails)'));
});
