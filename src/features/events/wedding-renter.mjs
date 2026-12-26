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

export const WEDDING_SETUP_LEAD_MINUTES = 60;

export function getWeddingSetupStartMinutes(startGameMinutes, leadMinutes = WEDDING_SETUP_LEAD_MINUTES) {
  const start = Math.max(0, Math.floor(Number(startGameMinutes) || 0));
  const lead = Math.max(0, Math.floor(Number(leadMinutes) || 0));
  return Math.max(0, start - lead);
}

export function getWeddingRentalWindow(currentGameMinutes, durationDays = 2) {
  const current = Math.max(0, Math.floor(Number(currentGameMinutes) || 0));
  const duration = Math.max(1, Math.min(30, Math.floor(Number(durationDays) || 2)));
  const todayAtSeven = Math.floor(current / 1440) * 1440 + 7 * 60;
  const startGameMinutes = current <= todayAtSeven ? todayAtSeven : todayAtSeven + 1440;
  return { startGameMinutes, endGameMinutes: startGameMinutes + duration * 1440 };
}

export function isWithinWeddingRentalWindow(gameMinutes, startGameMinutes, endGameMinutes) {
  const current = Number(gameMinutes);
  const start = Number(startGameMinutes);
  const end = Number(endGameMinutes);
  return Number.isFinite(current) && Number.isFinite(start) && Number.isFinite(end)
    && end > start && current >= start && current < end;
}

export function getWeddingRentalPhase(gameMinutes, startGameMinutes, endGameMinutes, leadMinutes = WEDDING_SETUP_LEAD_MINUTES) {
  const current = Number(gameMinutes);
  const start = Number(startGameMinutes);
  const end = Number(endGameMinutes);
  if (!Number.isFinite(current) || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 'idle';
  const setupStart = getWeddingSetupStartMinutes(start, leadMinutes);
  if (current < setupStart) return 'scheduled';
  if (current < start) return 'setup';
  if (current < end) return 'active';
  return 'complete';
}

export function getWeddingSetupProgress(gameMinutes, startGameMinutes, leadMinutes = WEDDING_SETUP_LEAD_MINUTES) {
  const current = Number(gameMinutes);
  const start = Number(startGameMinutes);
  if (!Number.isFinite(current) || !Number.isFinite(start)) return 0;
  const lead = Math.max(1, Math.floor(Number(leadMinutes) || WEDDING_SETUP_LEAD_MINUTES));
  const setupStart = getWeddingSetupStartMinutes(start, lead);
  if (current <= setupStart) return 0;
  if (current >= start) return 1;
  return Math.max(0, Math.min(1, (current - setupStart) / Math.max(1, start - setupStart)));
}
