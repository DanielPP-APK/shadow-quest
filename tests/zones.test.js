import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/World.js';
import { NPCS, ZONES, getZone } from '../src/mmo/data/zones.js';
import { solve } from './solver.js';

/** The same map walked from the far end: every line reversed, start and exit swapped. */
const mirror = (def) => ({
  ...def,
  chunks: [...def.chunks].reverse().map(({ map }) => {
    const lines = map.split('\n').map((l) => l.trim()).filter(Boolean);
    const width = lines.at(-1).length;
    const swap = { P: 'E', E: 'P' };
    return { map: lines.map((l) => [...l.padEnd(width, '.')].reverse().map((ch) => swap[ch] ?? ch).join('')).join('\n') };
  }),
});

for (const [id, def] of Object.entries(ZONES)) {
  test(`${def.name}: can be crossed in both directions unhurt`, () => {
    for (const map of [def, mirror(def)]) {
      const { path, best } = solve(new World(map), { beam: 40 });
      assert.ok(path, `stuck at column ${Math.floor(best / 16)}`);
    }
  });
  test(`${def.name}: portals, people and monsters stand on ground`, () => {
    const z = getZone(id);
    for (const o of [...z.portals, ...z.npcs, ...z.homes]) assert.ok(o.y > 0 && Number.isFinite(o.x), JSON.stringify(o));
    for (const p of z.portals) assert.ok(ZONES[p.to]);
    for (const n of z.npcs) assert.ok(NPCS[n.id]);
    assert.equal(z.homes.length, def.mobs.reduce((s, m) => s + m[1], 0) + (def.bosses?.length ?? 0));
  });
}
