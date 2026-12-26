const CAR_HALF_LENGTH = 2.25;
const MOTORCYCLE_HALF_LENGTH = 0.82;
const CAR_HALF_WIDTH = 0.88;
const MOTORCYCLE_HALF_WIDTH = 0.43;

const getHalfLength = (vehicleOrIsCar) => {
  if (vehicleOrIsCar && typeof vehicleOrIsCar === 'object') {
    const baseLength = vehicleOrIsCar.isCar ? CAR_HALF_LENGTH : MOTORCYCLE_HALF_LENGTH;
    const customLength = Number(vehicleOrIsCar.trafficHalfLength);
    return Number.isFinite(customLength) ? Math.max(baseLength, customLength) : baseLength;
  }
  return vehicleOrIsCar ? CAR_HALF_LENGTH : MOTORCYCLE_HALF_LENGTH;
};

export function getRoadTrafficSafeGap(follower, leaderVehicleOrIsCar) {
  const speed = Number.isFinite(follower.speed) ? Math.max(0, follower.speed) : 0;
  return getHalfLength(follower) + getHalfLength(leaderVehicleOrIsCar) + Math.max(4, speed * 0.55);
}

export function isRoadTrafficEntryClear(vehicle, entryX, vehicles, riders) {
  const halfWidth = vehicle.isCar ? CAR_HALF_WIDTH : MOTORCYCLE_HALF_WIDTH;
  const hasVehicleInEntryGap = vehicles.some((other) => {
    if (other === vehicle || other.dir !== vehicle.dir) return false;
    const otherHalfWidth = other.isCar ? CAR_HALF_WIDTH : MOTORCYCLE_HALF_WIDTH;
    if (Math.abs(vehicle.mesh.position.z - other.mesh.position.z) >= halfWidth + otherHalfWidth + 0.08) return false;
    const gap = (other.mesh.position.x - entryX) * vehicle.dir;
    return gap >= 0 && gap < getRoadTrafficSafeGap(vehicle, other);
  });
  if (hasVehicleInEntryGap) return false;

  return !riders.some((rider) => {
    if (Math.abs(vehicle.mesh.position.z - rider.mesh.position.z) >= halfWidth + 0.5) return false;
    const gap = (rider.mesh.position.x - entryX) * vehicle.dir;
    return gap >= 0 && gap < getRoadTrafficSafeGap(vehicle, rider);
  });
}
