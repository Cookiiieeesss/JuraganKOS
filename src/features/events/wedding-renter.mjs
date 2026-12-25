export const WEDDING_RENTER_NAMES = Object.freeze([
  'Bu Rina', 'Pak Hendra', 'Bu Siti', 'Pak Dedi', 'Bu Nani', 'Pak Arif',
  'Bu Wati', 'Pak Budi', 'Bu Yuni', 'Pak Agus', 'Bu Dewi', 'Pak Fajar',
  'Bu Lina', 'Pak Bambang', 'Bu Ratna', 'Pak Rudi', 'Bu Maya', 'Pak Joko',
  'Bu Fitri', 'Pak Wahyu', 'Bu Tuti', 'Pak Anton', 'Bu Sri', 'Pak Ridwan'
]);

export function chooseWeddingRenterName(previousName = '', random = Math.random) {
  const candidates = WEDDING_RENTER_NAMES.filter((name) => name !== previousName);
  const pool = candidates.length ? candidates : WEDDING_RENTER_NAMES;
  const sample = Number(random());
  const normalized = Number.isFinite(sample) ? Math.min(0.999999999, Math.max(0, sample)) : 0;
  return pool[Math.floor(normalized * pool.length)];
}
