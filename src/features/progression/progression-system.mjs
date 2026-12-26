export const XP_PER_LEVEL = 500;
export const DAILY_MISSION_BOARD_VERSION = 2;
export const LEVEL_UP_BASE_REWARD = 2_000_000;
export const LEVEL_UP_REWARD_GROWTH = 1.3;

const CASH_GOALS = [30_000_000, 35_000_000, 40_000_000, 30_000_000, 45_000_000, 35_000_000];
const ROOM_CHALLENGES = [4, 2, 3, 1, 3, 2];
const UPGRADE_LABELS = {
  kasur: 'kasur',
  meja: 'meja',
  ac: 'AC',
  tv: 'TV',
  wifi: 'Wi-Fi',
  kompor: 'kompor'
};
const MISSION_REWARDS = { rent: 250_000, cash: 1_000_000, rooms: 2_000_000, upgrade: 500_000 };
const MISSION_XP_REWARDS = { rent: 25, cash: 30, rooms: 50, upgrade: 35 };

const clampInteger = (value, min, max, fallback = min) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(min, Math.min(max, Math.floor(numeric))) : fallback;
};

const formatMissionRupiah = (value) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
  .format(Math.max(0, Math.floor(Number(value) || 0)));

export function getPlayerLevel(totalXp = 0) {
  return Math.floor(clampInteger(totalXp, 0, 1_000_000_000, 0) / XP_PER_LEVEL) + 1;
}

export function getLevelProgress(totalXp = 0) {
  return clampInteger(totalXp, 0, 1_000_000_000, 0) % XP_PER_LEVEL;
}

export function getUnlockedBusinessSlots(level = 1) {
  return Math.floor(clampInteger(level, 1, 1_000_000, 1) / 5);
}

export function getLevelUpRewardAmount(reachedLevel = 2) {
  const level = clampInteger(reachedLevel, 2, 1_000_000, 2);
  const reward = LEVEL_UP_BASE_REWARD * (LEVEL_UP_REWARD_GROWTH ** (level - 2));
  return Math.min(Number.MAX_SAFE_INTEGER, Math.round(reward));
}

export function calculateLevelUpRewardTotal(previousLevel = 1, currentLevel = 1) {
  const previous = clampInteger(previousLevel, 1, 1_000_000, 1);
  const current = clampInteger(currentLevel, 1, 1_000_000, 1);
  const levelUps = Math.max(0, current - previous);
  if (!levelUps) return 0;
  const firstReward = getLevelUpRewardAmount(previous + 1);
  const growthTotal = (LEVEL_UP_REWARD_GROWTH ** levelUps - 1) / (LEVEL_UP_REWARD_GROWTH - 1);
  const total = firstReward * growthTotal;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.round(total));
}

function mission({ id, kind, title, description, target, reward, xpReward = 25, upgradeKey = null }) {
  return {
    id,
    kind,
    title,
    description,
    target,
    progress: 0,
    reward,
    xpReward,
    upgradeKey,
    completed: false,
    claimed: false
  };
}

export function createDailyMissionBoard({
  day = 1,
  rentableRooms = 1,
  availableUpgradeKeys = [],
  previousMissions = [],
  hasPendingRent = false,
  pendingRentCount = undefined,
  availableUpgradeCount = undefined,
  currentMoney = 25_000_000,
  occupiedRooms = 0
} = {}) {
  const safeDay = clampInteger(day, 1, 1_000_000, 1);
  const variant = (safeDay - 1) % 365;
  const legacyVariant = (safeDay - 1) % CASH_GOALS.length;
  const cashChallenge = 500_000 + variant * 5_000;
  const safeMoney = clampInteger(currentMoney, 0, 1_000_000_000, 25_000_000);
  const cashGoal = Math.min(1_000_000_000, Math.max(CASH_GOALS[legacyVariant], safeMoney + cashChallenge));
  const rentChallenge = 1 + Math.floor(((safeDay - 1) % 20) / 4);
  const safePendingRentCount = pendingRentCount === undefined
    ? Math.max(1, hasPendingRent ? 1 : 0)
    : clampInteger(pendingRentCount, 0, 1000, 0);
  const rentId = `rent-${safeDay}`;
  const priorRent = Array.isArray(previousMissions)
    ? previousMissions.find((item) => item?.kind === 'rent' && !item.claimed)
    : null;
  const rentMission = priorRent && !priorRent.claimed && (
    priorRent.id === rentId || (!priorRent.completed && hasPendingRent)
  )
    ? { ...priorRent }
    : safePendingRentCount > 0 ? mission({
        id: rentId,
        kind: 'rent',
        title: `Collect ${Math.min(rentChallenge, safePendingRentCount)} tagihan sewa`,
        description: `Kumpulkan ${Math.min(rentChallenge, safePendingRentCount)} tagihan sewa yang tersedia hari ini.`,
        target: Math.min(rentChallenge, safePendingRentCount),
        reward: 250_000,
        xpReward: MISSION_XP_REWARDS.rent
      }) : mission({
        id: `cash-no-rent-${safeDay}`,
        kind: 'cash',
        title: `Tantangan kas ekstra Rp ${formatMissionRupiah(cashChallenge)}`,
        description: `Belum ada tagihan sewa untuk dikumpulkan. Capai saldo Rp ${formatMissionRupiah(Math.min(1_000_000_000, cashGoal + cashChallenge))}.`,
        target: Math.min(1_000_000_000, cashGoal + cashChallenge),
        reward: 1_000_000,
        xpReward: MISSION_XP_REWARDS.cash
      });

  const pendingRewards = Array.isArray(previousMissions)
    ? previousMissions.filter((item) => item?.completed && !item.claimed && item.kind !== 'rent').slice(-6)
    : [];
  const completedPastRent = priorRent?.completed && !priorRent.claimed && priorRent.id !== rentId
    ? [priorRent]
    : [];
  const roomCount = clampInteger(rentableRooms, 1, 100, 1);
  const currentOccupancy = clampInteger(occupiedRooms, 0, roomCount, 0);
  const roomTarget = Math.min(roomCount, currentOccupancy + ROOM_CHALLENGES[variant % ROOM_CHALLENGES.length]);
  const availableKeys = [...new Set((availableUpgradeKeys || []).filter((key) => UPGRADE_LABELS[key]))];
  const safeUpgradeCount = availableUpgradeCount === undefined
    ? Math.max(1, availableKeys.length)
    : clampInteger(availableUpgradeCount, 0, 1000, 0);
  const upgradeTarget = Math.min(1 + (variant % 3), safeUpgradeCount);
  const upgradeKey = upgradeTarget === 1 && availableKeys.length
    ? availableKeys[(safeDay - 1) % availableKeys.length]
    : null;
  const upgradeMission = upgradeTarget > 0 ? mission({
    id: `upgrade-${safeDay}-${upgradeKey || 'any'}-${upgradeTarget}`,
    kind: 'upgrade',
    title: upgradeKey ? `Upgrade ${UPGRADE_LABELS[upgradeKey]} kos` : `Upgrade ${upgradeTarget} aset perabotan kos`,
    description: upgradeKey
      ? `Pasang ${UPGRADE_LABELS[upgradeKey]} pada salah satu kamar.`
      : `Pasang ${upgradeTarget} upgrade perabotan pada kamar yang masih bisa ditingkatkan.`,
    target: upgradeTarget,
    reward: 500_000,
    xpReward: MISSION_XP_REWARDS.upgrade,
    upgradeKey
  }) : mission({
    id: `cash-no-upgrade-${safeDay}`,
    kind: 'cash',
    title: `Tantangan kas ekstra Rp ${formatMissionRupiah(cashChallenge * 2)}`,
    description: `Semua perabot yang tersedia sudah ditingkatkan. Capai saldo Rp ${formatMissionRupiah(Math.min(1_000_000_000, cashGoal + cashChallenge * 2))}.`,
    target: Math.min(1_000_000_000, cashGoal + cashChallenge * 2),
    reward: 1_000_000,
    xpReward: MISSION_XP_REWARDS.cash
  });

  return [
    ...pendingRewards,
    ...completedPastRent,
    rentMission,
    mission({
      id: `cash-${safeDay}`,
      kind: 'cash',
      title: `Tantangan kas +Rp ${formatMissionRupiah(cashChallenge)}`,
      description: `Capai saldo Kas KosBank Rp ${formatMissionRupiah(cashGoal)}. Tantangan kenaikannya berubah setiap hari.`,
      target: cashGoal,
      reward: 1_000_000,
      xpReward: MISSION_XP_REWARDS.cash
    }),
    mission({
      id: `rooms-${safeDay}`,
      kind: 'rooms',
      title: roomTarget === roomCount ? `Penuhi seluruh ${roomTarget} kamar kos` : `Tambah penghuni sampai ${roomTarget} kamar`,
      description: `Naikkan okupansi dari ${currentOccupancy} menjadi ${roomTarget} kamar terisi dari ${roomCount} yang tersedia.`,
      target: roomTarget,
      reward: 2_000_000,
      xpReward: MISSION_XP_REWARDS.rooms
    }),
    upgradeMission
  ].slice(-12);
}

export function updateMissionProgress(missions, { money = 0, occupiedRooms = 0 } = {}) {
  return (Array.isArray(missions) ? missions : []).map((item) => {
    if (item.completed || item.claimed) return item;
    let progress = Number(item.progress) || 0;
    if (item.kind === 'cash') progress = Math.max(0, Math.floor(Number(money) || 0));
    if (item.kind === 'rooms') progress = Math.max(0, Math.floor(Number(occupiedRooms) || 0));
    const target = Math.max(1, Math.floor(Number(item.target) || 1));
    const boundedProgress = Math.min(target, progress);
    return { ...item, progress: boundedProgress, completed: boundedProgress >= target };
  });
}

export function applyMissionEvent(missions, { kind, upgradeKey = null } = {}) {
  return (Array.isArray(missions) ? missions : []).map((item) => {
    if (item.completed || item.claimed) return item;
    const matchesRent = kind === 'collect-rent' && item.kind === 'rent';
    const matchesUpgrade = kind === 'upgrade' && item.kind === 'upgrade'
      && (!item.upgradeKey || item.upgradeKey === upgradeKey);
    if (!matchesRent && !matchesUpgrade) return item;
    const progress = Math.min(Math.max(1, Number(item.target) || 1), (Number(item.progress) || 0) + 1);
    return { ...item, progress, completed: progress >= item.target };
  });
}

export function sanitizeProgression(value) {
  const source = value && typeof value === 'object' ? value : {};
  const xp = clampInteger(source.xp, 0, 1_000_000_000, 0);
  const currentLevel = getPlayerLevel(xp);
  const validKinds = new Set(['rent', 'cash', 'rooms', 'upgrade']);
  const missions = Array.isArray(source.missions) ? source.missions.slice(0, 16).flatMap((item) => {
    if (!item || typeof item !== 'object' || !validKinds.has(item.kind) || typeof item.id !== 'string') return [];
    const target = clampInteger(item.target, 1, 1_000_000_000, 1);
    const progress = clampInteger(item.progress, 0, target, 0);
    const completed = Boolean(item.completed) || progress >= target;
    const claimed = Boolean(item.claimed);
    return [{
      id: item.id.slice(0, 80),
      kind: item.kind,
      title: String(item.title || 'Misi Harian').slice(0, 80),
      description: String(item.description || '').slice(0, 180),
      target,
      progress,
      reward: !claimed ? MISSION_REWARDS[item.kind] : clampInteger(item.reward, 0, 100_000_000, 0),
      xpReward: !claimed
        ? MISSION_XP_REWARDS[item.kind]
        : clampInteger(item.xpReward, 0, MISSION_XP_REWARDS[item.kind], MISSION_XP_REWARDS[item.kind]),
      upgradeKey: UPGRADE_LABELS[item.upgradeKey] ? item.upgradeKey : null,
      completed,
      claimed
    }];
  }) : [];
  return {
    xp,
    rewardedLevel: clampInteger(source.rewardedLevel, 1, currentLevel, currentLevel),
    missionDay: clampInteger(source.missionDay, 0, 1_000_000, 0),
    boardVersion: clampInteger(source.boardVersion, 0, DAILY_MISSION_BOARD_VERSION, 0),
    missions
  };
}
