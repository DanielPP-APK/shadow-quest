import { ARMOR_ART } from './ArmorArt.js';
import { HAIR_ART } from './HairArt.js';
import { HAT_ART } from './HatArt.js';
import { HERO_ART, HERO_COLORS } from './HeroArt.js';
import { HELD_ART, ITEM_ART } from './ItemArt.js';
import { MONSTER_ART } from './MonsterArt.js';
import { PORTRAITS } from './PortraitArt.js';
import { disc, lazy, makeCanvas, paint, picture } from './Pixels.js';

// Original sprites, written as pixel maps. Each letter is a palette entry.
const COIN = [
  ['...kkkk...', '..kyyyyk..', '.kyWWyyok.', 'kyWyyyoyok', 'kyWyyyoyok', 'kyyyyyoyok', 'kyyyyyoyok', '.kyooooyk.', '..koookk..', '...kkkk...'],
  ['...kkkk...', '...kyyk...', '..kyWyok..', '..kWyyok..', '..kWyyok..', '..kyyyok..', '..kyyyok..', '..kyyook..', '...kook...', '...kkkk...'],
  ['....kk....', '...kyok...', '...kyok...', '...kWok...', '...kWok...', '...kyok...', '...kyok...', '...kyok...', '...kyok...', '....kk....'],
];
const COIN_COLORS = { k: '#1c130a', y: '#9a7a38', W: '#dcc478', o: '#5a4220' };

const HEART = ['.kk...kk.', 'kwrkkkrrk', 'kwrrkrrrk', 'krrrrrrrk', 'krrrrrrdk', '.krrrrdk.', '..krrdk..', '...kdk...', '....k....'];
const HEART_COLORS = { k: '#0a090e', r: '#9c1418', w: '#d8644c', d: '#4a0000' };
const HEART_EMPTY = { k: '#0a090e', r: '#25232a', w: '#3b3a44', d: '#17151d' };

const FONT = {
  '+': ['...', '.x.', 'xxx', '.x.', '...'], 0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'], 5: ['xxx', 'x..', 'xxx', '..x', 'xxx'],
  8: ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'],
};

function mirror(img) {
  const c = makeCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.scale(-1, 1);
  ctx.drawImage(img, -img.width, 0);
  return c;
}

function tint(img, color) {
  const c = makeCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/** Text such as "+10" as a tiny outlined image. */
export function pointsLabel(text, color) {
  const c = makeCanvas(text.length * 4 + 1, 7);
  const ctx = c.getContext('2d');
  const stamp = (dx, dy, fill) => {
    ctx.fillStyle = fill;
    [...text].forEach((ch, i) => FONT[ch].forEach((row, y) => {
      for (let x = 0; x < 3; x++) if (row[x] === 'x') ctx.fillRect(1 + i * 4 + x + dx, 1 + y + dy, 1, 1);
    }));
  };
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) stamp(dx, dy, '#0a090e');
  stamp(0, 0, color);
  return c;
}

export function heartImage(full) {
  return paint(HEART, full ? HEART_COLORS : HEART_EMPTY);
}

export function coinImage() {
  return paint(COIN[0], COIN_COLORS);
}

/** The gateway: a black stone arch with a horned skull on top, and a red whirl inside. Frames loop seamlessly. */
function portalFrame(f) {
  const stone = { dark: '#16141c', mid: '#2f2c38', light: '#575364' };
  const inside = ['#0a0206', '#2a0410', '#5c0a1c', '#a01430'];
  const c = makeCanvas(40, 48);
  const ctx = c.getContext('2d');
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  // Thorns around the crown.
  for (const [x, y] of [[5, 9], [10, 3], [30, 3], [35, 9]]) {
    box(x - 2, y, 5, 8, '#0a090e');
    box(x - 1, y + 2, 3, 6, stone.mid);
    box(x, y + 1, 1, 6, stone.light);
  }
  disc(ctx, 20, 20, 17, '#0a090e');
  ctx.fillRect(2, 20, 37, 28);
  disc(ctx, 20, 20, 16, stone.mid);
  ctx.fillRect(3, 20, 35, 27);
  box(3, 20, 1, 27, stone.light);
  box(31, 20, 1, 27, stone.light);
  for (let y = 22; y < 47; y += 6) {
    box(3, y, 6, 1, stone.dark);
    box(32, y + 2, 6, 1, stone.dark);
  }
  ctx.fillStyle = stone.dark;
  for (let a = 1; a < 7; a++) {
    const t = Math.PI + (a / 7) * Math.PI;
    for (let r = 12; r < 17; r++) ctx.fillRect(Math.round(20 + Math.cos(t) * r), Math.round(20 + Math.sin(t) * r), 1, 1);
  }
  // Runes on the posts, lit one after another.
  for (let i = 0; i < 4; i++) {
    const lit = (f + i * 3) % 12 < 6 ? '#e0283c' : '#5c0a1c';
    for (const x of [5, 34]) {
      box(x, 25 + i * 6, 2, 1, lit);
      box(x + (i % 2), 26 + i * 6, 1, 2, lit);
    }
  }
  disc(ctx, 20, 20, 11, '#0a090e');
  ctx.fillRect(9, 20, 23, 28);
  const turn = (f / 12) * Math.PI * 2;
  for (let y = 10; y < 48; y++) {
    for (let x = 10; x < 31; x++) {
      if (y < 20 && (x - 20) ** 2 + (y - 20) ** 2 > 108) continue;
      const dx = (x - 20) / 10;
      const dy = (y - 29) / 18;
      const far = Math.hypot(dx, dy);
      const whirl = Math.sin(Math.atan2(dy, dx) * 2 + far * 9 - turn);
      box(x, y, 1, 1, inside[far > 0.95 ? 0 : far < 0.16 ? 0 : whirl > 0.75 ? 3 : whirl > 0.1 ? 2 : whirl > -0.6 ? 1 : 0]);
    }
  }
  // The keystone: a horned skull that looks at whoever comes near.
  const skull = ['k...........k', 'bk.kkkkkkk.kb', 'dbkbbwwwbbkbd', 'kddbbbbbbbddk', '.kkbkkbkkbkk.', '..kbkebekbk..', '..kbbbkbbbk..', '...kbdbdbk...', '....kkkkk....'];
  const tones = { k: '#0a090e', b: '#c9c1a8', w: '#e6dfc8', d: '#6b5d48', e: '#ff2a3c' };
  skull.forEach((row, y) => [...row].forEach((ch, x) => { if (tones[ch]) box(14 + x, y, 1, 1, tones[ch]); }));
  return c;
}

function lantern(lit) {
  const c = makeCanvas(16, 30);
  const ctx = c.getContext('2d');
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  box(6, 11, 4, 19, '#0a090e');
  box(7, 12, 2, 18, '#3b3a44');
  box(4, 27, 8, 3, '#0a090e');
  box(5, 28, 6, 2, '#5b5c68');
  box(3, 2, 10, 11, '#0a090e');
  box(5, 0, 6, 3, '#0a090e');
  box(6, 1, 4, 1, '#5b5c68');
  box(4, 3, 8, 9, lit ? '#7a1418' : '#1c1a22');
  box(6, 5, 4, 6, lit ? '#e0501a' : '#2c2a34');
  if (lit) box(7, 7, 2, 3, '#ffd878');
  return c;
}

/** The poses of a figure, each drawn when first needed. */
function poses(draw, plain) {
  const frame = (pose) => () => {
    const views = lazy({
      right: () => draw(pose),
      left: () => mirror(views.right),
      flashRight: () => tint(views.right, '#ffffff'),
      flashLeft: () => tint(views.left, '#ffffff'),
    }, plain);
    return views;
  };
  return lazy({ idle: frame('stand'), blink: frame('blink'), jump: frame('jump'), fall: frame('fall') }, {
    run: lazy([frame('run1'), frame('run2'), frame('run3'), frame('run4')]),
  });
}

/** Every pose of a hero. `kind` picks the figure, `colors` replaces parts of its palette. */
export function heroSprites(kind = 'warrior', colors = {}) {
  const art = HERO_ART[kind];
  const palette = { ...HERO_COLORS, ...art.colors, ...colors };
  return poses((pose) => paint(art.frames[pose], palette));
}

/** A monster's two frames, looking right and left. */
export const monsterSprites = (kind) => lazy([0, 1].map((frame) => () => {
  const views = lazy({ right: () => picture(MONSTER_ART[kind], frame), left: () => mirror(views.right) });
  return views;
}));

/** A new hero with their first weapon, cropped for the class cards. */
export function heroPicture(kind) {
  const c = makeCanvas(30, 30);
  c.getContext('2d').drawImage(gearSprites(kind, `${kind}_w1`, null, 0).idle.right, 1 - ARMED_PAD, 6 - ARMED_PAD);
  return c;
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** Pictures for the bag and shops: 40 by 40 for weapons, 20 by 20 for the rest. */
function packed([colors, rows], size) {
  const width = size ?? Math.max(...rows.split('/').map((r) => r.length));
  return paint(rows.split('/').map((r) => r.padEnd(width, '.')), Object.fromEntries(colors.split(' ').map((c, i) => [LETTERS[i], `#${c}`])));
}

const itemUrls = {};
export const itemPicture = (id) => (itemUrls[id] ??= packed(ITEM_ART[id], id.includes('_w') ? 40 : 20).toDataURL());

// Where the front hand is, in pixels of the hero's art. Index 0 is at rest, 1 to 5 are the steps of a swing.
const SWORD_HAND = [[16, 15], [17, 10], [18, 11], [18, 13], [18, 15], [16, 16]];
const STAFF_HAND = [[17, 15], [17, 12], [17, 11], [18, 12], [18, 13], [17, 14]];
const HAND_SHIFT = { run1: [-1, 0], run3: [1, 0], jump: [0, -2], fall: [0, -3] };
const ARMED_PAD = 24;
export const SWING_STEPS = 5;

/** One pose in armor, without its front arm when `cutArm` is set. Palette letters y and Y are the gloves. */
function dressed(kind, pose, armor, palette, cutArm) {
  const rows = HERO_ART[kind].frames[pose].map((row, y) => {
    if (y < 11) return bareHead(row, y);
    // Hands sit below the chin, except the raised ones of a fall.
    let line = y > 12 || (pose === 'fall' && y > 10) ? row.replaceAll('s', 'y').replaceAll('S', 'Y') : row;
    if (cutArm && y < 17) {
      const cut = y < 13 ? 14 : 12;
      line = (y < 13 || row[11] === '.' || row[11] === 'k' ? line.slice(0, cut) : `${line.slice(0, cut)}k`).padEnd(row.length, '.');
    }
    return line;
  });
  const image = paint(rows, palette);
  mark(image, armor.body);
  mark(image, armor.pads?.back);
  return image;
}

/** The hood taken off: its shape becomes hair, a little narrower at the back. */
function bareHead(row, y) {
  const back = y < 3 ? 0 : y < 9 ? 3 : 4;
  let line = row.replace(/([rR]+)(k+)/, (_, hood, edge) => hood + (y === 3 ? edge.replaceAll('k', 'j') : `j${edge.slice(1)}`));
  line = line.replaceAll('r', 'h').replaceAll('R', 'H');
  return back ? `${'.'.repeat(back)}k${line.slice(back + 1)}` : line;
}

/** Draws the hat of an armor, or the hero's hair; the band or plume takes the class colour. */
function putHat(image, kind, id, palette, dx, dy) {
  const hat = HAT_ART[id] ?? { ...HAIR_ART[kind], colors: { h: palette.h, H: palette.H, j: palette.j, l: HAIR_ART[kind].shine } };
  image.getContext('2d').drawImage(paint(hat.rows.map((r) => r.padEnd(18, '.')), { k: palette.k, c: palette.r, C: palette.R, ...hat.colors }), dx, dy + hat.top);
}

/** How far a hat stands out above the usual head, so names can move up. */
export const hatRise = (id) => Math.max(0, -(HAT_ART[id]?.top ?? 0) - 1);

function mark(image, marks = [], dx = 0, dy = 0) {
  const ctx = image.getContext('2d');
  for (const [x, y, color] of marks) {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, y + dy, 1, 1);
  }
}

function outfit(kind, id) {
  const armor = ARMOR_ART[id] ?? {};
  const base = { ...HERO_COLORS, ...HERO_ART[kind].colors, ...armor.cloth };
  return { armor, palette: { ...base, y: armor.glove?.[0] ?? base.s, Y: armor.glove?.[1] ?? base.S } };
}

/** One pose with the weapon behind the body and the front arm redrawn to reach its handle. */
function armedFrame(kind, weapon, armorId, pose, step) {
  const { armor, palette } = outfit(kind, armorId);
  if (!weapon) {
    const image = dressed(kind, pose, armor, palette, false);
    mark(image, armor.pads?.front);
    const padded = makeCanvas(23 + ARMED_PAD * 2, 23 + ARMED_PAD * 2);
    padded.getContext('2d').drawImage(image, ARMED_PAD, ARMED_PAD);
    putHat(padded, kind, armorId, palette, ARMED_PAD, ARMED_PAD);
    return padded;
  }
  const [colors, ...held] = HELD_ART[weapon];
  const [rows, gripX, gripY] = held[step];
  let [hx, hy] = (kind === 'warrior' ? SWORD_HAND : STAFF_HAND)[step];
  if (!step && HAND_SHIFT[pose]) [hx, hy] = [hx + HAND_SHIFT[pose][0], hy + HAND_SHIFT[pose][1]];

  const size = 23 + ARMED_PAD * 2;
  const image = makeCanvas(size, size);
  const ctx = image.getContext('2d');
  const dot = (x, y, color) => { ctx.fillStyle = color; ctx.fillRect(x + ARMED_PAD, y + ARMED_PAD, 1, 1); };

  // The arm: a sleeve from the shoulder, then a fist.
  const [sx, sy] = [11, 13];
  const steps = Math.max(Math.abs(hx - sx), Math.abs(hy - sy));
  const arm = new Map();
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(sx + ((hx - 1 - sx) * i) / steps);
    const y = Math.round(sy + ((hy - sy) * i) / steps);
    arm.set(`${x},${y}`, palette.t);
    arm.set(`${x},${y + 1}`, palette.T);
  }
  for (const [x, y, c] of [[-1, 0, 'y'], [0, 0, 'y'], [1, 0, 'y'], [-1, 1, 'Y'], [0, 1, 'y'], [1, 1, 'Y']]) arm.set(`${hx + x},${hy + y}`, palette[c]);
  const cells = [...arm].map(([key, color]) => [...key.split(',').map(Number), color]);

  for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(x + dx, y + dy, palette.k);
  ctx.drawImage(packed([colors, rows]), hx - gripX + ARMED_PAD, hy - gripY + ARMED_PAD);
  ctx.drawImage(dressed(kind, pose, armor, palette, true), ARMED_PAD, ARMED_PAD);
  putHat(image, kind, armorId, palette, ARMED_PAD, ARMED_PAD);
  for (const [x, y, color] of cells) dot(x, y, color);
  mark(image, armor.pads?.front, ARMED_PAD, ARMED_PAD);
  return image;
}

/** Same shape as heroSprites, for a hero in their gear. */
export const gearSprites = (kind, weapon, armor, step) =>
  poses((pose) => armedFrame(kind, weapon, armor, pose, step), { padX: ARMED_PAD, padY: ARMED_PAD, mirrorX: ARMED_PAD + 5 });

export const townPortrait = (id) => paint(PORTRAITS[id].rows, PORTRAITS[id].colors);

/** For the classic levels: also crushed, for a moment. */
function classicMonster(kind) {
  const frames = monsterSprites(kind);
  return lazy({
    flat: () => {
      const { right } = frames[0];
      const c = makeCanvas(right.width, 5);
      c.getContext('2d').drawImage(right, 0, 0, right.width, 5);
      return c;
    },
  }, { frames });
}

export const createSprites = () => lazy({
  hero: () => heroSprites(),
  slime: () => classicMonster('slime'),
  shade: () => classicMonster('shade'),
  coin: () => {
    const coins = COIN.map((rows) => paint(rows, COIN_COLORS));
    return [coins[0], coins[1], coins[2], mirror(coins[1])];
  },
  portal: () => lazy(Array.from({ length: 12 }, (_, f) => () => portalFrame(f))),
  lanternOff: () => lantern(false),
  lanternOn: () => lantern(true),
});
