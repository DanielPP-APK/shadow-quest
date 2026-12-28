import test from 'node:test';
import assert from 'node:assert/strict';
import { Level } from '../src/levels/Level.js';
import { World } from '../src/core/World.js';
import { TILE } from '../src/core/Physics.js';
import { solve, HOLD_FRAMES, DT } from './solver.js';

/** Registers the checks for one level. Each level has its own test file so they run in parallel. */
export function checkLevel(data) {
  test(`${data.name}: objects stand on ground`, () => {
    const level = new Level(data);
    const standing = [level.start, ...level.enemies, ...level.checkpoints, { x: level.exit.x, y: level.exit.y + 12 }];
    for (const o of standing) {
      const col = Math.floor(o.x / TILE);
      const row = Math.floor(o.y / TILE) + 1;
      assert.ok(level.isSolid(col, row) || level.isOneWay(col, row), `nothing under ${JSON.stringify(o)}`);
    }
    for (const c of level.coins) {
      assert.ok(!level.isSolid(Math.floor(c.x / TILE), Math.floor(c.y / TILE)), 'coin inside a wall');
    }
  });

  test(`${data.name}: can be finished without losing a heart`, () => {
    const { path, best } = solve(new World(data));
    assert.ok(path, `stuck at column ${Math.floor(best / TILE)}`);

    // Replay from scratch to confirm the route is real.
    const world = new World(data);
    for (const action of path) for (let f = 0; f < HOLD_FRAMES; f++) world.update(DT, action);
    const idle = { left: false, right: false, jump: false };
    for (let i = 0; i < 90; i++) world.update(DT, idle);
    assert.equal(world.status, 'complete');
    assert.equal(world.player.hp, 3);
  });
}
