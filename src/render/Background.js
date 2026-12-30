import { disc, makeCanvas, mix, seeded } from './Pixels.js';

const W = 512; // every layer tiles at this width

/** A leafless tree: a crooked trunk whose branches split and thin out. */
function deadTree(ctx, x, base, height, color, light, rnd) {
  const limb = (px, py, angle, long, wide, depth) => {
    for (let i = 0; i < long; i++) {
      if (i % 4 === 0) angle += (rnd() - 0.5) * 0.5;
      px += Math.cos(angle);
      py += Math.sin(angle);
      const w = Math.max(1, Math.round(wide * (1 - (i / long) * 0.7)));
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(px - w / 2), Math.round(py), w, 2);
      if (w > 2) {
        ctx.fillStyle = light;
        ctx.fillRect(Math.round(px - w / 2), Math.round(py), 1, 2);
      }
      if (depth < 3 && i > long * 0.35 && rnd() < 0.16) limb(px, py, angle + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), long * (0.35 + rnd() * 0.25), w * 0.7, depth + 1);
    }
  };
  limb(x, base, -Math.PI / 2, height * 0.8, 2 + height / 16, 0);
  ctx.fillStyle = color;
  ctx.fillRect(x - 4, base - 3, 9, 4);
}

/** Draw something again past the tile edge, where it is near one, so that it wraps around. */
const wrap = (x, draw) => [x - W, x, x + W].filter((at) => at > -70 && at < W + 70).forEach(draw);

/** Pointed mountains, lit from the left, with snow on top where the theme has it. */
function mountainLayer(theme) {
  const height = 130;
  const c = makeCanvas(W, height);
  const ctx = c.getContext('2d');
  const peaks = [[52, 78, 78], [142, 62, 70], [196, 70, 62], [268, 52, 60], [330, 88, 84], [420, 64, 66], [474, 56, 54]];
  const rnd = seeded(31);
  const rough = Array.from({ length: W }, () => Math.floor(rnd() * 3));
  const light = mix(theme.hills, theme.snow ?? theme.sky[5], theme.snow ? 0.35 : 0.22);
  for (const [px, tall, wide] of peaks.sort((a, b) => a[1] - b[1])) {
    for (let d = -wide; d <= wide; d++) {
      const x = (px + d + W) % W;
      const slope = 1 - Math.abs(d) / wide;
      const top = height - 22 - Math.round(tall * slope ** 0.85) + rough[(x >> 1) % W] - (Math.abs(d) % 17 < 5 ? 1 : 0);
      ctx.fillStyle = theme.hills;
      ctx.fillRect(x, top, 1, height - top);
      // The sunny side: broken patches that thin out towards the foot.
      const shine = d < 2 ? Math.round(tall * slope * 0.55) - ((x * 7) % 9) : 0;
      if (shine > 0) {
        ctx.fillStyle = light;
        ctx.fillRect(x, top, 1, shine);
      }
      const snow = theme.snow ? Math.round(tall * 0.38 - (1 - slope) * tall * 0.55) + ((x * 5) % 7) : 0;
      if (snow > 0) {
        ctx.fillStyle = d < 2 ? theme.snow : mix(theme.snow, theme.hills, 0.45);
        ctx.fillRect(x, top, 1, snow);
      }
    }
  }
  ctx.fillStyle = theme.hills;
  ctx.fillRect(0, height - 24, W, 24);
  for (const [x, foot] of [[108, 58], [372, 54]]) castle(ctx, x, height - foot, theme);
  return c;
}

/** A ruined castle, far away: towers of different heights, some without a roof, with a few lit windows. */
function castle(ctx, x, foot, theme) {
  const stone = mix(theme.hills, '#000000', 0.3);
  ctx.fillStyle = stone;
  ctx.fillRect(x - 24, foot - 10, 50, 40);
  for (let i = 0; i < 9; i++) ctx.fillRect(x - 24 + i * 6, foot - 13, 3, 3);
  for (const [dx, w, h, roof] of [[-26, 9, 26, 12], [-10, 8, 18, 0], [2, 12, 42, 18], [19, 8, 30, 13], [29, 6, 14, 0]]) {
    ctx.fillStyle = stone;
    ctx.fillRect(x + dx, foot - h, w, h + 20);
    ctx.fillRect(x + dx - 1, foot - h, w + 2, 3);
    for (let i = 0; i < roof; i++) {
      const half = Math.round(((w / 2 + 1) * i) / roof);
      ctx.fillRect(Math.round(x + dx + w / 2) - half, foot - h - roof + i, half * 2 || 1, 1);
    }
    if (!roof) for (let i = 0; i < w; i += 3) ctx.fillRect(x + dx + i, foot - h - 2 - (i % 2) * 2, 2, 4);
    ctx.fillStyle = theme.window;
    if (w > 7) ctx.fillRect(x + dx + (w >> 1), foot - h + 7, 1, 3);
    if (h > 40) ctx.fillRect(x + dx + 3, foot - h + 17, 1, 2);
  }
}

/** A pointed arch: calls draw(y, half) for each row, from its tip down. */
function arch(top, half, tall, draw) {
  const curve = half * 1.5;
  for (let y = 0; y < tall; y++) draw(top + y, y < curve ? Math.round(half * Math.sin((y / curve) * (Math.PI / 2)) ** 0.8) : half);
}

/** The castle's back wall: bricks, tall windows and torn banners. */
function wallLayer(theme) {
  const height = 250;
  const c = makeCanvas(W, height);
  const ctx = c.getContext('2d');
  const rnd = seeded(12);
  ctx.fillStyle = theme.hills;
  ctx.fillRect(0, 0, W, height);
  for (let y = 0; y < height; y += 8) {
    for (let x = (y % 16) / 2; x < W; x += 16) {
      const roll = rnd();
      if (roll > 0.55) continue;
      ctx.fillStyle = mix(theme.hills, roll < 0.2 ? '#000000' : theme.farLight, 0.35);
      ctx.fillRect(x, y, 15, 7);
    }
  }
  for (let x = 64; x < W; x += 128) {
    arch(36, 19, 150, (y, half) => { ctx.fillStyle = theme.farLight; ctx.fillRect(x - half - 3, y - 4, half * 2 + 7, 5); });
    arch(38, 17, 142, (y, half) => {
      ctx.fillStyle = y % 23 === 0 ? theme.near : y < 100 ? theme.window : mix(theme.window, theme.near, 0.45);
      ctx.fillRect(x - half, y, half * 2 + 1, 1);
    });
    ctx.fillStyle = theme.windowLight;
    for (let i = 0; i < 26; i++) ctx.fillRect(x - 13 + Math.floor(rnd() * 26), 58 + Math.floor(rnd() * 50), 2, 3);
    ctx.fillStyle = theme.near;
    for (const dx of [-9, 0, 9]) ctx.fillRect(x + dx, 42 + Math.abs(dx), 1, 138);
    // The banner between two windows, with a skull on it.
    const b = x + 64;
    wrap(b, (at) => {
      for (let i = 0; i < 23; i++) {
        const long = 78 + ((i * 7) % 11) - Math.abs(i - 11);
        ctx.fillStyle = i < 3 || i % 9 === 4 ? '#25060a' : '#3a0a10';
        ctx.fillRect(at - 11 + i, 52, 1, long);
      }
      ctx.fillStyle = '#4f3a18';
      ctx.fillRect(at - 14, 50, 29, 2);
      disc(ctx, at, 80, 6, '#5d4a28');
      ctx.fillRect(at - 3, 85, 7, 4);
      ctx.fillStyle = '#1c0408';
      for (const dx of [-4, 2]) ctx.fillRect(at + dx, 80, 3, 3);
      for (const dx of [-2, 0, 2]) ctx.fillRect(at + dx, 87, 1, 2);
    });
  }
  return c;
}

/** Pillars with arches between them, broken in the dungeon; chains and lamps hang from them. */
function* pillarLayer(color, light, theme, { gap, wide, height, seed, broken }) {
  const c = makeCanvas(W, height);
  const ctx = c.getContext('2d');
  const rnd = seeded(seed);
  for (let x = gap / 2; x < W; x += gap) {
    const top = broken ? 40 + Math.floor(rnd() * height * 0.45) : 0;
    ctx.fillStyle = color;
    ctx.fillRect(x - wide / 2, top, wide, height - top);
    if (broken) for (let i = 0; i < wide; i += 3) ctx.fillRect(x - wide / 2 + i, top - 2 - Math.floor(rnd() * 8), 3, 12);
    ctx.fillRect(x - wide / 2 - 4, height - 34, wide + 8, 34);
    ctx.fillStyle = light;
    ctx.fillRect(x - wide / 2, top, 2, height - top - 34);
    ctx.fillRect(x - wide / 2 - 4, height - 34, wide + 8, 1);
    for (let y = top + 20; y < height - 40; y += 22) ctx.fillRect(x - wide / 2, y, wide * 0.6, 1);
    yield;
    if (!broken) {
      // The vault over the gap: solid above a pointed arch.
      const half = (gap - wide) / 2;
      const mid = x + gap / 2;
      const open = Array(44).fill(half);
      arch(8, half, 36, (y, h) => { open[y] = h; });
      for (let y = 0; y < 44; y++) {
        const gone = y < 8 ? -1 : open[y];
        wrap(mid, (at) => {
          ctx.fillStyle = color;
          ctx.fillRect(at - half, y, half - gone, 1);
          ctx.fillRect(at + gone + 1, y, half - gone, 1);
          ctx.fillStyle = light;
          if (gone > 0) ctx.fillRect(at - gone - 1, y, 1, 1);
        });
      }
      if (gap > 100) hangingLamp(ctx, mid % W, 62 + Math.floor(rnd() * 22), color);
    } else {
      const at = Math.round(x + gap * 0.45) % W;
      ctx.fillStyle = light;
      for (let y = 0; y < 70 + rnd() * 60; y += 3) ctx.fillRect(at + (y % 2), y, 1, 2);
      crystals(ctx, Math.round(x + gap * 0.62) % W, height - 20, theme);
    }
  }
  ctx.fillStyle = color;
  ctx.fillRect(0, height - 20, W, 20);
  for (let x = 0; x < W; x += 13) ctx.fillRect(x, height - 20 - Math.floor(rnd() * 7), 9, 8);
  return c;
}

function hangingLamp(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, 0, 1, y);
  ctx.fillRect(x - 12, y, 25, 2);
  ctx.fillRect(x - 9, y + 2, 19, 2);
  for (const dx of [-12, -4, 4, 12]) {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, y - 4, 1, 4);
    ctx.fillStyle = '#c87a1e';
    ctx.fillRect(x + dx, y - 6, 1, 2);
  }
}

function crystals(ctx, x, foot, theme) {
  for (const [dx, h, lean] of [[-6, 12, -0.3], [6, 15, 0.3], [0, 24, 0.05]]) {
    for (let i = 0; i < h; i++) {
      const half = Math.min(2, Math.floor((h - i) / 2));
      ctx.fillStyle = theme.window;
      ctx.fillRect(Math.round(x + dx + i * lean) - half, foot - i, half * 2 + 1, 1);
      ctx.fillStyle = mix(theme.window, theme.eyes, 0.45);
      ctx.fillRect(Math.round(x + dx + i * lean) - half, foot - i, 1, 1);
    }
  }
}

/** Low mist: broken bands, thicker towards the ground. */
function fogLayer(color) {
  const c = makeCanvas(W, 46);
  const ctx = c.getContext('2d');
  const rnd = seeded(90);
  ctx.fillStyle = color;
  for (let y = 0; y < 46; y += 2) {
    for (let i = 0; i < 2 + y / 5; i++) {
      const long = Math.floor(16 + rnd() * 30 + y * 1.6);
      const at = Math.floor(rnd() * W);
      for (const x of [at, at - W]) ctx.fillRect(x, y, long, 2);
    }
  }
  return c;
}

// Where something watches from the dark: x in the layer, height above the ground, and how long between blinks.
const EYES = [[38, 26, 5], [121, 40, 7], [190, 18, 4], [262, 33, 6], [335, 22, 8], [410, 44, 5], [477, 29, 7]];

function* treeLayer(color, light, { count, min, max, seed, floor }) {
  const c = makeCanvas(W, max + floor);
  const ctx = c.getContext('2d');
  const rnd = seeded(seed);
  const trees = [];
  for (let i = 0; i < count; i++) {
    trees.push({ x: Math.round(((i + rnd() * 0.8) / count) * W), h: min + rnd() * (max - min) });
  }
  trees.sort((a, b) => b.h - a.h);
  for (const t of trees) {
    // The same branches on both sides of the seam.
    const shape = Math.floor(rnd() * 1e9);
    wrap(t.x, (x) => deadTree(ctx, x, max + 6, t.h, color, light, seeded(shape)));
    yield;
  }
  ctx.fillStyle = color;
  ctx.fillRect(0, max, W, floor);
  for (let x = 0; x < W; x += 9) for (const at of [x - W, x, x + W]) disc(ctx, at, max + 2, 4 + Math.floor(rnd() * 5), color);
  return c;
}

/** Torn storm clouds: long ragged bands, lit along the top. */
function cloudLayer(theme, places, height) {
  const c = makeCanvas(W, height);
  const ctx = c.getContext('2d');
  const rnd = seeded(height);
  for (const [cx, cy, kind] of places) {
    const half = 34 + kind * 12;
    const bands = [];
    for (let y = -8; y <= 7; y++) {
      const wide = half * (1 - Math.abs(y - 2) / 11) * (0.7 + rnd() * 0.45);
      bands.push([y, Math.round((rnd() - 0.5) * 16 + y * 2), Math.round(wide)]);
    }
    wrap(cx, (x) => {
      for (const [y, shift, wide] of bands) {
        ctx.fillStyle = y > 0 ? theme.cloudShade : mix(theme.cloudShade, theme.cloud, 0.6);
        ctx.fillRect(x + shift - wide, cy + y, wide * 2, 1);
        if (y > -2) continue;
        ctx.fillStyle = theme.cloud;
        ctx.fillRect(x + shift - wide, cy + y, Math.round(wide * 0.9), 1);
      }
    });
  }
  return c;
}

const HIGH_CLOUDS = [[52, 36, 0], [168, 32, 1], [232, 40, 2], [110, 12, 2], [318, 20, 0], [388, 38, 0], [474, 24, 2]];
const LOW_CLOUDS = [[4, 24, 0], [98, 22, 1], [234, 26, 0], [292, 22, 2], [386, 24, 1]];

/** The roof of a cave: rock teeth, hanging roots and glowing crystals. */
function caveLayer(theme) {
  const c = makeCanvas(W, 130);
  const ctx = c.getContext('2d');
  const rnd = seeded(77);
  const rock = mix(theme.sky[0], '#000000', 0.45);
  const root = mix(theme.cloud, theme.sky[5], 0.25);
  for (let x = 0; x < W; x++) {
    const a = (x / W) * Math.PI * 2;
    ctx.fillStyle = rock;
    const deep = Math.round(24 + Math.sin(a * 3) * 5 + Math.sin(a * 13) * 3);
    ctx.fillRect(x, 0, 1, deep);
    ctx.fillStyle = root;
    ctx.fillRect(x, deep, 1, 1);
  }
  for (let i = 0; i < 26; i++) {
    const cx = Math.round(i * 19.7);
    const long = 18 + Math.floor(rnd() * 34);
    wrap(cx, (x) => {
      for (let y = 0; y < long; y++) {
        const half = Math.round((1 - y / long) ** 1.4 * 7);
        ctx.fillStyle = rock;
        ctx.fillRect(x - half, 20 + y, half * 2 + 1, 1);
        if (half > 1) {
          ctx.fillStyle = root;
          ctx.fillRect(x - half, 20 + y, 1, 1);
        }
      }
    });
  }
  for (const cx of [70, 236, 402]) {
    for (let k = 0; k < 7; k++) {
      // Roots leave the roof as one bundle and spread out on the way down.
      const spread = (k - 3) * 5;
      const long = 58 + Math.floor(rnd() * 42);
      wrap(cx, (x) => {
        ctx.fillStyle = k % 2 ? root : mix(root, rock, 0.5);
        for (let y = 0; y < long; y++) {
          const t = y / long;
          ctx.fillRect(Math.round(x + spread * (0.6 + t * t * 1.6) + Math.sin(y * 0.16 + k) * 2), 14 + y, t < 0.5 ? 3 : t < 0.8 ? 2 : 1, 1);
        }
      });
    }
  }
  for (const [x, foot] of [[120, 84], [304, 76], [458, 88]]) {
    ctx.fillStyle = rock;
    ctx.fillRect(x - 12, foot, 26, 3);
    ctx.fillRect(x - 8, foot + 3, 17, 2);
    crystals(ctx, x, foot - 1, theme);
  }
  return c;
}

export class Background {
  constructor(theme) {
    this.theme = theme;
    this.layers = [];
  }

  /** Draws the layers one by one; each step is short, so it can be spread over several frames. */
  *build() {
    const { theme } = this;
    const wild = theme.scene === 'forest';
    // drift: horizontal parallax. lift: height of the layer above the ground line.
    if (theme.scene === 'hall') this.layers.push({ img: wallLayer(theme), drift: 0.12, lift: 232, fill: theme.hills });
    else this.layers.push({ img: mountainLayer(theme), drift: 0.12, lift: 148, fill: theme.hills });
    yield;
    for (const [name, trees, pillars, drift, lift] of [
      ['far', { count: 20, min: 48, max: 92, seed: 3, floor: 20 }, { gap: 64, wide: 14, height: 220, seed: 4 }, 0.25, 104],
      ['mid', { count: 12, min: 60, max: 118, seed: 8, floor: 20 }, { gap: 128, wide: 26, height: 226, seed: 9 }, 0.42, 106],
      ['near', { count: 8, min: 24, max: 70, seed: 21, floor: 20 }, null, 0.6, 54],
    ]) {
      const [color, light] = [theme[name], theme[`${name}Light`]];
      const broken = theme.scene === 'dungeon';
      // Indoors, only the furthest pillars carry the roof.
      const img = wild || !pillars ? yield* treeLayer(color, light, wild ? trees : { ...trees, count: 0 })
        : yield* pillarLayer(color, light, theme, { ...pillars, broken, height: broken ? 150 : pillars.height });
      this.layers.push({ img, drift, lift: wild || !pillars ? (wild ? lift : lift - 10) : img.height - 22, fill: color });
      yield;
    }
    this.fog = fogLayer(theme.fog);
    if (theme.cave) this.cave = caveLayer(theme);
    else if (wild) {
      this.clouds = cloudLayer(theme, HIGH_CLOUDS, 50);
      yield;
      this.lowClouds = cloudLayer(theme, LOW_CLOUDS, 40);
    }
    yield;
  }

  /** The sky depends on the view size, so it is rebuilt on resize. */
  resize(w, h) {
    const { sky, orb, orbGlow, orbMark } = this.theme;
    this.sky = makeCanvas(w, h);
    const ctx = this.sky.getContext('2d');
    const band = (h * 0.8) / sky.length;
    ctx.fillStyle = sky[sky.length - 1];
    ctx.fillRect(0, 0, w, h);
    sky.forEach((color, i) => {
      const y = Math.round(i * band);
      ctx.fillStyle = color;
      if (i < sky.length - 1) ctx.fillRect(0, y, w, Math.ceil(band));
      // A thin line where two bands meet.
      if (i === 0) return;
      ctx.fillStyle = sky[i - 1];
      ctx.fillRect(0, y + 2, w, 1);
    });
    if (orb) {
      const rnd = seeded(5);
      ctx.fillStyle = '#6d6a78';
      for (let i = 0; i < (w * h) / 2600; i++) ctx.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h * 0.6), 1, 1);
    }
    if (!orb) return;
    const { halo } = this.theme;
    if (halo) for (const [r, share] of [[44, 0.75], [34, 0.5], [25, 0.2]]) disc(ctx, w * 0.78, h * 0.2, r, mix(halo, sky[1], share));
    disc(ctx, w * 0.78, h * 0.2, 21, orbGlow);
    disc(ctx, w * 0.78, h * 0.2, 17, orb);
    for (const [x, y, r] of [[-6, -5, 4], [6, 3, 5], [-4, 8, 2], [8, -8, 2], [-11, 3, 1]]) disc(ctx, w * 0.78 + x, h * 0.2 + y, r, orbMark);
  }

  draw(ctx, cam, level, time) {
    ctx.drawImage(this.sky, 0, 0);
    if (this.clouds) this.tile(ctx, this.clouds, cam.drawX * 0.06 + time * 3, Math.round(cam.h * 0.06), cam.w);
    // Layers follow the ground line, with softened vertical motion.
    const rest = Math.max(0, level.height - cam.h);
    const ground = level.height - 48 - Math.min(cam.drawY, rest);
    if (this.cave) this.tile(ctx, this.cave, cam.drawX * 0.1, 0, cam.w);
    else if (this.lowClouds) this.tile(ctx, this.lowClouds, cam.drawX * 0.09 + time, Math.round(ground - 122 - (rest - Math.min(cam.drawY, rest)) * 0.64), cam.w);
    for (const layer of this.layers) {
      const settle = (rest - Math.min(cam.drawY, rest)) * (layer.drift - 1);
      const y = Math.round(ground + settle * 0.7 - layer.lift);
      this.tile(ctx, layer.img, cam.drawX * layer.drift, y, cam.w);
      const below = y + layer.img.height;
      if (below < cam.h) {
        ctx.fillStyle = layer.fill;
        ctx.fillRect(0, below, cam.w, cam.h - below);
      }
      if (layer === this.layers[2]) this.watch(ctx, cam, Math.round(ground + settle * 0.7), time);
    }
    ctx.globalAlpha = 0.16;
    this.tile(ctx, this.fog, cam.drawX * 0.5 + time * 5, ground - 44, cam.w);
    ctx.globalAlpha = 0.1;
    this.tile(ctx, this.fog, cam.drawX * 0.8 - time * 8 + 200, ground - 30, cam.w);
    ctx.globalAlpha = 1;
  }

  /** Pairs of eyes between the trees. They blink, and shut for a while. */
  watch(ctx, cam, ground, time) {
    ctx.fillStyle = this.theme.eyes;
    for (const [at, up, pause] of EYES) {
      const t = (time + at) % (pause * 2);
      if (t > pause * 1.3 || t % 2.7 < 0.13) continue;
      const x = mod(at - Math.round(cam.drawX * 0.42), W);
      if (x > cam.w) continue;
      ctx.fillRect(x, ground - up, 2, 1);
      ctx.fillRect(x + 4, ground - up, 2, 1);
    }
  }

  tile(ctx, img, scroll, y, viewW) {
    let x = -(Math.round(scroll) % W);
    if (x > 0) x -= W;
    for (; x < viewW; x += W) ctx.drawImage(img, x, y);
  }
}

const mod = (v, n) => ((v % n) + n) % n;
