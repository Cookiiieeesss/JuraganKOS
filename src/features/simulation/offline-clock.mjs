export function getOfflineGameMinuteAdvance(savedAt, nowMs = Date.now(), timeSpeed = 10) {
  const savedAtMs = typeof savedAt === 'number' ? savedAt : Date.parse(savedAt || '');
  const now = Number(nowMs);
  const speed = Number(timeSpeed);
  if (!Number.isFinite(savedAtMs) || !Number.isFinite(now) || !Number.isFinite(speed) || speed <= 0) return 0;
  const elapsedSeconds = Math.max(0, (now - savedAtMs) / 1000);
  return Math.floor(elapsedSeconds * speed);
}

export function getElapsedGameDays(previousDay, nextGameMinutes) {
  const current = Math.max(1, Math.floor(Number(previousDay) || 1));
  const target = Math.max(current, Math.floor(Number(nextGameMinutes) / 1440) + 1);
  return Array.from({ length: target - current }, (_, index) => current + index + 1);
}
