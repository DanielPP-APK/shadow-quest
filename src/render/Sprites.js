import { FOLK_ART } from './FolkArt.js';
import { HERO_ART } from './HeroArt.js';
import { HELD_ART, ITEM_ART } from './ItemArt.js';
import { MONSTER_ART } from './MonsterArt.js';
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

/** A monster's two frames, looking right and left. */
export const monsterSprites = (kind) => lazy([0, 1].map((frame) => () => {
  const views = lazy({ right: () => picture(MONSTER_ART[kind], frame), left: () => mirror(views.right) });
  return views;
}));

/** A new hero with their first weapon, cropped for the class cards. */
export function heroPicture(kind) {
  const c = makeCanvas(30, 30);
  c.getContext('2d').drawImage(heroSprites(kind, `${kind}_w1`).idle.right, 1 - PAD, 6 - PAD);
  return c;
}

const itemUrls = {};
/** For the bag and shops: 40 by 40 for weapons, 20 by 20 for the rest. */
export const itemPicture = (id) => (itemUrls[id] ??= picture(ITEM_ART[id]).toDataURL());

// Where the front hand is, on the 18 by 23 pixels of a hero. Index 0 is at rest, 1 to 5 are the steps of a swing.
const SWORD_HAND = [[16, 15], [17, 10], [18, 11], [18, 13], [18, 15], [16, 16]];
const STAFF_HAND = [[17, 15], [17, 12], [17, 11], [18, 12], [18, 13], [17, 14]];
const HAND_SHIFT = { run1: [-1, 0], run2: [0, -1], run3: [1, 0], run4: [0, -1], jump: [0, -2], fall: [0, -3] };
const SHOULDER = [13, 14];
const PAD = 24;
const FOOT = 23;
const OUTLINE = '#0a090e';
export const SWING_STEPS = 5;

// How a pose moves the parts of the one drawing: up is the body, back and front are the feet, hem is the end of a robe.
const POSES = {
  run1: { up: 0, back: [-1, -1], front: [1, 0], hem: -1 },
  run2: { up: 1, back: [0, 0], front: [0, -1], hem: 0 },
  run3: { up: 0, back: [-1, 0], front: [1, -1], hem: 1 },
  run4: { up: 1, back: [0, -1], front: [0, 0], hem: 0 },
  jump: { up: 0, back: [-1, 0], front: [1, -2], hem: -1 },
  fall: { up: 0, back: [-1, -2], front: [1, 0], hem: 1 },
};

/** Red cloth takes the colour of the class. */
const DYES = { mage: [0.62, 0.38, 1], healer: [0.42, 0.72, 0.46] };
function dye(colors, cls) {
  if (!DYES[cls]) return colors;
  return colors.split(' ').map((hex) => {
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    if (r < 40 || g > r * 0.5 || b > r * 0.55) return hex;
    return DYES[cls].map((k) => Math.round(r * k).toString(16).padStart(2, '0')).join('');
  }).join(' ');
}

/** The body in one pose, on a canvas with room for horns and weapons. */
function bodyOf(art, cls, pose) {
  const [width, colors, rows] = art.art;
  const still = picture([width, art.dyed ? dye(colors, cls) : colors, rows]);
  const image = makeCanvas(FOOT + PAD * 2, FOOT + PAD * 2);
  const ctx = image.getContext('2d');
  if (pose === 'blink') mark(still, art.blink);
  const left = PAD + art.left;
  const top = PAD + FOOT - still.height;
  const move = POSES[pose];
  if (!move) {
    ctx.drawImage(still, left, top);
    return image;
  }
  // Each part starts one row early, so no gap opens when the body rises.
  const cut = art.hem ?? art.legs[0];
  const part = (x, w, dx, dy) => ctx.drawImage(still, x, cut - 1, w, still.height - cut + 1, left + x + dx, top + cut - 1 + dy, w, still.height - cut + 1);
  if (art.hem) part(0, width, move.hem, 0);
  else {
    part(0, art.legs[1], ...move.back);
    part(art.legs[1], width - art.legs[1], ...move.front);
  }
  ctx.drawImage(still, 0, 0, width, cut, left, top - move.up, width, cut);
  return image;
}

/** One pose with the weapon in front, and an arm that reaches its handle. */
function heroFrame(cls, weapon, armor, pose, step) {
  const art = HERO_ART[armor] ?? HERO_ART[cls];
  const image = bodyOf(art, cls, pose);
  if (!weapon && armor) return image; // armor is drawn with both arms down
  const ctx = image.getContext('2d');
  const dot = (x, y, color) => { ctx.fillStyle = color; ctx.fillRect(x + PAD, y + PAD, 1, 1); };

  let [hx, hy] = !weapon ? [14, 17] : (cls === 'warrior' ? SWORD_HAND : STAFF_HAND)[step];
  const up = POSES[pose]?.up ?? 0;
  if (!step && weapon && HAND_SHIFT[pose]) [hx, hy] = [hx + HAND_SHIFT[pose][0], hy + HAND_SHIFT[pose][1]];
  hx += art.reach ?? 0;

  // A sleeve from the shoulder, then a fist.
  const [sx, sy] = [SHOULDER[0], SHOULDER[1] - up];
  const hand = art.hand ?? HERO_ART[cls].hand;
  const steps = Math.max(Math.abs(hx - sx), Math.abs(hy - sy));
  const arm = new Map();
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(sx + ((hx - 1 - sx) * i) / steps);
    const y = Math.round(sy + ((hy - sy) * i) / steps);
    arm.set(`${x},${y}`, art.sleeve[0]);
    arm.set(`${x},${y + 1}`, art.sleeve[1]);
  }
  for (const [x, y, c] of weapon ? [[-1, 0, 0], [0, 0, 0], [1, 0, 0], [-1, 1, 1], [0, 1, 0], [1, 1, 1]] : [[-1, 0, 0], [0, 0, 0], [-1, 1, 1], [0, 1, 1]]) arm.set(`${hx + x},${hy + y}`, hand[c]);
  const cells = [...arm].map(([key, color]) => [...key.split(',').map(Number), color]);
  for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(x + dx, y + dy, OUTLINE);
  if (weapon) {
    const [colors, ...held] = HELD_ART[weapon];
    const [rows, gripX, gripY] = held[step];
    ctx.drawImage(picture([Math.max(...rows.split('/').map((r) => r.length)), colors, rows]), hx - gripX + PAD, hy - gripY + PAD);
  }
  for (const [x, y, color] of cells) dot(x, y, color);
  return image;
}

function mark(image, marks = []) {
  const ctx = image.getContext('2d');
  for (const [x, y, color] of marks) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  }
}

/** How far armor stands out above the usual head, so names can move up. */
export const hatRise = (id) => (HERO_ART[id] ? Math.max(0, HERO_ART[id].art[2].split('/').length - FOOT - 1) : 1);

/** Every pose of a hero with their weapon and armor (null for none), at a step of a swing. */
export const heroSprites = (cls = 'warrior', weapon = null, armor = null, step = 0) =>
  poses((pose) => heroFrame(cls, weapon, armor, pose, step), { padX: PAD, padY: PAD, mirrorX: PAD + 5, scarf: Boolean((HERO_ART[armor] ?? HERO_ART[cls]).scarf) });

/** Someone in town, with open and with closed eyes. */
export const folkSprites = (id) => lazy(Object.fromEntries([['idle', false], ['blink', true]].map(([name, shut]) => [name, () => {
  const views = lazy({
    right: () => {
      const image = picture(FOLK_ART[id].map);
      if (shut) mark(image, FOLK_ART[id].blink);
      return image;
    },
    left: () => mirror(views.right),
  });
  return views;
}])));

export const townPortrait = (id) => picture(FOLK_ART[id].talk);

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
