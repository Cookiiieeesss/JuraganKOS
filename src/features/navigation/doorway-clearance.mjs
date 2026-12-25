export function isRoomDoorwayTransit(from, to, rooms, alignmentTolerance = 0.12) {
  if (!from || !to || !Array.isArray(rooms)) return false;
  for (const room of rooms) {
    if (!room || !Number.isFinite(room.cx) || !Number.isFinite(room.doorZ)) continue;
    const doorX = room.cx - 0.55;
    if (Math.abs(from.x - doorX) > alignmentTolerance || Math.abs(to.x - doorX) > alignmentTolerance) continue;
    const lowerZ = Math.min(from.z, to.z);
    const upperZ = Math.max(from.z, to.z);
    if (upperZ >= room.doorZ - 0.62 && lowerZ <= room.doorZ + 0.68) return true;
  }
  return false;
}
