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

export const ZONES = {
  town: {
    name: 'Hollowbrook', theme: 'day', music: 'day', minLevel: 1, safe: true, east: 'greenwood',
    chunks: [start(), flat(52), finish()], mobs: [],
    npcs: [['rowan', 14], ['bram', 26], ['ivy', 38], ['odette', 50]], houses: [18, 30, 42, 54],
  },
  greenwood: {
    name: 'The Greenwood', theme: 'day', music: 'day', minLevel: 1, west: 'town', east: 'duskfall',
    chunks: [start(), flat(10), deck(), pit(3), flat(10), hill(), spikes(), tower(), pit(4), deck(), hill(), flat(10), finish()],
    mobs: [['slime', 9], ['moss', 7]],
  },
  duskfall: {
    name: 'Duskfall Hollow', theme: 'dusk', music: 'dusk', minLevel: 4, west: 'greenwood', east: 'emberwood',
    chunks: [start(), flat(12), hill(), isles(), tower(), spikes(), pit(4), deck(), isles(), hill(), flat(12), finish()],
    mobs: [['shade', 9], ['night', 8]], npcs: [['wren', 11]],
  },
  emberwood: {
    name: 'Emberwood', theme: 'ember', music: 'dusk', minLevel: 8, west: 'duskfall', east: 'keep',
    chunks: [start(), hill(), spikes(), pit(4), tower(), hill(), isles(), deck(), spikes(), flat(10), pit(4), tower(), finish()],
    mobs: [['ember', 9], ['wraith', 8]],
  },
  keep: {
    name: "King's Hall", theme: 'royal', music: 'dusk', minLevel: 12, west: 'emberwood', east: 'town',
    chunks: [start(), flat(10), hill(), pit(4), deck(), flat(44), finish()],
    mobs: [['guard', 5]], boss: ['king', 80],
  },
};
export const EVENT_ZONES = ['greenwood', 'duskfall', 'emberwood'];

export const NPCS = {
  rowan: { name: 'Elder Rowan', role: 'Quests', hello: 'Hollowbrook is small, but it stands. For now.', colors: { r: '#d9d4c7', R: '#9a9488', t: '#6a4a8a', T: '#46305e' } },
  bram: { name: 'Smith Bram', role: 'Weapons and armor', hello: 'Good steel, fair price.', colors: { r: '#6b4632', R: '#3c2620', t: '#8a5f3c', T: '#5a3d2b' } },
  ivy: { name: 'Herbalist Ivy', role: 'Potions', hello: 'Drink it fast. Do not ask what is in it.', colors: { r: '#5bb974', R: '#2f7a4a', t: '#e8d9a0', T: '#b5a27a' } },
  odette: { name: 'Clerk Odette', role: 'Guilds', hello: 'Every guild starts with a name and a fee.', colors: { r: '#e8b84a', R: '#a87a1f', t: '#2a4b77', T: '#1b3352' } },
  wren: { name: 'Scout Wren', role: 'Quests', hello: 'Keep your voice down.', colors: { r: '#3a4a82', R: '#232f5a', t: '#4c5796', T: '#2a3670' } },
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
  if (def.boss) homes.push({ kind: def.boss[0], x: def.boss[1] * TILE, y: groundY(level, def.boss[1]) });
  const npcs = (def.npcs ?? []).map(([key, col]) => ({ id: key, x: col * TILE, y: groundY(level, col) }));
  return (cache[id] = {
    id, def, level, portals, homes, npcs,
    start: { x: level.start.x, y: level.start.y },
    exit: { x: level.exit.x - 36, y: groundY(level, Math.floor((level.exit.x - 36) / TILE)) - 16 },
  });
}
