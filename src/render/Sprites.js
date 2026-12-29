import { disc, makeCanvas } from './Pixels.js';

// Original sprites, written as pixel maps. Each letter is a palette entry.
const HERO_COLORS = {
  k: '#1a1423', r: '#d8394c', R: '#97263f', s: '#f3c59b', S: '#cf9470',
  t: '#3d6d9e', T: '#2a4b77', g: '#f0c04a', b: '#6b4632', o: '#3c2620',
};
const HEAD = [
  '....kkkkkk......',
  '...krrrrrrk.....',
  '..krrrrrrrrk....',
  '..krrrkkkkkk....',
  '.krrrksssssk....',
  '.krrRksskskk....',
  '.kRrRkSskskk....',
  '.kRRRkSssssk....',
  '..kRRRkkkkk.....',
];
const TORSO = [
  '..krrrrrrrk.....',
  '..kkttttttk.....',
  '.ksTtttttTsk....',
  '..kkgggggkk.....',
  '...kTttttk......',
];
const LEGS = {
  stand: ['...kbbkbbk......', '...kbbkbbk......', '...kookoook.....', '....kk.kkk......'],
  runA: ['...kbbkkbbk.....', '..kbbk..kbbk....', '.kook....kook...', '..kk......kk....'],
  runB: ['....kbbbk.......', '....kbbbk.......', '....koook.......', '.....kkk........'],
  runC: ['...kbbkbbk......', '..kbbkkbbk......', '..kookkoook.....', '...kk..kkk......'],
  jump: ['...kbbkbbbk.....', '..kbbk.kook.....', '..kook..kk......', '...kk...........'],
  fall: ['..kbbkkbbk......', '.kbbk..kbbk.....', '.kook..kook.....', '..kk....kk......'],
};
const hero = (legs, blink) => [
  ...HEAD.map((row, i) => (blink && i === 5 ? row.replace('kskk', 'sssk') : row)),
  ...TORSO,
  ...LEGS[legs],
];

const SLIME = {
  tall: [
    '................', '.....kkkkkk.....', '....kGGggggk....', '...kGwGgggggk...', '..kGwGggggggdk..',
    '..kGGgggggggdk..', '..kgekgggekgdk..', '..kgkkgggkkgdk..', '..kggggmmgggdk..', '..kdgggggggddk..',
    '..kddddddddddk..', '...kkkkkkkkkk...',
  ],
  wide: [
    '................', '................', '................', '....kkkkkkkk....', '..kkGGggggggkk..',
    '.kGGwGgggggggdk.', '.kGGgggggggggdk.', '.kggekggggekgdk.', '.kggkkggggkkgdk.', '.kdggggmmggggdk.',
    '.kddddddddddddk.', '..kkkkkkkkkkkk..',
  ],
  flat: [
    ...Array(8).fill('................'),
    '..kkkkkkkkkkkk..', '.kGgkkggggkkgdk.', 'kddddddddddddddk', '.kkkkkkkkkkkkkk.',
  ],
};
const SLIME_COLORS = {
  slime: { k: '#16301f', g: '#6fd14b', G: '#b4f070', d: '#3b9a45', w: '#f2ffd8', e: '#ffffff', m: '#1d5a33' },
  shade: { k: '#160d2b', g: '#8a5be0', G: '#bf94ff', d: '#5a35a6', w: '#f1e4ff', e: '#ffe27a', m: '#2d1761' },
};

const COIN = [
  ['...kkkk...', '..kyyyyk..', '.kyWWyyok.', 'kyWyyyoyok', 'kyWyyyoyok', 'kyyyyyoyok', 'kyyyyyoyok', '.kyooooyk.', '..koookk..', '...kkkk...'],
  ['...kkkk...', '...kyyk...', '..kyWyok..', '..kWyyok..', '..kWyyok..', '..kyyyok..', '..kyyyok..', '..kyyook..', '...kook...', '...kkkk...'],
  ['....kk....', '...kyok...', '...kyok...', '...kWok...', '...kWok...', '...kyok...', '...kyok...', '...kyok...', '...kyok...', '....kk....'],
];
const COIN_COLORS = { k: '#6b3a12', y: '#ffcf3f', W: '#fff6b8', o: '#e08e1f' };

const HEART = ['.kk...kk.', 'kwrkkkrrk', 'kwrrkrrrk', 'krrrrrrrk', 'krrrrrrdk', '.krrrrdk.', '..krrdk..', '...kdk...', '....k....'];
const HEART_COLORS = { k: '#1a1423', r: '#ee4055', w: '#ffc2c2', d: '#a92744' };
const HEART_EMPTY = { k: '#1a1423', r: '#3b3a52', w: '#565676', d: '#2c2b40' };

const FONT = {
  '+': ['...', '.x.', 'xxx', '.x.', '...'], 0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'], 5: ['xxx', 'x..', 'xxx', '..x', 'xxx'],
  8: ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'],
};

function paint(rows, colors) {
  const c = makeCanvas(rows[0].length, rows.length);
  const ctx = c.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!colors[row[x]]) continue;
      ctx.fillStyle = colors[row[x]];
      ctx.fillRect(x, y, 1, 1);
    }
  });
  return c;
}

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
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) stamp(dx, dy, '#1a1423');
  stamp(0, 0, color);
  return c;
}

export function heartImage(full) {
  return paint(HEART, full ? HEART_COLORS : HEART_EMPTY);
}

export function coinImage() {
  return paint(COIN[0], COIN_COLORS);
}

/** The gateway: a stone arch around a swirl. Frames loop seamlessly. */
function portalFrames(theme) {
  const swirl = ['#2a1458', '#4b2399', '#7a3fd6', '#b06cf5', '#e6b8ff'];
  const frames = [];
  for (let f = 0; f < 12; f++) {
    const c = makeCanvas(40, 48);
    const ctx = c.getContext('2d');
    disc(ctx, 20, 19, 18, '#1a1423');
    ctx.fillRect(2, 19, 37, 29);
    disc(ctx, 20, 19, 17, theme.stone);
    ctx.fillStyle = theme.stone;
    ctx.fillRect(3, 19, 35, 28);
    ctx.fillStyle = theme.stoneDark;
    for (let y = 24; y < 47; y += 8) {
      ctx.fillRect(3, y, 6, 1);
      ctx.fillRect(32, y, 6, 1);
    }
    for (let a = 0; a <= 6; a++) {
      const t = Math.PI + (a / 6) * Math.PI;
      for (let r = 12; r < 18; r++) ctx.fillRect(Math.round(20 + Math.cos(t) * r), Math.round(19 + Math.sin(t) * r), 1, 1);
    }
    ctx.fillStyle = theme.stoneLight;
    ctx.fillRect(3, 19, 1, 27);
    ctx.fillRect(32, 19, 1, 27);
    disc(ctx, 20, 19, 11, '#1a1423');
    ctx.fillRect(9, 19, 23, 29);
    for (let y = 9; y < 48; y++) {
      for (let x = 10; x < 31; x++) {
        const dx = x - 20;
        const dy = y - 28;
        if (y < 19 && dx * dx + (y - 19) ** 2 > 104) continue;
        const d = Math.hypot(dx, dy * 0.6);
        const wave = Math.sin(Math.atan2(dy * 0.6, dx) * 2 + d * 0.75 - (f / 12) * Math.PI * 2);
        const v = Math.max(0, Math.min(4, Math.floor(3.4 - d * 0.22 + wave * 1.3)));
        ctx.fillStyle = swirl[v];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Keystone gem
    disc(ctx, 20, 4, 3, '#1a1423');
    disc(ctx, 20, 4, 2, f % 12 < 6 ? '#ffd84a' : '#fff0a0');
    frames.push(c);
  }
  return frames;
}

function lantern(lit) {
  const c = makeCanvas(16, 30);
  const ctx = c.getContext('2d');
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  box(6, 11, 4, 19, '#1a1423');
  box(7, 12, 2, 18, '#8a5f3c');
  box(4, 27, 8, 3, '#1a1423');
  box(5, 28, 6, 2, '#7d8593');
  box(3, 2, 10, 11, '#1a1423');
  box(5, 0, 6, 3, '#1a1423');
  box(6, 1, 4, 1, '#7d8593');
  box(4, 3, 8, 9, lit ? '#ffb52e' : '#39405a');
  box(6, 5, 4, 6, lit ? '#ffe98a' : '#4a5374');
  if (lit) box(7, 7, 2, 3, '#ffffff');
  return c;
}

/** Every pose of a hooded figure. `colors` replaces parts of the hero's palette. */
export function heroSprites(colors = {}) {
  const palette = { ...HERO_COLORS, ...colors };
  const frame = (legs, blink) => {
    const right = paint(hero(legs, blink), palette);
    const left = mirror(right);
    return { right, left, flashRight: tint(right, '#ffffff'), flashLeft: tint(left, '#ffffff') };
  };
  return {
    idle: frame('stand'), blink: frame('stand', true),
    run: [frame('runA'), frame('runB'), frame('runC'), frame('runB')],
    jump: frame('jump'), fall: frame('fall'),
  };
}

export function slimeSprites(colors) {
  const { tall, wide, flat } = SLIME;
  return { tall: paint(tall, colors), wide: paint(wide, colors), flat: paint(flat, colors) };
}

export function createSprites(theme) {
  const coins = COIN.map((rows) => paint(rows, COIN_COLORS));
  return {
    hero: heroSprites(),
    slime: slimeSprites(SLIME_COLORS.slime),
    shade: slimeSprites(SLIME_COLORS.shade),
    coin: [coins[0], coins[1], coins[2], mirror(coins[1])],
    portal: portalFrames(theme),
    lanternOff: lantern(false),
    lanternOn: lantern(true),
  };
}
