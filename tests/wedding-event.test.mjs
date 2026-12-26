import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  chooseWeddingRenterName,
  getWeddingRentalPhase,
  getWeddingRentalWindow,
  getWeddingSetupProgress,
  isWithinWeddingRentalWindow,
  WEDDING_RENTER_NAMES
} from '../src/features/events/wedding-renter.mjs';

const people = await readFile(new URL('../src/game/sections/actors/people-and-traffic.js', import.meta.url), 'utf8');
const animation = await readFile(new URL('../src/game/sections/runtime/animation-loop.js', import.meta.url), 'utf8');

test('wedding renter pool is varied and consecutive offers cannot reuse the previous name', () => {
  assert.ok(WEDDING_RENTER_NAMES.length >= 20);
  assert.equal(new Set(WEDDING_RENTER_NAMES).size, WEDDING_RENTER_NAMES.length);

  let previous = '';
  for (let index = 0; index < WEDDING_RENTER_NAMES.length * 2; index++) {
    const name = chooseWeddingRenterName(previous, () => (index % 10) / 10);
    assert.ok(WEDDING_RENTER_NAMES.includes(name));
    assert.notEqual(name, previous);
    previous = name;
  }
});

test('accepted wedding rental creates a crowd of animated guests and removes it after the event', () => {
  assert.match(people, /function syncWeddingTent\(\)[\s\S]{0,1200}syncWeddingGuests\(wedding\.id\)/);
  assert.match(people, /if \(state\.npcs\.some\(\(npc\) => npc\.isWeddingGuest\)\) removeWeddingGuests\(\);/);
  assert.match(people, /if \(state\.npcs\.some\(\(npc\) => npc\.isWeddingCrew\)\) removeWeddingCrew\(\);/);
  assert.match(people, /finishWeddingRental\(wedding, day\);/);
  assert.match(people, /const guestPositions = \[[\s\S]{0,1200}\];/);
  assert.match(people, /guest\.isWeddingGuest = true;[\s\S]{0,420}state\.npcs\.push\(guest\)/);
  assert.match(people, /function removeWeddingGuests\(\)[\s\S]{0,120}removeNpcCleanly/);
  assert.match(people, /PANGGUNG DANGDUT/);
  assert.match(people, /LIVE ORGEN TUNGGAL & BIDUAN/);
  assert.match(people, /function updateWeddingTentVisuals\(/);
  assert.match(animation, /!n\.isVillager && !n\.isStaff && !n\.isWeddingCrew && n\.role !== 'Pengendara Jalan Raya'/);
});

test('wedding rental sets up progressively starting at 06:00 for a 07:00 event', () => {
  const afterOneAmChat = getWeddingRentalWindow(1 * 60, 2);
  assert.deepEqual(afterOneAmChat, { startGameMinutes: 7 * 60, endGameMinutes: 2 * 1440 + 7 * 60 });
  assert.equal(getWeddingRentalPhase(5 * 60 + 59, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), 'scheduled');
  assert.equal(getWeddingRentalPhase(6 * 60, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), 'setup');
  assert.equal(getWeddingRentalPhase(6 * 60 + 59, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), 'setup');
  assert.equal(getWeddingRentalPhase(7 * 60, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), 'active');
  assert.equal(isWithinWeddingRentalWindow(6 * 60 + 59, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), false);
  assert.equal(isWithinWeddingRentalWindow(7 * 60, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), true);
  assert.equal(isWithinWeddingRentalWindow(afterOneAmChat.endGameMinutes - 1, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), true);
  assert.equal(isWithinWeddingRentalWindow(afterOneAmChat.endGameMinutes, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), false);
  assert.equal(getWeddingRentalPhase(afterOneAmChat.endGameMinutes, afterOneAmChat.startGameMinutes, afterOneAmChat.endGameMinutes), 'complete');

  const beforeSeven = getWeddingRentalWindow(5 * 60 + 26, 2);
  assert.deepEqual(beforeSeven, { startGameMinutes: 7 * 60, endGameMinutes: 2 * 1440 + 7 * 60 });
  assert.equal(getWeddingRentalPhase(5 * 60 + 59, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), 'scheduled');
  assert.equal(getWeddingRentalPhase(6 * 60, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), 'setup');
  assert.equal(getWeddingSetupProgress(6 * 60, beforeSeven.startGameMinutes), 0);
  assert.equal(getWeddingSetupProgress(6 * 60 + 30, beforeSeven.startGameMinutes), 0.5);
  assert.equal(getWeddingSetupProgress(7 * 60, beforeSeven.startGameMinutes), 1);
  assert.equal(getWeddingRentalPhase(7 * 60, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), 'active');
  assert.equal(isWithinWeddingRentalWindow(5 * 60 + 26, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), false);
  assert.equal(isWithinWeddingRentalWindow(7 * 60, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), true);
  assert.equal(isWithinWeddingRentalWindow(beforeSeven.endGameMinutes - 1, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), true);
  assert.equal(isWithinWeddingRentalWindow(beforeSeven.endGameMinutes, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), false);
  assert.equal(getWeddingRentalPhase(beforeSeven.endGameMinutes, beforeSeven.startGameMinutes, beforeSeven.endGameMinutes), 'complete');

  const afterSeven = getWeddingRentalWindow(7 * 60 + 1, 2);
  assert.deepEqual(afterSeven, { startGameMinutes: 1440 + 7 * 60, endGameMinutes: 3 * 1440 + 7 * 60 });
  assert.equal(getWeddingRentalPhase(1440 + 6 * 60 + 15, afterSeven.startGameMinutes, afterSeven.endGameMinutes), 'setup');
  assert.equal(getWeddingRentalPhase(1440 + 7 * 60, afterSeven.startGameMinutes, afterSeven.endGameMinutes), 'active');
});
