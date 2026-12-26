export const ULTRA_RENDER_LONG_EDGE = 2560;

export function getTargetRenderPixelRatio(level = 'ultra', {
  devicePixelRatio = 1,
  width = 1,
  height = 1,
  compact = false
} = {}) {
  const dpr = Number.isFinite(Number(devicePixelRatio)) && Number(devicePixelRatio) > 0
    ? Number(devicePixelRatio)
    : 1;
  const viewportEdge = Math.max(1, Number(width) || 1, Number(height) || 1);
  if (level === 'low') return Math.min(dpr, 1);
  if (level === 'med') return Math.min(dpr, compact ? 1 : 1.25);
  if (level === 'high') return Math.min(dpr, compact ? 1.2 : 1.5);

  const qualityFloor = compact ? 2 : 1.5;
  const profileCap = compact ? 2.8 : 2;
  return Math.min(Math.max(dpr, qualityFloor), profileCap, ULTRA_RENDER_LONG_EDGE / viewportEdge);
}
