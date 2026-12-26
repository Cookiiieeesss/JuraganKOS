import test from 'node:test';
import assert from 'node:assert/strict';
import {
  XP_PER_LEVEL,
  applyMissionEvent,
  calculateLevelUpRewardTotal,
  createDailyMissionBoard,
  getLevelProgress,
  getLevelUpRewardAmount,
  getPlayerLevel,
  getUnlockedBusinessSlots,
  sanitizeProgression,
  updateMissionProgress
} from '../src/features/progression/progression-system.mjs';

test('level-up rewards start at Rp 2 million and grow by 30 percent for each new level', () => {
  assert.equal(getLevelUpRewardAmount(2), 2_000_000);
  assert.equal(getLevelUpRewardAmount(3), 2_600_000);
  assert.equal(getLevelUpRewardAmount(4), 3_380_000);
  assert.equal(calculateLevelUpRewardTotal(1, 3), 4_600_000);
  assert.equal(calculateLevelUpRewardTotal(3, 3), 0);
});

test('XP advances levels and opens one future business slot every five levels', () => {
  assert.equal(XP_PER_LEVEL, 500);
  assert.equal(getPlayerLevel(0), 1);
  assert.equal(getLevelProgress(499), 499);
  assert.equal(getPlayerLevel(500), 2);
  assert.equal(getUnlockedBusinessSlots(4), 0);
  assert.equal(getUnlockedBusinessSlots(5), 1);
  assert.equal(getUnlockedBusinessSlots(10), 2);
});

test('daily missions rotate while keeping the requested regular goals and rewards', () => {
  const day1 = createDailyMissionBoard({ day: 1, rentableRooms: 4, availableUpgradeKeys: ['kasur', 'ac'] });
  const day2 = createDailyMissionBoard({ day: 2, rentableRooms: 4, availableUpgradeKeys: ['kasur', 'ac'], previousMissions: day1 });
  const cash1 = day1.find((item) => item.kind === 'cash');
  const cash2 = day2.find((item) => item.kind === 'cash');
  assert.equal(cash1.target, 30_000_000);
  assert.equal(cash1.reward, 1_000_000);
  assert.equal(cash2.target, 35_000_000);
  assert.notEqual(day1.find((item) => item.kind === 'rooms').title, day2.find((item) => item.kind === 'rooms').title);
  assert.equal(day1.find((item) => item.kind === 'rent').reward, 250_000);
  assert.equal(day1.find((item) => item.kind === 'rent').title, 'Collect 1 tagihan sewa');
  assert.equal(day1.find((item) => item.kind === 'rooms').target, 4);
  assert.equal(day1.find((item) => item.kind === 'rooms').reward, 2_000_000);
  assert.equal(day1.find((item) => item.kind === 'upgrade').reward, 500_000);
  assert.equal(Math.max(...day1.map((item) => item.reward)), 2_000_000);
  assert.equal(day1.find((item) => item.kind === 'rent').xpReward, 25);
  assert.equal(day1.find((item) => item.kind === 'cash').xpReward, 30);
  assert.equal(day1.find((item) => item.kind === 'upgrade').xpReward, 35);
  assert.equal(day1.find((item) => item.kind === 'rooms').xpReward, 50);
  assert.ok(Math.max(...day1.map((item) => item.xpReward)) <= 50);
  assert.notEqual(day1.find((item) => item.kind === 'upgrade').upgradeKey, day2.find((item) => item.kind === 'upgrade').upgradeKey);
});

test('rent missions preserve an unpaid daily bill and completed rewards survive daily rotation', () => {
  const day7 = createDailyMissionBoard({ day: 7, rentableRooms: 4, availableUpgradeKeys: ['kasur'] });
  const pending = createDailyMissionBoard({ day: 8, rentableRooms: 4, availableUpgradeKeys: ['kasur'], previousMissions: day7, hasPendingRent: true });
  assert.equal(pending.find((item) => item.kind === 'rent').id, 'rent-7');

  const completed = applyMissionEvent(day7, { kind: 'collect-rent' }).map((item) =>
    item.kind === 'rent' ? { ...item, claimed: false } : item
  );
  const nextDay = createDailyMissionBoard({ day: 8, rentableRooms: 4, previousMissions: completed });
  assert.ok(nextDay.some((item) => item.id === 'rent-7' && item.completed));
  assert.ok(nextDay.some((item) => item.id === 'rent-8'));
});

test('cash, occupancy, rent, and furniture events update only matching missions', () => {
  let missions = createDailyMissionBoard({ day: 1, rentableRooms: 2, availableUpgradeKeys: ['ac'] });
  missions = updateMissionProgress(missions, { money: 31_000_000, occupiedRooms: 1 });
  assert.equal(missions.find((item) => item.kind === 'cash').completed, true);
  assert.equal(missions.find((item) => item.kind === 'rooms').progress, 1);
  missions = updateMissionProgress(missions, { money: 31_000_000, occupiedRooms: 2 });
  assert.equal(missions.find((item) => item.kind === 'rooms').completed, true);
  missions = applyMissionEvent(missions, { kind: 'upgrade', upgradeKey: 'kasur' });
  assert.equal(missions.find((item) => item.kind === 'upgrade').completed, false);
  missions = applyMissionEvent(missions, { kind: 'upgrade', upgradeKey: 'ac' });
  assert.equal(missions.find((item) => item.kind === 'upgrade').completed, true);
  missions = applyMissionEvent(missions, { kind: 'collect-rent' });
  assert.equal(missions.find((item) => item.kind === 'rent').completed, true);
});

test('saved progression is bounded and invalid missions are ignored', () => {
  const save = sanitizeProgression({
    xp: 750,
    missionDay: 3,
    missions: [
      { id: 'safe', kind: 'cash', title: 'Kas', description: 'Target kas', target: 30_000_000, progress: 30_000_000, reward: 1_500_000, completed: true },
      { id: 'bad', kind: 'script', title: '<img src=x>', target: 1 }
    ]
  });
  assert.equal(save.xp, 750);
  assert.equal(save.rewardedLevel, 2);
  assert.equal(save.missionDay, 3);
  assert.equal(save.missions.length, 1);
  assert.equal(save.missions[0].completed, true);
  assert.equal(save.missions[0].reward, 1_000_000);
  assert.equal(save.missions[0].claimed, false);
});

test('legacy progression save starts level rewards at its current level without a retroactive payout', () => {
  assert.equal(sanitizeProgression({ xp: 2_500 }).rewardedLevel, 6);
});
