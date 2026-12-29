import { Level, EMPTY, SPIKE } from '../../levels/Level.js';
import { TILE } from '../../core/Physics.js';

// Maps are assembled from small pieces in the same ASCII format as the classic levels.
const land = (top, base) => ({ map: `${top}\n${base}\n${base}\n${base}` });
const dots = (n) => '.'.repeat(n);
const hash = (n) => '#'.repeat(n);
const flat = (n) => land(dots(n), hash(n));
const start = () => land('....P', hash(12));
const finish = () => land('.......E', hash(12));
const deck = () => land('.....======\n.\n.', hash(16));
const tower = () => land('.......=====\n.\n.\n...====....====\n.\n.', hash(19));
const pit = (n) => land(dots(8 + n), hash(4) + dots(n) + hash(4));
const isles = () => land('.......===...===', `####${dots(15)}####`);
const hill = () => land('......####......\n...##########...', hash(16));
const spikes = () => land('......^^......', hash(14));

/** bosses: [kind, number of the piece it guards, counted from 0]. */
export const ZONES = {
  town: {
    name: 'Hollowbrook', theme: 'day', music: 'day', minLevel: 1, safe: true, east: 'greenwood',
    chunks: [start(), flat(52), finish()], mobs: [],
    npcs: [['rowan', 14], ['bram', 26], ['ivy', 38], ['odette', 50]], houses: [18, 30, 42, 54],
  },
  greenwood: {
    name: 'The Greenwood', theme: 'day', music: 'day', minLevel: 1, west: 'town', east: 'duskfall',
    chunks: [start(), flat(10), deck(), pit(3), flat(10), hill(), spikes(), tower(), pit(4), deck(), hill(), flat(26), finish()],
    mobs: [['slime', 9], ['moss', 7]], bosses: [['mosshorn', 11]],
  },
  duskfall: {
    name: 'Duskfall Hollow', theme: 'dusk', music: 'dusk', minLevel: 4, west: 'greenwood', east: 'emberwood',
    chunks: [start(), flat(12), hill(), isles(), tower(), spikes(), pit(4), deck(), isles(), hill(), flat(26), finish()],
    mobs: [['shade', 9], ['night', 8]], bosses: [['duskmaw', 10]], npcs: [['wren', 11]],
  },
  emberwood: {
    name: 'Emberwood', theme: 'ember', music: 'dusk', minLevel: 8, west: 'duskfall', east: 'keep',
    chunks: [start(), hill(), spikes(), pit(4), tower(), hill(), isles(), deck(), spikes(), flat(10), pit(4), tower(), flat(26), finish()],
    mobs: [['ember', 9], ['wraith', 8]], bosses: [['magma', 12]],
  },
  keep: {
    name: "King's Hall", theme: 'royal', music: 'dusk', minLevel: 12, west: 'emberwood', east: 'crystal',
    chunks: [start(), flat(10), hill(), flat(26), pit(4), deck(), flat(44), finish()],
    mobs: [['guard', 6]], bosses: [['champion', 3], ['king', 6]],
  },
  crystal: {
    name: 'Crystal Caves', theme: 'crystal', music: 'dusk', minLevel: 16, west: 'keep', east: 'frostpeak',
    chunks: [start(), flat(12), tower(), pit(4), hill(), flat(28), spikes(), isles(), deck(), hill(), pit(3), flat(36), finish()],
    mobs: [['crystal', 9], ['gem', 8]], npcs: [['pella', 11]], bosses: [['shardback', 5], ['queen', 11]],
  },
  frostpeak: {
    name: 'Frostpeak', theme: 'frost', music: 'day', minLevel: 20, west: 'crystal', east: 'rift',
    chunks: [start(), flat(12), hill(), spikes(), deck(), flat(28), isles(), hill(), tower(), pit(4), spikes(), flat(36), finish()],
    mobs: [['frost', 9], ['ice', 8]], npcs: [['tor', 11]], bosses: [['warden', 5], ['blizzard', 11]],
  },
  rift: {
    name: 'The Shadow Rift', theme: 'rift', music: 'dusk', minLevel: 24, west: 'frostpeak', east: 'town',
    chunks: [start(), hill(), isles(), spikes(), flat(28), pit(4), tower(), isles(), hill(), spikes(), deck(), flat(44), finish()],
    mobs: [['void', 9], ['vshade', 8]], bosses: [['sentinel', 4], ['emperor', 11]],
  },
};
export const EVENT_ZONES = ['greenwood', 'duskfall', 'emberwood'];

export const NPCS = {
  rowan: { name: 'Elder Rowan', role: 'Quests', hello: 'Hollowbrook is small, but it stands. For now.', look: 'mage', colors: { h: '#e8e4da', H: '#bdb7aa', j: '#8a8478', r: '#d9d4c7', R: '#9a9488', t: '#6a4a8a', T: '#46305e' } },
  bram: { name: 'Smith Bram', role: 'Weapons and armor', hello: 'Good steel, fair price.', look: 'warrior', colors: { h: '#4a3a34', H: '#352825', j: '#241b1a', r: '#6b4632', R: '#3c2620', t: '#8a5f3c', T: '#5a3d2b' } },
  ivy: { name: 'Herbalist Ivy', role: 'Potions', hello: 'Drink it fast. Do not ask what is in it.', look: 'healer', colors: { h: '#d08a4a', H: '#a5652f', j: '#6e4020', r: '#5bb974', R: '#2f7a4a', t: '#e8d9a0', T: '#b5a27a' } },
  odette: { name: 'Clerk Odette', role: 'Guilds', hello: 'Every guild starts with a name and a fee.', look: 'healer', colors: { h: '#5a3a2e', H: '#432a22', j: '#2e1d19', r: '#e8b84a', R: '#a87a1f', t: '#2a4b77', T: '#1b3352' } },
  wren: { name: 'Scout Wren', role: 'Quests', hello: 'Keep your voice down.', look: 'mage', colors: { h: '#6f8fd0', H: '#4c68a8', j: '#2f4478', r: '#3a4a82', R: '#232f5a', t: '#4c5796', T: '#2a3670' } },
  pella: { name: 'Miner Pella', role: 'Quests and gear', hello: 'Mind your head. And your feet. And the walls.', look: 'warrior', colors: { h: '#c8553a', H: '#97392a', j: '#66241e', r: '#e0a04a', R: '#9a6424', t: '#3f7f94', T: '#28566a' } },
  tor: { name: 'Keeper Tor', role: 'Quests and gear', hello: 'Come in, close the door, keep the snow out.', look: 'mage', colors: { h: '#d8a060', H: '#a87840', j: '#6e4c28', r: '#e8f0f8', R: '#a3b8cc', t: '#8a3f3f', T: '#5e2830' } },
};

const surfaceRow = (level, col) => {
  for (let row = 0; row < level.rows; row++) if (level.isSolid(col, row)) return row;
  return -1;
};
export const groundY = (level, col) => surfaceRow(level, col) * TILE;

/** Evenly spread, level and safe places for monsters, away from both portals. */
function spawnColumns(level, count) {
  const good = [];
  for (let col = 16; col < level.cols - 14; col++) {
    const row = surfaceRow(level, col);
    if (row < 0) continue;
    let ok = true;
    for (let c = col - 2; c <= col + 2; c++) ok &&= surfaceRow(level, c) === row && level.at(c, row - 1) !== SPIKE;
    if (ok && level.at(col, row - 1) === EMPTY) good.push(col);
  }
  return Array.from({ length: count }, (_, i) => good[Math.floor(((i + 0.5) / count) * good.length)]);
}

const cache = {};
/** The parsed map of a zone, with its portals, people and monster homes. */
export function getZone(id) {
  if (cache[id]) return cache[id];
  const def = ZONES[id];
  const level = new Level(def);
  const portal = (x, to, at) => ({ x, y: groundY(level, Math.floor(x / TILE)), to, at });
  const portals = [];
  if (def.west) portals.push(portal(1.5 * TILE, def.west, 'exit'));
  if (def.east) portals.push(portal(level.exit.x + 5, def.east, 'start'));
  const total = def.mobs.reduce((sum, m) => sum + m[1], 0);
  const cols = spawnColumns(level, total);
  // Weaker kinds live nearer to the entrance.
  const homes = def.mobs.flatMap(([kind, n]) => Array(n).fill(kind)).map((kind, i) => ({ kind, x: cols[i] * TILE, y: groundY(level, cols[i]) }));
  for (const [kind, piece] of def.bosses ?? []) {
    const width = (chunk) => chunk.map.split('\n').at(-1).length;
    const col = def.chunks.slice(0, piece).reduce((sum, c) => sum + width(c), 0) + Math.floor(width(def.chunks[piece]) / 2) - 2;
    homes.push({ kind, x: col * TILE, y: groundY(level, col) });
  }
  const npcs = (def.npcs ?? []).map(([key, col]) => ({ id: key, x: col * TILE, y: groundY(level, col) }));
  return (cache[id] = {
    id, def, level, portals, homes, npcs,
    start: { x: level.start.x, y: level.start.y },
    exit: { x: level.exit.x - 36, y: groundY(level, Math.floor((level.exit.x - 36) / TILE)) - 16 },
  });
}
