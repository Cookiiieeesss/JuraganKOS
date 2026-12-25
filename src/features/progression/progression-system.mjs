export const XP_PER_LEVEL = 500;

const CASH_GOALS = [30_000_000, 35_000_000, 40_000_000, 30_000_000, 45_000_000, 35_000_000];
const RENT_TITLES = ['Collect sewa hari ini', 'Tagih sewa harian', 'Collect tagihan kos hari ini'];
const ROOM_TITLES = ['Penuhi semua kamar kos', 'Capai okupansi penuh kos', 'Pastikan seluruh kamar terisi'];
const UPGRADE_LABELS = {
  kasur: 'kasur',
  meja: 'meja',
  ac: 'AC',
  tv: 'TV',
  wifi: 'Wi-Fi',
  kompor: 'kompor'
};
const MISSION_REWARDS = { rent: 250_000, cash: 1_000_000, rooms: 2_000_000, upgrade: 500_000 };

const clampInteger = (value, min, max, fallback = min) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(min, Math.min(max, Math.floor(numeric))) : fallback;
};

export function getPlayerLevel(totalXp = 0) {
  return Math.floor(clampInteger(totalXp, 0, 1_000_000_000, 0) / XP_PER_LEVEL) + 1;
}

export function getLevelProgress(totalXp = 0) {
  return clampInteger(totalXp, 0, 1_000_000_000, 0) % XP_PER_LEVEL;
}

export function getUnlockedBusinessSlots(level = 1) {
  return Math.floor(clampInteger(level, 1, 1_000_000, 1) / 5);
}

function mission({ id, kind, title, description, target, reward, xpReward = 100, upgradeKey = null }) {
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
  hasPendingRent = false
} = {}) {
  const safeDay = clampInteger(day, 1, 1_000_000, 1);
  const variant = (safeDay - 1) % CASH_GOALS.length;
  const rentId = `rent-${safeDay}`;
  const priorRent = Array.isArray(previousMissions)
    ? previousMissions.find((item) => item?.kind === 'rent' && !item.claimed)
    : null;
  const rentMission = priorRent && !priorRent.claimed && (
    priorRent.id === rentId || (!priorRent.completed && hasPendingRent)
  )
    ? { ...priorRent }
    : mission({
        id: rentId,
        kind: 'rent',
        title: RENT_TITLES[variant % RENT_TITLES.length],
        description: 'Kumpulkan tagihan sewa harian yang sudah muncul di HUD kamar.',
        target: 1,
        reward: 250_000,
        xpReward: 100
      });

  const pendingRewards = Array.isArray(previousMissions)
    ? previousMissions.filter((item) => item?.completed && !item.claimed && item.kind !== 'rent').slice(-6)
    : [];
  const completedPastRent = priorRent?.completed && !priorRent.claimed && priorRent.id !== rentId
    ? [priorRent]
    : [];
  const roomTarget = clampInteger(rentableRooms, 1, 100, 1);
  const availableKeys = [...new Set((availableUpgradeKeys || []).filter((key) => UPGRADE_LABELS[key]))];
  const upgradeKey = availableKeys.length ? availableKeys[variant % availableKeys.length] : null;
  const cashGoal = CASH_GOALS[variant];

  return [
    ...pendingRewards,
    ...completedPastRent,
    rentMission,
    mission({
      id: `cash-${safeDay}`,
      kind: 'cash',
      title: `Kumpulkan kas sampai Rp ${cashGoal / 1_000_000} jt`,
      description: 'Pertahankan saldo Kas KosBank setidaknya pada target misi.',
      target: cashGoal,
      reward: 1_000_000,
      xpReward: 100
    }),
    mission({
      id: `rooms-${safeDay}`,
      kind: 'rooms',
      title: ROOM_TITLES[variant % ROOM_TITLES.length],
      description: `Isi semua ${roomTarget} kamar kos yang tersedia.`,
      target: roomTarget,
      reward: 2_000_000,
      xpReward: 150
    }),
    mission({
      id: `upgrade-${safeDay}-${upgradeKey || 'asset'}`,
      kind: 'upgrade',
      title: upgradeKey ? `Upgrade ${UPGRADE_LABELS[upgradeKey]} kos` : 'Upgrade asset perabotan kos',
      description: upgradeKey
        ? `Pasang ${UPGRADE_LABELS[upgradeKey]} pada salah satu kamar.`
        : 'Pasang satu upgrade perabotan pada kamar yang tersedia.',
      target: 1,
      reward: 500_000,
      xpReward: 100,
      upgradeKey
    })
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
      xpReward: clampInteger(item.xpReward, 0, 10_000, 100),
      upgradeKey: UPGRADE_LABELS[item.upgradeKey] ? item.upgradeKey : null,
      completed,
      claimed
    }];
  }) : [];
  return {
    xp: clampInteger(source.xp, 0, 1_000_000_000, 0),
    missionDay: clampInteger(source.missionDay, 0, 1_000_000, 0),
    missions
  };
}
