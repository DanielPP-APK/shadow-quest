import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/World.js';

const FLOOR = '####################';
const make = (map, movers) => {
  const events = [];
  const world = new World(
    { name: 'test', theme: 'day', chunks: [{ map, movers }] },
    { onEvent: (type) => events.push(type) },
  );
  world.events = events;
  return world;
};
const run = (world, seconds, keys = {}, fps = 60) => {
  const input = { left: false, right: false, jump: false, ...keys };
  for (let i = 0; i < Math.round(seconds * fps); i++) world.update(1 / fps, input);
};
const jumpApex = (fps) => {
  const w = make(`..P.......E\n${FLOOR}`);
  run(w, 0.1, {}, fps);
  const floor = w.player.y;
  let top = floor;
  for (let i = 0; i < fps; i++) {
    w.update(1 / fps, { left: false, right: false, jump: true });
    top = Math.min(top, w.player.y);
  }
  assert.equal(w.player.y, floor, 'lands back on the ground');
  return floor - top;
};

test('walks both ways and stops at walls', () => {
  const w = make(`...P...B......E\n${FLOOR}`);
  run(w, 1, { right: true });
  assert.equal(w.player.x + w.player.w, 7 * 16);
  run(w, 2, { left: true });
  assert.equal(w.player.x, 0);
});

test('jump height is the same at any frame rate', () => {
  const heights = [30, 60, 144, 240].map(jumpApex);
  for (const h of heights) assert.ok(Math.abs(h - heights[1]) < 1, `heights: ${heights}`);
  assert.ok(heights[1] > 48 && heights[1] < 64);
});

test('a tap gives a shorter jump than a hold', () => {
  const w = make(`..P.......E\n${FLOOR}`);
  run(w, 0.1);
  const floor = w.player.y;
  run(w, 0.05, { jump: true });
  let top = floor;
  for (let i = 0; i < 40; i++) { run(w, 1 / 60); top = Math.min(top, w.player.y); }
  assert.ok(floor - top > 4 && floor - top < 35);
});

test('one-way platforms can be jumped through and stood on', () => {
  const w = make(`..===\n.\n...P......E\n${FLOOR}`);
  run(w, 0.1);
  run(w, 1.2, { jump: true });
  assert.equal(w.player.y + w.player.h, 14 * 16);
});

test('moving platforms carry the player', () => {
  const w = make(`...P..........E.....\n.......#############`, [{ x: 2, y: 1, w: 3, dx: 1.5, period: 4 }]);
  w.player.y -= 1;
  run(w, 2);
  assert.ok(w.player.grounded);
  assert.ok(Math.abs(w.player.x - (3 * 16 + 3 + 24)) < 1.5, `x=${w.player.x}`);
});

test('slimes hurt from the side, once per invincibility window', () => {
  const w = make(`..P.s.B......E\n${FLOOR}`);
  run(w, 0.9);
  assert.equal(w.player.hp, 2);
  assert.ok(w.player.invincible > 0);
  const hp = w.player.hp;
  w.player.hurt(w, 0);
  assert.equal(w.player.hp, hp, 'ignored while invincible');
});

test('slimes are defeated by landing on them', () => {
  const w = make(`.\n.\n..P..........E\n.\n.\n..s\n${FLOOR}`);
  w.enemies[0].speed = 0;
  run(w, 0.6);
  assert.equal(w.enemies[0].alive, false);
  assert.equal(w.player.hp, 3);
  assert.equal(w.score, 50);
});

test('coins add to counter and score once', () => {
  const w = make(`..Pooo.....E\n${FLOOR}`);
  run(w, 0.7, { right: true });
  assert.equal(w.coinCount, 3);
  assert.equal(w.score, 30);
});

test('pits cost a heart and respawn at the checkpoint; the third ends the game', () => {
  const w = make(`..P..C........E\n########....########`);
  const end = (n) => {
    for (let i = 0; i < 300 && w.player.hp > n; i++) run(w, 1 / 60, { right: true });
    assert.equal(w.player.hp, n);
  };
  end(2);
  run(w, 0.7);
  assert.equal(w.player.state, 'alive');
  assert.equal(Math.floor(w.player.x / 16), 5);
  end(1);
  run(w, 0.7);
  end(0);
  run(w, 2);
  assert.equal(w.status, 'gameover');
});

test('spikes hurt; timed spikes only when raised', () => {
  const w = make(`..P^......E\n${FLOOR}`);
  run(w, 0.4, { right: true });
  assert.equal(w.player.hp, 2);
  const t = make(`..PT......E\n${FLOOR}`);
  t.player.x = 3 * 16 + 3;
  while (t.level.trapExtension(3, t.time) > 0) t.time += 0.05;
  run(t, 0.3);
  assert.equal(t.player.hp, 3);
  run(t, 2);
  assert.ok(t.player.hp < 3);
});

test('crumbling platforms fall and come back', () => {
  const w = make(`..P.........E\n..%%%...#######`);
  const p = w.platforms[0];
  run(w, 0.3);
  assert.ok(p.active && w.player.grounded);
  run(w, 0.4);
  assert.ok(!p.active);
  run(w, 3);
  assert.ok(p.active || p.timer > 0);
});

test('the portal completes the level and pays the heart bonus', () => {
  const w = make(`..P...E\n${FLOOR}`);
  run(w, 2, { right: true });
  assert.equal(w.status, 'complete');
  assert.equal(w.score, 200 + 300);
});
