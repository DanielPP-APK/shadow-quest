// Every sound of the game, as recipes for Synth.js. A name is 'group' or 'group.part'; each recipe has a number of
// versions, so that nothing often heard is the same twice. The last number, in decibels, is how loud it is.
import { Clip, hit, swell } from './Synth.js';

const STEEL = [1, 2.76, 5.4, 8.93, 11.3];
const BONE = [1, 2.3, 3.9, 6.1];
const GLASS = [1, 1.51, 2.42, 3.37, 4.91];
const BELL = [0.5, 1, 1.19, 1.5, 2, 2.74, 3.76, 5.1];
const BLOCK = [1, 1.7, 2.6];
const pick = (list, v) => list[v % list.length];

/** Many small sounds spread over a time, thinning out towards the end. */
function scatter(c, count, from, to, draw) {
  for (let i = 0; i < count; i++) draw(from + (to - from) * c.rnd() ** 1.4, 0.4 + c.rnd() * 0.6, i);
  return c;
}
const thud = (c, f, len, gain, at = 0) => c.tone({ at, len, f: [[0, f * 2.4], [0.12, f], [1, f * 0.6]], gain: hit(gain, 0.005) });

// --- The hero, weapons and hits -------------------------------------------------
const HERO = {
  'step.earth': [4, (c, v) => { thud(c, 78 + v * 6, 0.09, 0.8); scatter(c, 5, 0.005, 0.09, (at, g) => c.noise({ at, len: 0.03, f: 1500 + c.rnd() * 1800, q: 1.4, gain: hit(g * 0.7) })); return c.done(-33); }, 0.16],
  'step.stone': [4, (c, v) => { c.struck({ f: 210 + v * 17, parts: BLOCK, ring: 0.05, gain: 1 }).noise({ len: 0.035, f: 2300 + v * 200, q: 1.5, gain: hit(0.6) }).noise({ at: 0.05, len: 0.05, f: 3200, q: 1, gain: hit(0.16) }); return c.room({ wet: 0.4, time: 0.5 }).done(-33); }, 0.5],
  'step.snow': [4, (c, v) => { scatter(c, 14, 0, 0.12, (at, g) => c.noise({ at, len: 0.025, f: 1100 + c.rnd() * 2600, q: 2.2, gain: hit(g) })); return thud(c, 70 + v * 4, 0.08, 0.5).done(-33); }, 0.18],
  'step.ash': [4, (c, v) => { c.noise({ len: 0.11, f: [[0, 1900], [1, 700]], q: 0.7, gain: swell(0.6, 0.25) }).noise({ len: 0.14, f: 2600, q: 1, grain: 0.012, gain: hit(0.9) }); return thud(c, 66 + v * 5, 0.09, 0.7).done(-34); }, 0.18],
  clink: [3, (c, v) => { scatter(c, 3, 0, 0.06, (at, g) => c.struck({ at, f: 1150 + v * 140 + c.rnd() * 300, parts: STEEL, ring: 0.09, gain: g * 0.4 })); return c.noise({ len: 0.06, f: 900, gain: hit(0.4) }).done(-37); }, 0.2],
  jump: [3, (c, v) => c.noise({ len: 0.2, f: [[0, 500], [0.5, 1300 + v * 120], [1, 700]], q: 0.9, gain: swell(0.8, 0.3) }).noise({ len: 0.05, f: 1800, gain: hit(0.4) }).done(-31), 0.24],
  land: [3, (c, v) => { thud(c, 62 + v * 5, 0.16, 1); return c.noise({ len: 0.13, f: [[0, 1300], [1, 400]], gain: hit(0.7) }).done(-28); }, 0.22],
  'swing.blade': [4, (c, v) => c.noise({ len: 0.24, f: [[0, 700], [0.4, 3300 + v * 350], [1, 900]], q: 1.6, gain: swell(1, 0.4) }).noise({ len: 0.2, f: [[0, 260], [0.5, 700], [1, 220]], q: 0.8, gain: swell(0.8, 0.45) }).struck({ at: 0.04, f: 1700 + v * 130, parts: [1, 1.5, 2.76], ring: 0.22, gain: 0.05 }).done(-25), 0.3],
  'swing.heavy': [4, (c, v) => c.noise({ len: 0.36, f: [[0, 220], [0.45, 1500 + v * 130], [1, 260]], q: 1.1, gain: swell(1, 0.45) }).noise({ len: 0.36, f: [[0, 90], [0.5, 330], [1, 80]], q: 0.9, gain: swell(1.6, 0.5) }).tone({ len: 0.34, f: [[0, 52], [0.5, 92], [1, 44]], gain: swell(0.5, 0.5) }).done(-23), 0.4],
  'hit.flesh': [4, (c, v) => { thud(c, 72 + v * 7, 0.16, 1.1); c.noise({ len: 0.09, f: [[0, 1500 + v * 200], [1, 420]], q: 0.9, gain: hit(1.2) }); scatter(c, 5, 0.02, 0.15, (at, g) => c.noise({ at, len: 0.03, f: [[0, 700 + c.rnd() * 900], [1, 350]], q: 4, gain: swell(g, 0.3) })); return c.done(-21); }, 0.24],
  'hit.bone': [4, (c, v) => { scatter(c, 4, 0, 0.06, (at, g) => c.struck({ at, f: 330 + v * 40 + c.rnd() * 260, parts: BONE, ring: 0.075, gain: g * 0.7 })); thud(c, 90, 0.11, 0.8); return c.noise({ len: 0.05, f: 2600, gain: hit(0.8) }).done(-21); }, 0.22],
  'hit.armor': [4, (c, v) => { c.struck({ f: 340 + v * 47, parts: STEEL, ring: 0.42, gain: 0.55 }).struck({ f: 517 + v * 31, parts: STEEL, ring: 0.26, gain: 0.35 }).noise({ len: 0.04, f: 3600, gain: hit(1) }); return thud(c, 80, 0.13, 0.9).room({ wet: 0.25, time: 0.5 }).done(-22); }, 0.6],
  'hit.crystal': [4, (c, v) => { scatter(c, 6, 0, 0.12, (at, g) => c.struck({ at, f: 900 + v * 90 + c.rnd() * 900, parts: GLASS, ring: 0.2, gain: g * 0.3 })); thud(c, 96, 0.1, 0.8); return c.noise({ len: 0.05, f: 4200, gain: hit(0.7) }).room({ wet: 0.3, time: 0.6 }).done(-23); }, 0.55],
  'hit.spirit': [3, (c, v) => { c.noise({ len: 0.34, f: [[0, 2400], [0.3, 900 + v * 150], [1, 260]], q: 3, gain: hit(1.3, 0.02) }).tone({ len: 0.3, f: [[0, 340 + v * 30], [1, 120]], fm: [1.41, 0.3], gain: hit(0.4) }); return thud(c, 70, 0.12, 0.7).room({ wet: 0.4, time: 0.7 }).done(-22); }, 0.8],
  crit: [2, (c, v) => { thud(c, 46, 0.4, 1.4); c.struck({ f: 210 + v * 30, parts: STEEL, ring: 0.6, gain: 0.35 }).noise({ len: 0.16, f: [[0, 3000], [1, 300]], gain: hit(1) }); return c.room({ wet: 0.35, time: 0.9 }).done(-18); }, 1.1],
  hurt: [3, (c, v) => { thud(c, 58 + v * 5, 0.3, 1.3); c.noise({ len: 0.14, f: [[0, 1300], [1, 260]], gain: hit(1.2) }).throat({ at: 0.02, len: 0.26, f: [[0, 150 - v * 9], [1, 92]], mouth: [[[[0, 620], [1, 400]], 5, 1], [1150, 7, 0.5]], rough: [34, 0.3], breath: 0.45, gain: hit(0.4, 0.08) }); return c.done(-20); }, 0.4],
  stomp: [3, (c, v) => { thud(c, 54 + v * 4, 0.24, 1.4); scatter(c, 6, 0, 0.14, (at, g) => c.struck({ at, f: 260 + c.rnd() * 300, parts: BONE, ring: 0.06, gain: g * 0.5 })); return c.noise({ len: 0.16, f: [[0, 900], [1, 240]], gain: hit(1.2) }).done(-20); }, 0.3],
  coin: [3, (c, v) => { for (const [at, k] of [[0, 1], [0.055, 1.26], [0.13, 0.94]]) c.struck({ at, f: (1480 + v * 90) * k, parts: [1, 1.48, 2.7, 3.9], ring: 0.24, gain: at ? 0.22 : 0.3 }); return c.done(-29); }, 0.42],
  drink: [2, (c, v) => { for (let i = 0; i < 3; i++) c.tone({ at: 0.08 + i * 0.14, len: 0.09, f: [[0, 250 + v * 20 + i * 25], [1, 540]], gain: swell(0.6, 0.4) }).noise({ at: 0.08 + i * 0.14, len: 0.08, f: 700, q: 3, gain: hit(0.6) }); return c.struck({ f: 1900, parts: GLASS, ring: 0.12, gain: 0.2 }).done(-27); }, 0.6],
  heart: [1, (c) => { thud(c, 50, 0.2, 1); thud(c, 44, 0.24, 0.7, 0.21); return c.noise({ len: 0.4, f: 130, gain: hit(0.5) }).done(-27); }, 0.5],
  die: [1, (c) => { thud(c, 42, 0.7, 1.4); for (const [at, f] of [[0.1, 110], [0.55, 103.8], [1.05, 82.4]]) c.struck({ at, f, parts: BELL, ring: 2.2, gain: 0.3 }); return c.throat({ at: 0.15, len: 1.9, f: [[0, 131], [1, 98]], mouth: [[480, 4, 1], [820, 5, 0.5]], rough: [5, 0.2], breath: 0.4, gain: swell(0.35, 0.3) }).room({ wet: 0.5, time: 2 }).done(-19); }, 3.2],
  respawn: [1, (c) => c.noise({ len: 1, f: [[0, 200], [0.8, 2200], [1, 1400]], q: 2, gain: swell(1, 0.8) }).struck({ at: 0.75, f: 220, parts: BELL, ring: 1.2, gain: 0.3 }).room({ wet: 0.5, time: 1.2 }).done(-25), 2.2],
};

// --- Skills. Those ready again at once have more versions. ----------------------
const MAGIC = {
  'skill.cleave': [2, (c, v) => { for (const at of [0, 0.13, 0.26]) c.noise({ at, len: 0.3, f: [[0, 300], [0.5, 2100 - at * 2000 + v * 150], [1, 260]], q: 1.3, gain: swell(1, 0.45) }); thud(c, 55, 0.5, 0.9, 0.12); return c.struck({ at: 0.1, f: 290, parts: STEEL, ring: 0.5, gain: 0.16 }).room({ wet: 0.2, time: 0.6 }).done(-19); }, 0.9],
  'skill.wall': [1, (c) => { for (const [at, f] of [[0, 196], [0.09, 147]]) c.struck({ at, f, parts: STEEL, ring: 0.9, gain: 0.5 }); thud(c, 60, 0.3, 1.2); return c.noise({ len: 0.08, f: 1800, gain: hit(1) }).throat({ at: 0.1, len: 0.9, f: 98, mouth: [[420, 5, 1], [900, 6, 0.4]], rough: [6, 0.2], gain: swell(0.25, 0.3) }).room({ wet: 0.4, time: 1 }).done(-20); }, 1.7],
  'skill.quake': [1, (c) => { thud(c, 38, 1.1, 1.8); c.noise({ len: 1.1, f: [[0, 700], [0.2, 260], [1, 90]], type: 'low', gain: hit(2.4, 0.01) }); scatter(c, 22, 0.03, 0.9, (at, g) => c.struck({ at, f: 130 + c.rnd() * 340, parts: BLOCK, ring: 0.08, gain: g * 0.6 })); return c.room({ wet: 0.35, time: 1.1 }).done(-16); }, 1.8],
  'skill.spark': [4, (c, v) => c.tone({ len: 0.26, f: [[0, 620 + v * 40], [0.3, 210], [1, 120]], fm: [2.41, 0.5], gain: hit(0.7) }).noise({ len: 0.24, f: 3400, q: 1.2, grain: 0.05, gain: hit(1) }).noise({ len: 0.26, f: [[0, 400], [1, 1500]], q: 2.5, gain: swell(0.6, 0.3) }).room({ wet: 0.3, time: 0.6 }).done(-25), 0.7],
  'skill.fire': [2, (c, v) => { c.noise({ len: 0.8, f: [[0, 300], [0.2, 1100 + v * 120], [1, 240]], q: 0.7, gain: hit(1.8, 0.08) }).noise({ len: 0.8, f: 2700, grain: 0.02, gain: hit(1, 0.1) }); return c.throat({ len: 0.5, f: [[0, 70], [1, 48]], mouth: [[380, 3, 1]], rough: [24, 0.6], breath: 0.5, gain: swell(0.5, 0.2) }).room({ wet: 0.25, time: 0.6 }).done(-20); }, 1.1],
  'skill.frost': [2, (c, v) => { c.noise({ len: 0.9, f: [[0, 5200], [1, 1300]], q: 1.4, gain: swell(0.6, 0.12) }); scatter(c, 16, 0, 0.7, (at, g) => c.struck({ at, f: 1300 + v * 70 + c.rnd() * 1900, parts: GLASS, ring: 0.24, gain: g * 0.22 })); return thud(c, 64, 0.3, 0.8).room({ wet: 0.5, time: 1.2 }).done(-22); }, 1.8],
  'skill.meteor': [1, (c) => c.noise({ len: 0.7, f: [[0, 2600], [1, 320]], q: 1.8, gain: [[0, 0], [0.7, 1], [1, 0.2]] }).tone({ len: 0.7, f: [[0, 520], [1, 80]], wave: 'saw', gain: swell(0.18, 0.7) }).noise({ len: 0.9, f: 240, type: 'low', gain: swell(1.4, 0.6) }).throat({ len: 0.8, f: [[0, 58], [1, 40]], mouth: [[300, 3, 1], [760, 4, 0.4]], rough: [19, 0.6], gain: swell(0.4, 0.6) }).room({ wet: 0.4, time: 1.2 }).done(-19), 1.9],
  'skill.light': [4, (c, v) => c.struck({ f: 587 * pick([1, 1.122, 0.891, 1], v), parts: BELL, ring: 0.5, gain: 0.3 }).throat({ len: 0.4, f: 294, mouth: [[640, 6, 1], [1080, 7, 0.7], [2600, 8, 0.2]], rough: [6, 0.1], breath: 0.35, gain: swell(0.25, 0.2) }).noise({ len: 0.2, f: [[0, 900], [1, 3800]], q: 1.6, gain: swell(0.5, 0.4) }).room({ wet: 0.4, time: 0.9 }).done(-26), 1.1],
  'skill.mend': [1, (c) => { for (const [i, f] of [220, 261.6, 329.6].entries()) c.throat({ at: i * 0.07, len: 1.1, f, mouth: [[560, 5, 1], [980, 6, 0.6], [2500, 8, 0.15]], rough: [5, 0.12], breath: 0.3, drive: 1, shake: 0.01, gain: swell(0.4, 0.35) }); return c.struck({ f: 659, parts: BELL, ring: 1, gain: 0.14 }).room({ wet: 0.6, time: 1.6 }).done(-24); }, 2.2],
  'skill.sanctify': [1, (c) => { c.struck({ f: 146.8, parts: BELL, ring: 1.8, gain: 0.8 }); thud(c, 48, 0.5, 1); return c.throat({ len: 1.2, f: 146.8, mouth: [[600, 5, 1], [1050, 6, 0.6]], rough: [5, 0.15], breath: 0.3, split: 0.4, gain: swell(0.35, 0.2) }).noise({ len: 0.7, f: [[0, 600], [0.4, 3000], [1, 800]], q: 1.2, gain: swell(0.7, 0.3) }).room({ wet: 0.5, time: 1.5 }).done(-20); }, 2.4],
  'skill.bless': [1, (c) => { for (const [i, f] of [146.8, 220, 293.7, 349.2].entries()) c.throat({ at: i * 0.1, len: 1.5, f, mouth: [[520, 5, 1], [920, 6, 0.6], [2500, 8, 0.12]], rough: [5, 0.1], breath: 0.25, drive: 1, shake: 0.01, gain: swell(0.4, 0.4) }); return c.struck({ f: 293.7, parts: BELL, ring: 1.6, gain: 0.25 }).room({ wet: 0.6, time: 1.9 }).done(-22); }, 2.8],
  blast: [2, (c, v) => { thud(c, 44 + v * 4, 0.7, 1.7); c.noise({ len: 0.8, f: [[0, 2400], [0.15, 700], [1, 130]], type: 'low', gain: hit(2.2, 0.01) }).noise({ len: 0.7, f: 2200, grain: 0.01, gain: hit(1) }); return c.room({ wet: 0.35, time: 1 }).done(-18); }, 1.4],
  buff: [1, (c) => c.struck({ f: 196, parts: BELL, ring: 0.8, gain: 0.4 }).noise({ len: 0.5, f: [[0, 500], [1, 2400]], q: 2, gain: swell(0.6, 0.5) }).room({ wet: 0.5, time: 1 }).done(-26), 1.4],
};

// --- Monsters --------------------------------------------------------------------
// How each one sounds: its pitch, how long it calls, its mouth, the rattle in it, the share of breath, and extras:
// wet gurgles, dry bone clicks, iron, embers, ice, a second throat, a scream on top.
const JAW = { hollow: [[380, 4, 1], [760, 6, 0.5], [2100, 7, 0.15]], open: [[620, 4, 1], [1080, 5, 0.7], [2500, 6, 0.25]], tight: [[900, 5, 0.8], [1900, 6, 0.8], [3300, 6, 0.4]], deep: [[240, 3, 1], [520, 4, 0.7], [1300, 5, 0.25]] };
const BEASTS = {
  slime: { f: 92, len: 0.9, jaw: 'hollow', rough: [13, 0.5], breath: 0.35, wet: 6 },
  moss: { f: 74, len: 1.1, jaw: 'open', rough: [9, 0.45], breath: 0.4, wet: 3 },
  shade: { f: 118, len: 1, jaw: 'tight', rough: [5, 0.6], breath: 0.94, ghost: true },
  night: { f: 760, len: 0.45, jaw: 'tight', rough: [46, 0.7], breath: 0.3, scream: 1 },
  ember: { f: 96, len: 0.75, jaw: 'open', rough: [31, 0.75], breath: 0.3, embers: true },
  wraith: { f: 210, len: 1, jaw: 'open', rough: [38, 0.6], breath: 0.6, embers: true, ghost: true },
  guard: { f: 62, len: 0.7, jaw: 'hollow', rough: [17, 0.5], breath: 0.4, iron: 3, bones: 4 },
  crystal: { f: 180, len: 0.6, jaw: 'tight', rough: [52, 0.9], breath: 0.8, bones: 11 },
  gem: { f: 128, len: 0.8, jaw: 'hollow', rough: [21, 0.7], breath: 0.2, wet: 7, split: 0.8 },
  frost: { f: 66, len: 1.1, jaw: 'open', rough: [25, 0.65], breath: 0.3, split: 0.5 },
  ice: { f: 330, len: 1.2, jaw: 'open', rough: [7, 0.4], breath: 0.7, ice: true, ghost: true },
  void: { f: 58, len: 1, jaw: 'open', rough: [15, 0.8], breath: 0.25, wet: 9, split: 0.9 },
  vshade: { f: 54, len: 1.1, jaw: 'deep', rough: [27, 0.7], breath: 0.3, split: 1, scream: 0.25 },
  mosshorn: { f: 58, len: 1.8, jaw: 'open', rough: [12, 0.6], breath: 0.35, split: 0.7, bones: 6 },
  duskmaw: { f: 52, len: 1.7, jaw: 'open', rough: [29, 0.8], breath: 0.3, split: 0.8 },
  magma: { f: 42, len: 1.8, jaw: 'deep', rough: [18, 0.75], breath: 0.4, split: 1, embers: true },
  champion: { f: 48, len: 1.5, jaw: 'hollow', rough: [11, 0.6], breath: 0.5, split: 0.6, iron: 5 },
  king: { f: 46, len: 2, jaw: 'hollow', rough: [8, 0.5], breath: 0.4, split: 1, bones: 9, choir: true },
  shardback: { f: 44, len: 1.8, jaw: 'open', rough: [20, 0.7], breath: 0.3, split: 0.8, ice: true },
  queen: { f: 230, len: 1.8, jaw: 'open', rough: [33, 0.6], breath: 0.4, split: 1, scream: 0.6, bones: 14 },
  warden: { f: 40, len: 1.9, jaw: 'hollow', rough: [9, 0.6], breath: 0.5, split: 0.8, iron: 4, ice: true },
  blizzard: { f: 50, len: 2.2, jaw: 'open', rough: [22, 0.7], breath: 0.45, split: 1, ice: true, scream: 0.3 },
  sentinel: { f: 87, len: 1.9, jaw: 'hollow', rough: [6, 0.5], breath: 0.6, split: 0.9, ghost: true, choir: true },
  emperor: { f: 36, len: 2.4, jaw: 'deep', rough: [16, 0.75], breath: 0.3, split: 1, choir: true, scream: 0.35 },
  golden: { f: 70, len: 1.3, jaw: 'hollow', rough: [14, 0.7], breath: 0.3, split: 0.6, coins: 9, bones: 5 },
};
const BOSSES = new Set(['mosshorn', 'duskmaw', 'magma', 'champion', 'king', 'shardback', 'queen', 'warden', 'blizzard', 'sentinel', 'emperor', 'golden']);

/** part: call (it is near), hurt (short and sharp) or die (long and falling). */
function beast(c, kind, part, v) {
  const b = BEASTS[kind];
  const boss = BOSSES.has(kind);
  const len = b.len * { call: 1, hurt: 0.4, die: 1.35 }[part];
  const f = b.f * (1 + (v - 0.5) * 0.12) * (part === 'hurt' ? 1.35 : 1);
  const line = { call: pick([[[0, 0.85], [0.3, 1.18], [1, 0.8]], [[0, 1], [0.25, 0.9], [0.6, 1.25], [1, 0.75]]], v), hurt: [[0, 1.3], [1, 0.8]], die: [[0, 1.25], [0.2, 1.4], [1, 0.45]] }[part];
  const open = { call: [[0, 0.75], [0.4, 1.2], [1, 0.7]], hurt: [[0, 1.25], [1, 0.8]], die: [[0, 1.3], [1, 0.55]] }[part];
  const gain = part === 'hurt' ? hit(0.9, 0.04) : part === 'die' ? [[0, 0], [0.04, 1], [0.5, 0.7], [1, 0]] : swell(0.9, 0.3);
  const move = (points, k) => points.map(([x, y]) => [x, y * k]);
  c.throat({ len, f: move(line, f), mouth: JAW[b.jaw].map(([hz, q, g]) => [move(open, hz), q, g]), rough: b.rough, breath: b.breath, split: b.split ?? 0, drive: 2.6, shake: 0.06, gain });
  if (b.scream) c.tone({ at: len * 0.04, len: len * 0.8, f: move(line, Math.max(620, f * 4.1)), wave: 'saw', bend: [37, 0.09], fm: [1.37, 0.25], gain: move(swell(1, 0.25), 0.22 * b.scream) }).noise({ len: len * 0.8, f: move(line, 2600), q: 3, gain: move(swell(1, 0.25), 0.7 * b.scream) });
  if (b.ghost) c.noise({ len, f: [[0, 700], [0.5, 1500], [1, 500]], q: 7, gain: swell(1.8, 0.45) }).tone({ len, f: move(line, 311), bend: [5.3, 0.03], gain: swell(0.12, 0.5) });
  if (b.choir) for (const k of [1, 1.06, 1.5]) c.throat({ len: len * 1.05, f: 110 * k, mouth: [[460, 5, 1], [860, 6, 0.5]], rough: [4, 0.2], breath: 0.4, drive: 1, gain: swell(0.16, 0.5) });
  if (b.wet) scatter(c, Math.ceil(b.wet * len), 0.02, len * 0.9, (at, g) => c.tone({ at, len: 0.07, f: [[0, 170 + c.rnd() * 160], [1, 420 + c.rnd() * 300]], gain: swell(g * 0.4, 0.5) }).noise({ at, len: 0.06, f: 600 + c.rnd() * 500, q: 5, gain: swell(g * 0.9, 0.4) }));
  if (b.bones) scatter(c, Math.ceil(b.bones * (part === 'die' ? 2 : 1)), 0, len * 0.9, (at, g) => c.struck({ at, f: 420 + c.rnd() * 900, parts: BONE, ring: 0.05, gain: g * 0.35 }));
  if (b.iron) scatter(c, b.iron, 0, len * 0.7, (at, g) => c.struck({ at, f: 260 + c.rnd() * 260, parts: STEEL, ring: 0.3, gain: g * 0.22 }));
  if (b.coins) scatter(c, b.coins, 0, len, (at, g) => c.struck({ at, f: 1300 + c.rnd() * 900, parts: [1, 1.48, 2.7], ring: 0.15, gain: g * 0.18 }));
  if (b.embers) c.noise({ len, f: 2400, grain: 0.012, gain: swell(1.1, 0.4) });
  if (b.ice) scatter(c, 7, 0, len * 0.8, (at, g) => c.struck({ at, f: 1500 + c.rnd() * 1500, parts: GLASS, ring: 0.18, gain: g * 0.12 }));
  if (boss) thud(c, 38, len * 0.8, part === 'hurt' ? 0.5 : 1);
  c.room({ wet: boss ? 0.5 : 0.28, time: boss ? 1.7 : 0.7 });
  return c.done((boss ? { call: -19, hurt: -23, die: -16 } : { call: -27, hurt: -26, die: -23 })[part]);
}
const VOICES = {};
for (const [kind, b] of Object.entries(BEASTS)) {
  const tail = BOSSES.has(kind) ? 1.5 : 0.5;
  VOICES[`${kind}.call`] = [2, (c, v) => beast(c, kind, 'call', v), b.len + tail];
  VOICES[`${kind}.hurt`] = [2, (c, v) => beast(c, kind, 'hurt', v), b.len * 0.4 + tail * 0.6];
  VOICES[`${kind}.die`] = [1, (c, v) => beast(c, kind, 'die', v), b.len * 1.35 + tail];
}

// How monsters move over the ground.
const MOVES = {
  'move.drag': [3, (c, v) => { c.noise({ len: 0.34, f: [[0, 500], [0.5, 1000 + v * 130], [1, 400]], q: 1.2, gain: swell(0.8, 0.5) }); scatter(c, 3, 0, 0.3, (at, g) => c.noise({ at, len: 0.05, f: 600, q: 5, gain: swell(g, 0.4) })); return c.done(-36); }, 0.4],
  'move.foot': [3, (c, v) => { thud(c, 60 + v * 6, 0.14, 1); return c.noise({ at: 0.02, len: 0.14, f: 800, gain: swell(0.4, 0.2) }).done(-35); }, 0.2],
  'move.claw': [3, (c, v) => { thud(c, 74 + v * 5, 0.08, 0.7); scatter(c, 3, 0, 0.05, (at, g) => c.noise({ at, len: 0.015, f: 2700, q: 2, gain: hit(g) })); return c.done(-35); }, 0.16],
  'move.wing': [3, (c, v) => c.noise({ len: 0.24, f: [[0, 260], [0.4, 760 + v * 80], [1, 220]], q: 0.9, gain: swell(1, 0.35) }).noise({ at: 0.05, len: 0.1, f: 1900, q: 1, gain: swell(0.25, 0.3) }).done(-33), 0.28],
  'move.skitter': [3, (c) => { scatter(c, 9, 0, 0.24, (at, g) => c.struck({ at, f: 900 + c.rnd() * 900, parts: BONE, ring: 0.025, gain: g * 0.5 })); return c.done(-35); }, 0.3],
  'move.iron': [3, (c, v) => { thud(c, 58, 0.14, 1); return c.struck({ at: 0.015, f: 380 + v * 60, parts: STEEL, ring: 0.16, gain: 0.25 }).noise({ at: 0.03, len: 0.1, f: 1500, gain: hit(0.4) }).done(-33); }, 0.24],
  'move.ghost': [3, (c, v) => c.noise({ len: 0.7, f: [[0, 420], [0.5, 900 + v * 120], [1, 380]], q: 5, gain: swell(1, 0.5) }).done(-36), 0.72],
  'move.giant': [3, (c, v) => { thud(c, 36 + v * 3, 0.5, 1.6); scatter(c, 7, 0.02, 0.3, (at, g) => c.struck({ at, f: 140 + c.rnd() * 200, parts: BLOCK, ring: 0.05, gain: g * 0.3 })); return c.noise({ len: 0.3, f: 260, type: 'low', gain: hit(1.4) }).room({ wet: 0.3, time: 0.8 }).done(-25); }, 1],
};

// --- The world: places, bosses, menus --------------------------------------------
const WORLD = {
  slam: [2, (c, v) => { thud(c, 34 + v * 3, 1.2, 2); c.noise({ len: 1, f: [[0, 1700], [0.12, 420], [1, 80]], type: 'low', gain: hit(2.6, 0.008) }); scatter(c, 18, 0.02, 0.8, (at, g) => c.struck({ at, f: 120 + c.rnd() * 300, parts: BLOCK, ring: 0.09, gain: g * 0.6 })); return c.room({ wet: 0.45, time: 1.4 }).done(-15); }, 2.2],
  windup: [2, (c, v) => c.throat({ len: 0.8, f: [[0, 38 + v * 4], [1, 74]], mouth: [[[[0, 240], [1, 560]], 4, 1], [[[0, 600], [1, 1200]], 5, 0.5]], rough: [23, 0.7], breath: 0.4, split: 0.8, gain: [[0, 0], [0.85, 1], [1, 0]] }).noise({ len: 0.8, f: [[0, 180], [1, 1900]], q: 1.8, gain: [[0, 0], [0.9, 0.8], [1, 0]] }).room({ wet: 0.35, time: 0.8 }).done(-21), 1.2],
  bossnear: [1, (c) => { thud(c, 40, 1.4, 1.6); for (const f of [55, 58.3, 82.4]) c.tone({ len: 2.4, f, wave: 'saw', bend: [4, 0.006], gain: swell(0.3, 0.25) }); return c.struck({ f: 98, parts: BELL, ring: 2.4, gain: 0.5 }).noise({ len: 2, f: [[0, 240], [0.4, 700], [1, 160]], q: 1, gain: swell(1, 0.3) }).room({ wet: 0.5, time: 2 }).done(-19); }, 3.4],
  bossdead: [1, (c) => { thud(c, 36, 1.6, 1.8); for (const [at, f] of [[0.1, 73.4], [0.8, 110], [1.5, 146.8]]) c.struck({ at, f, parts: BELL, ring: 2.6, gain: 0.5 }); for (const f of [146.8, 220, 293.7]) c.throat({ at: 0.7, len: 2.6, f, mouth: [[560, 5, 1], [960, 6, 0.6]], rough: [5, 0.12], breath: 0.3, drive: 1, gain: swell(0.3, 0.45) }); return c.room({ wet: 0.5, time: 2.2 }).done(-19); }, 4.4],
  portal: [1, (c) => c.noise({ len: 1.4, f: [[0, 160], [0.5, 1500], [1, 240]], q: 3, gain: swell(1.4, 0.5) }).throat({ len: 1.5, f: [[0, 62], [0.5, 104], [1, 55]], mouth: [[340, 4, 1], [780, 6, 0.5], [2200, 8, 0.2]], rough: [7, 0.5], breath: 0.6, split: 0.7, gain: swell(0.5, 0.5) }).tone({ len: 1.4, f: [[0, 220], [0.5, 415], [1, 208]], fm: [1.41, 0.35], gain: swell(0.12, 0.5) }).room({ wet: 0.5, time: 1.5 }).done(-24), 2.4],
  crumble: [2, (c) => { scatter(c, 20, 0, 0.6, (at, g) => c.struck({ at, f: 170 + c.rnd() * 420, parts: BLOCK, ring: 0.05, gain: g * 0.7 })); return c.noise({ len: 0.6, f: 700, gain: hit(0.7) }).done(-26); }, 0.8],
  level: [1, (c) => { thud(c, 48, 0.8, 1.2); for (const [at, f] of [[0, 146.8], [0.16, 220], [0.32, 293.7], [0.5, 440]]) c.struck({ at, f, parts: BELL, ring: 1.8, gain: 0.35 }); for (const f of [146.8, 220, 370]) c.throat({ at: 0.3, len: 1.8, f, mouth: [[640, 5, 1], [1060, 6, 0.7], [2600, 8, 0.15]], rough: [5, 0.1], breath: 0.25, drive: 1, gain: swell(0.35, 0.35) }); return c.room({ wet: 0.5, time: 1.8 }).done(-21); }, 3.2],
  quest: [1, (c) => { for (const [at, f] of [[0, 220], [0.2, 261.6], [0.4, 329.6]]) c.struck({ at, f, parts: BELL, ring: 1.4, gain: 0.35 }).pluck({ at, f: f / 2, len: 1.2, gain: 0.5 }); return c.room({ wet: 0.45, time: 1.4 }).done(-24); }, 2.4],
  checkpoint: [1, (c) => c.noise({ len: 0.5, f: [[0, 400], [0.3, 1700], [1, 500]], gain: hit(1, 0.1) }).struck({ at: 0.06, f: 220, parts: BELL, ring: 1.3, gain: 0.35 }).room({ wet: 0.4, time: 1.1 }).done(-25), 1.8],
  select: [3, (c, v) => c.struck({ f: 270 + v * 22, parts: BLOCK, ring: 0.05, gain: 0.8 }).struck({ at: 0.012, f: 1250 + v * 60, parts: STEEL, ring: 0.06, gain: 0.12 }).noise({ len: 0.02, f: 2300, gain: hit(0.4) }).done(-31), 0.12],
  open: [2, (c, v) => { c.noise({ len: 0.2, f: [[0, 600], [0.5, 1700 + v * 200], [1, 800]], q: 0.8, gain: swell(0.7, 0.3) }); return thud(c, 90, 0.08, 0.6).struck({ at: 0.03, f: 700, parts: STEEL, ring: 0.07, gain: 0.1 }).done(-32); }, 0.26],
  equip: [2, (c, v) => { c.noise({ len: 0.22, f: 1100, gain: swell(0.6, 0.4) }); for (const at of [0.06, 0.16]) c.struck({ at, f: 430 + v * 40 + at * 900, parts: STEEL, ring: 0.2, gain: 0.3 }); return thud(c, 86, 0.1, 0.7, 0.05).done(-27); }, 0.5],
};
WORLD.victory = WORLD.bossdead;
WORLD.gameover = HERO.die;
WORLD.clear = WORLD.quest;
WORLD.heal = MAGIC.buff;

// --- Places: a bed that loops, and things heard far away now and then -------------
const wind = (c, len, low, high, vol) => c.noise({ len, f: [[0, low], [0.2, high], [0.45, low * 1.2], [0.7, high * 0.8], [1, low]], q: 1.6, gain: [[0, vol * 0.6], [0.25, vol], [0.5, vol * 0.5], [0.72, vol * 0.95], [1, vol * 0.6]] });
const drone = (c, len, notes, vol) => { for (const f of notes) c.tone({ len, f, wave: 'tri', bend: [0.13 + f / 900, 0.004], gain: [[0, vol], [0.4, vol * 0.5], [0.8, vol], [1, vol]] }); return c; };
const BEDS = {
  'bed.forest': [1, (c) => { wind(c, 10, 240, 620, 1); wind(c, 10, 1500, 2600, 0.14); return drone(c, 10, [55, 55.4], 0.05).loop(1.5).done(-40); }, 10],
  'bed.dusk': [1, (c) => { wind(c, 10, 180, 440, 1); return drone(c, 10, [49, 51.9, 73.4], 0.09).loop(1.5).done(-39); }, 10],
  'bed.ember': [1, (c) => { wind(c, 10, 120, 300, 1.2); c.noise({ len: 10, f: 1900, q: 0.6, grain: 0.0012, gain: 0.9 }).noise({ len: 10, f: 3300, q: 1, grain: 0.0005, gain: 1.1 }); return c.loop(1.5).done(-38); }, 10],
  'bed.hall': [1, (c) => { wind(c, 10, 130, 260, 0.5); return drone(c, 10, [41.2, 61.7, 65.4], 0.18).loop(1.5).done(-40); }, 10],
  'bed.cave': [1, (c) => { wind(c, 10, 90, 210, 0.9); return drone(c, 10, [55, 82.4, 116.5], 0.08).loop(1.5).done(-41); }, 10],
  'bed.frost': [1, (c) => { wind(c, 10, 420, 1250, 1); wind(c, 10, 160, 380, 0.9); return c.noise({ len: 10, f: 4200, q: 0.7, gain: 0.05 }).loop(1.5).done(-37); }, 10],
  'bed.rift': [1, (c) => { wind(c, 10, 70, 190, 1); drone(c, 10, [36.7, 38.9, 55, 77.8], 0.15); return c.throat({ len: 10, f: [[0, 41], [0.5, 46], [1, 41]], mouth: [[300, 6, 1], [710, 8, 0.4]], rough: [0.4, 0.8], breath: 0.7, gain: 0.16 }).loop(1.5).done(-38); }, 10],
};
const far = (c, level, time = 1.8) => c.room({ wet: 1, time, dark: 0.65 }).done(level);
const DISTANT = {
  'far.crow': [2, (c, v) => { for (let i = 0; i < 2 + v; i++) c.throat({ at: i * 0.36, len: 0.24, f: [[0, 540], [0.3, 620 - v * 40], [1, 430]], mouth: [[1150, 4, 1], [2000, 5, 0.7]], rough: [72, 0.8], breath: 0.4, gain: hit(0.8, 0.08) }); return far(c, -39); }, 2.8],
  'far.wolf': [2, (c, v) => { c.throat({ len: 2.6, f: [[0, 210], [0.16, 390 + v * 30], [0.6, 370], [1, 240]], mouth: [[430, 5, 1], [860, 6, 0.35]], rough: [5, 0.12], breath: 0.15, drive: 1, shake: 0.01, gain: swell(0.8, 0.35) }); return far(c, -39, 2.6); }, 4.6],
  'far.creak': [2, (c, v) => { c.throat({ len: 0.9, f: [[0, 32 + v * 6], [0.6, 58], [1, 40]], mouth: [[520, 9, 1], [1130, 10, 0.8], [1900, 10, 0.4]], rough: [3, 0.3], breath: 0.05, gain: swell(0.8, 0.5) }); return far(c, -40, 0.9); }, 1.9],
  'far.bell': [1, (c) => far(c.struck({ f: 164.8, parts: BELL, ring: 4, gain: 0.6 }), -38, 2.6), 5],
  'far.thunder': [2, (c, v) => { for (let i = 0; i < 5; i++) c.noise({ at: i * 0.32 * (1 + v * 0.3), len: 1.5, f: [[0, 260], [1, 70]], type: 'low', gain: hit(1.5 - i * 0.2, 0.06) }); return far(c, -33, 2.4); }, 4.4],
  'far.whisper': [3, (c, v) => { for (let i = 0; i < 5; i++) c.noise({ at: i * 0.19, len: 0.24, f: [[0, 1300 + ((i * 7 + v * 3) % 5) * 380], [1, 2400 - ((i + v) % 3) * 500]], q: 4, gain: swell(0.8, 0.35) }); return far(c, -41, 1.4); }, 2.6],
  'far.chain': [2, (c) => { scatter(c, 11, 0, 0.9, (at, g) => c.struck({ at, f: 620 + c.rnd() * 700, parts: STEEL, ring: 0.12, gain: g * 0.4 })); return far(c, -40, 1.4); }, 2.5],
  'far.drip': [3, (c, v) => far(c.tone({ len: 0.08, f: [[0, 700 + v * 160], [1, 1500 + v * 200]], gain: hit(0.8) }).tone({ at: 0.09, len: 0.05, f: 1900, gain: hit(0.3) }), -39, 1.8), 2],
  'far.fall': [2, (c) => { scatter(c, 16, 0, 1, (at, g) => c.struck({ at, f: 150 + c.rnd() * 420, parts: BLOCK, ring: 0.06, gain: g })); return far(c, -39, 1.6); }, 2.8],
  'far.crack': [2, (c, v) => { for (const at of [0, 0.07, 0.3]) c.struck({ at, f: 480 + v * 90 + at * 700, parts: GLASS, ring: 0.14, gain: 0.7 }).noise({ at, len: 0.04, f: 2600, gain: hit(0.8) }); return far(c, -38, 2.2); }, 2.8],
  'far.moan': [2, (c, v) => { for (const k of [1, 1.06]) c.throat({ len: 2.6, f: [[0, 82 * k], [0.4, (104 + v * 9) * k], [1, 65 * k]], mouth: [[420, 5, 1], [840, 6, 0.4]], rough: [4, 0.3], breath: 0.4, split: 0.5, drive: 1, gain: swell(0.6, 0.45) }); return far(c, -38, 2.6); }, 4.8],
};

// --- Instruments for the music: a few notes each, bent to the ones between ---------
const note = (n) => 440 * 2 ** ((n - 69) / 12);
const INSTRUMENTS = {
  choir: [[45, 52, 59, 66], 5.6, (c, f) => { for (const k of [0.996, 1.005]) c.throat({ len: 4.8, f: f * k, mouth: [[520, 4, 1], [900, 5, 0.6], [2500, 7, 0.12]], rough: [4.6, 0.1], breath: 0.16, drive: 0.8, shake: 0.008, gain: [[0, 0], [0.25, 0.7], [0.6, 0.6], [1, 0]] }); return c.room({ wet: 0.6, time: 2 }).done(-27); }],
  strings: [[33, 40, 47, 54, 61, 68, 74], 4.4, (c, f) => { for (const k of [0.994, 1, 1.007]) c.tone({ len: 3.8, f: f * k, wave: 'saw', bend: [4.7, 0.004], gain: [[0, 0], [0.14, 0.3], [0.65, 0.26], [1, 0]] }); const low = new Clip(4.4, 1); low.data = c.data; soften(low.data, 0.16); return low.room({ wet: 0.4, time: 1.4 }).done(-26); }],
  bow: [[33, 40, 47], 0.8, (c, f) => { for (const k of [0.995, 1.006]) c.tone({ len: 0.36, f: f * k, wave: 'saw', gain: hit(0.6, 0.06) }); soften(c.data, 0.22); return c.noise({ len: 0.05, f: 1500, gain: hit(0.12) }).room({ wet: 0.25, time: 0.7 }).done(-25); }],
  lute: [[45, 52, 59, 66, 73], 2.4, (c, f) => c.pluck({ f, len: 2, gain: 0.8, dark: 0.45 }).room({ wet: 0.3, time: 1.3 }).done(-26)],
  bell: [[57, 66, 75], 3.6, (c, f) => c.struck({ f, parts: BELL, ring: 2.8, gain: 0.5 }).room({ wet: 0.5, time: 2 }).done(-29)],
  organ: [[33, 42, 51, 60], 4.6, (c, f) => { for (const [k, g] of [[0.5, 0.3], [1, 0.4], [2, 0.26], [3, 0.12], [4, 0.1], [6, 0.05]]) c.tone({ len: 4, f: f * k, bend: [5.6, 0.0015], gain: [[0, 0], [0.04, g], [0.85, g], [1, 0]] }); return c.room({ wet: 0.5, time: 2 }).done(-28); }],
  horn: [[38, 47, 56], 2.6, (c, f) => { c.tone({ len: 2, f: [[0, f * 0.96], [0.08, f], [1, f]], wave: 'saw', gain: [[0, 0], [0.12, 0.6], [0.7, 0.5], [1, 0]] }); soften(c.data, 0.13); return c.room({ wet: 0.5, time: 1.8 }).done(-25); }],
  drum: [[36], 1.4, (c) => { thud(c, 52, 0.7, 1.6); return c.noise({ len: 0.09, f: 420, gain: hit(1) }).room({ wet: 0.4, time: 1.2 }).done(-22); }],
  tom: [[36], 0.7, (c) => { thud(c, 92, 0.24, 1); return c.noise({ len: 0.05, f: 900, gain: hit(0.7) }).room({ wet: 0.35, time: 0.8 }).done(-27); }],
};
/** Takes the edge off: a gentle low-pass, run twice. */
function soften(data, k) {
  for (let pass = 0; pass < 2; pass++) {
    let y = 0;
    for (let i = 0; i < data.length; i++) data[i] = y += (data[i] - y) * k;
  }
}
export const NOTES = Object.fromEntries(Object.entries(INSTRUMENTS).map(([id, [roots]]) => [id, roots]));

const ALL = { ...HERO, ...MAGIC, ...VOICES, ...MOVES, ...WORLD, ...BEDS, ...DISTANT };
export const SOUND_NAMES = Object.keys(ALL);
/** How many versions a sound has; 0 for one that does not exist. */
export const versions = (name) => ALL[name]?.[0] ?? 0;

const seedOf = (text) => [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** The samples of one version of a sound, or of an instrument's note ('i.choir.52'). */
export function render(name, version = 0) {
  const seed = seedOf(`${name}#${version}`);
  if (name.startsWith('i.')) {
    const [, id, root] = name.split('.');
    const [, seconds, draw] = INSTRUMENTS[id];
    return draw(new Clip(seconds, seed), note(Number(root)));
  }
  const [, draw, seconds] = ALL[name];
  return draw(new Clip(seconds, seed), version);
}
