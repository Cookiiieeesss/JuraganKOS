import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chooseWeddingRenterName, WEDDING_RENTER_NAMES } from '../src/features/events/wedding-renter.mjs';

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
  assert.match(people, /function syncWeddingTent\(\)[\s\S]{0,420}syncWeddingGuests\(wedding\.id\)/);
  assert.match(people, /const guestPositions = \[[\s\S]{0,1200}\];/);
  assert.match(people, /guest\.isWeddingGuest = true;[\s\S]{0,420}state\.npcs\.push\(guest\)/);
  assert.match(people, /function removeWeddingGuests\(\)[\s\S]{0,120}removeNpcCleanly/);
  assert.match(animation, /!n\.isVillager && !n\.isStaff && n\.role !== 'Pengendara Jalan Raya'/);
});
