import test from 'node:test';
import assert from 'node:assert/strict';
import { Pace } from '../src/core/Pace.js';

/** Runs a screen of `hz` for some seconds; returns the frames drawn per second and the total game time. */
function run(pace, hz, seconds, cap, from = 0) {
  let drawn = 0;
  let time = 0;
  for (let i = 1; i <= hz * seconds; i++) {
    const dt = pace.next(from + (i * 1000) / hz, cap);
    if (dt !== null) { drawn++; time += dt; }
  }
  return { fps: drawn / seconds, time };
}
const settled = (save, hz, cap) => {
  const pace = new Pace({ fps: 60, power: 'auto', ...save });
  run(pace, hz, 2, cap);
  return run(pace, hz, 4, cap, 2000);
};

test('fast screens are limited, ordinary ones are not', () => {
  for (const [hz, min, max] of [[60, 59, 60], [75, 74, 75], [120, 59, 61], [144, 55, 73], [240, 55, 65]]) {
    const { fps, time } = settled({}, hz);
    assert.ok(fps >= min && fps <= max, `${hz} Hz gives ${fps}`);
    assert.ok(Math.abs(time - 4) < 0.05, 'the game itself runs at the same speed');
  }
  assert.ok(settled({ fps: 0 }, 144).fps > 143);
  assert.ok(Math.abs(settled({ power: 'on' }, 60).fps - 30) < 1);
  const paused = settled({}, 144, 20);
  assert.ok(paused.fps < 22 && Math.abs(paused.time - 4) < 0.1);
});

test('a computer that cannot keep up gets low power, unless the player said no', () => {
  let told = 0;
  const slow = new Pace({ fps: 60, power: 'auto' }, () => told++);
  run(slow, 35, 20);
  assert.ok(slow.low);
  assert.equal(told, 1);
  const never = new Pace({ fps: 60, power: 'off' }, () => told++);
  run(never, 35, 20);
  const fine = new Pace({ fps: 60, power: 'auto' }, () => told++);
  run(fine, 60, 20);
  const chosen = new Pace({ fps: 30, power: 'auto' }, () => told++);
  run(chosen, 60, 20);
  assert.ok(!never.low && !fine.low && !chosen.low);
  assert.equal(told, 1);
});
