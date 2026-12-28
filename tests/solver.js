// Finds a route through a level by simulating the real World with real inputs.
// Used to prove that every level can be finished without taking damage.
const ACTIONS = [
  { left: false, right: true, jump: true },
  { left: false, right: true, jump: false },
  { left: false, right: false, jump: false },
  { left: false, right: false, jump: true },
  { left: true, right: false, jump: false },
  { left: true, right: false, jump: true },
];
export const HOLD_FRAMES = 6;
export const DT = 1 / 60;

const save = (w) => ({
  time: w.time, score: w.score, coinCount: w.coinCount, status: w.status,
  spawnX: w.spawnX, spawnY: w.spawnY, checkpoint: w.checkpoint,
  player: { ...w.player },
  enemies: w.enemies.map((e) => ({ ...e })),
  coins: w.coins.map((c) => ({ ...c })),
  platforms: w.platforms.map((p) => ({ ...p })),
});

const load = (w, s) => {
  for (const key of Object.keys(s)) {
    const value = s[key];
    if (Array.isArray(value)) value.forEach((v, i) => Object.assign(w[key][i], v));
    else if (key === 'player') Object.assign(w.player, value);
    else w[key] = value;
  }
};

/** Beam search. Returns a list of actions, each held for HOLD_FRAMES frames. */
export function solve(world, { beam = 80, maxTurns = 900 } = {}) {
  let frontier = [{ state: save(world), path: null }];
  const seen = new Set();
  let best = 0;
  for (let turn = 0; turn < maxTurns; turn++) {
    const next = [];
    for (const node of frontier) {
      for (const action of ACTIONS) {
        load(world, node.state);
        const hp = world.player.hp;
        for (let f = 0; f < HOLD_FRAMES; f++) world.update(DT, action);
        const p = world.player;
        const path = { action, prev: node.path };
        if (world.status === 'complete' || p.state === 'exiting') {
          const out = [];
          for (let n = path; n; n = n.prev) out.push(n.action);
          return { path: out.reverse(), best: world.level.exit.x };
        }
        if (p.hp < hp || p.state !== 'alive') continue;
        const key = `${p.x >> 2},${p.y >> 2},${Math.round(p.vy / 60)},${Math.round(p.vx / 60)},${p.jumpWasDown},${Math.floor(world.time * 2) % 40}`;
        if (seen.has(key)) continue;
        seen.add(key);
        best = Math.max(best, p.x);
        next.push({ state: save(world), path, rank: p.x - p.y * 0.35 });
      }
    }
    next.sort((a, b) => b.rank - a.rank);
    // Keep the leaders plus a spread of the rest, to escape dead ends.
    frontier = next.slice(0, beam);
    for (let i = beam; i < next.length && frontier.length < beam * 1.5; i += 7) frontier.push(next[i]);
    if (!frontier.length) break;
  }
  return { path: null, best };
}
