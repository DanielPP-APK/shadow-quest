import test from 'node:test';
import assert from 'node:assert/strict';
import { Mob } from '../src/mmo/sim/Mob.js';
import { getZone } from '../src/mmo/data/zones.js';

const run = (mob, level, players, seconds) => { for (let t = 0; t < seconds; t += 1 / 15) mob.update(1 / 15, level, players()); };
const setup = () => {
  const { level, homes } = getZone('keep');
  const mob = new Mob(1, 'king', homes.find((h) => h.kind === 'king'));
  mob.hp -= 1000;
  mob.hits.set('Ann', 1000);
  return { level, mob, hurt: mob.hp };
};

test('a boss led to the edge of its area stays there and keeps its wounds', () => {
  const { level, mob, hurt } = setup();
  // The hero always stands just to the left of the boss.
  run(mob, level, () => [{ id: 'Ann', x: mob.x - 30, y: mob.y + mob.h - 16 }], 40);
  assert.ok(Math.abs(mob.x - mob.homeX) < 180, `drifted ${mob.x - mob.homeX}`);
  assert.equal(mob.hp, hurt);
});

test('a boss heals only after everyone has been gone for a while', () => {
  const { level, mob, hurt } = setup();
  run(mob, level, () => [], 3);
  assert.equal(mob.hp, hurt);
  run(mob, level, () => [], 3);
  assert.equal(mob.hp, mob.def.hp);
});
