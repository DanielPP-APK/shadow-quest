import { disc, makeCanvas, mix, seeded } from './Pixels.js';

const W = 512; // every layer tiles at this width

function conifer(ctx, x, base, height, color, light) {
  const tier = 9;
  ctx.fillStyle = color;
  ctx.fillRect(x - 1, base - 8, 3, 8);
  ctx.fillRect(x, base - height - 3, 1, 4);
  for (let y = 0; y < height - 5; y++) {
    // Each row of branches hangs a little wider than the one above and ends in points.
    const step = y % tier;
    const reach = 1 + (y / height) * height * 0.17 + step * 0.75 - (y > tier ? 2 : 0);
    const half = Math.max(0, Math.round(reach));
    const yy = Math.round(base - height + y);
    ctx.fillStyle = color;
    ctx.fillRect(x - half, yy, half * 2 + 1, 1);
    if (step === tier - 1) for (let i = -half; i <= half; i += 3) ctx.fillRect(x + i, yy + 1, 1, 2);
    if (half > 2 && step > 3) {
      ctx.fillStyle = light;
      ctx.fillRect(x - half + 1, yy, Math.ceil(half * 0.5) - (step % 2), 1);
    }
  }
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
  return c;
}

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
    wrap(t.x, (x) => conifer(ctx, x, max + 6, t.h, color, light));
    yield;
  }
  ctx.fillStyle = color;
  ctx.fillRect(0, max, W, floor);
  for (let x = 0; x < W; x += 9) for (const at of [x - W, x, x + W]) disc(ctx, at, max + 2, 4 + Math.floor(rnd() * 5), color);
  return c;
}

const PUFFS = [
  [[-14, 0, 6], [-5, -4, 8], [6, -7, 9], [16, -2, 7], [24, 2, 4]],
  [[-24, 1, 5], [-15, -3, 8], [-4, -9, 10], [8, -6, 9], [18, -2, 8], [28, 2, 5]],
  [[-10, 1, 5], [-1, -3, 8], [9, 0, 6]],
];

/** Round clouds with a flat, thin foot. */
function cloudLayer(theme, places, height) {
  const c = makeCanvas(W, height);
  const ctx = c.getContext('2d');
  const shade = theme.cloudShade;
  for (const [cx, cy, kind] of places) {
    wrap(cx, (x) => {
      const puffs = PUFFS[kind];
      const from = puffs[0][0] - puffs[0][2];
      const wide = puffs.at(-1)[0] + puffs.at(-1)[2] - from;
      for (const [px, py, r] of puffs) disc(ctx, x + px, cy + py, r, shade);
      ctx.fillRect(x + from + 3, cy, wide - 6, 5);
      for (const [px, py, r] of puffs) {
        disc(ctx, x + px, cy + py, r - 1, mix(shade, theme.cloud, 0.5));
        disc(ctx, x + px - 1, cy + py - 1, r - 2, theme.cloud);
      }
      ctx.clearRect(x + from - 2, cy + 5, wide + 6, 12);
      ctx.fillStyle = shade;
      ctx.fillRect(x + from - 5, cy + 4, wide + 10, 1);
      ctx.fillRect(x + from - 10, cy + 5, wide + 14, 1);
      ctx.fillRect(x + from + 4, cy + 6, wide - 12, 1);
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
  // Clusters of crystal growing upwards on ledges of rock.
  for (const [cx, foot] of [[120, 84], [304, 76], [458, 88]]) {
    ctx.fillStyle = rock;
    ctx.fillRect(cx - 12, foot, 26, 3);
    ctx.fillRect(cx - 8, foot + 3, 17, 2);
    ctx.fillRect(cx - 3, foot + 5, 7, 2);
    for (const [dx, h, lean] of [[-7, 9, -0.3], [8, 11, 0.3], [0, 19, 0]]) {
      for (let y = 0; y < h; y++) {
        const half = Math.min(2, Math.floor((h - y) / 2));
        const x = Math.round(cx + dx + y * lean);
        ctx.fillStyle = '#3f6fc0';
        ctx.fillRect(x - half, foot - 1 - y, half * 2 + 1, 1);
        ctx.fillStyle = '#86b8f4';
        ctx.fillRect(x - half, foot - 1 - y, half ? 2 : 1, 1);
      }
    }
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
    // drift: horizontal parallax. lift: height of the layer above the ground line.
    this.layers.push({ img: mountainLayer(theme), drift: 0.12, lift: 148, fill: theme.hills });
    yield;
    for (const [name, shape, drift, lift] of [
      ['far', { count: 26, min: 40, max: 80, seed: 3, floor: 20 }, 0.25, 104],
      ['mid', { count: 17, min: 55, max: 108, seed: 8, floor: 20 }, 0.42, 106],
      ['near', { count: 9, min: 24, max: 74, seed: 21, floor: 20 }, 0.6, 54],
    ]) {
      this.layers.push({ img: yield* treeLayer(theme[name], theme[`${name}Light`], shape), drift, lift, fill: theme[name] });
    }
    this.clouds = cloudLayer(theme, HIGH_CLOUDS, 50);
    yield;
    if (theme.cave) this.cave = caveLayer(theme);
    else this.lowClouds = cloudLayer(theme, LOW_CLOUDS, 40);
    yield;
  }

  /** The sky depends on the view size, so it is rebuilt on resize. */
  resize(w, h) {
    const { sky, orb, orbGlow } = this.theme;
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
    if (this.theme.motes === 'firefly') {
      const rnd = seeded(5);
      ctx.fillStyle = '#dfe4ff';
      for (let i = 0; i < (w * h) / 1300; i++) ctx.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h * 0.6), 1, 1);
    }
    const { halo } = this.theme;
    if (halo) for (const [r, share] of [[44, 0.75], [34, 0.5], [25, 0.2]]) disc(ctx, w * 0.78, h * 0.2, r, mix(halo, sky[1], share));
    disc(ctx, w * 0.78, h * 0.2, 17, orbGlow);
    disc(ctx, w * 0.78, h * 0.2, 12, orb);
  }

  draw(ctx, cam, level, time) {
    ctx.drawImage(this.sky, 0, 0);
    this.tile(ctx, this.clouds, cam.drawX * 0.06 + time * 3, Math.round(cam.h * 0.06), cam.w);
    // Layers follow the ground line, with softened vertical motion.
    const rest = Math.max(0, level.height - cam.h);
    const ground = level.height - 48 - Math.min(cam.drawY, rest);
    if (this.cave) this.tile(ctx, this.cave, cam.drawX * 0.1, 0, cam.w);
    else this.tile(ctx, this.lowClouds, cam.drawX * 0.09 + time, Math.round(ground - 122 - (rest - Math.min(cam.drawY, rest)) * 0.64), cam.w);
    for (const layer of this.layers) {
      const settle = (rest - Math.min(cam.drawY, rest)) * (layer.drift - 1);
      const y = Math.round(ground + settle * 0.7 - layer.lift);
      this.tile(ctx, layer.img, cam.drawX * layer.drift, y, cam.w);
      const below = y + layer.img.height;
      if (below < cam.h) {
        ctx.fillStyle = layer.fill;
        ctx.fillRect(0, below, cam.w, cam.h - below);
      }
    }
  }

  tile(ctx, img, scroll, y, viewW) {
    let x = -(Math.round(scroll) % W);
    if (x > 0) x -= W;
    for (; x < viewW; x += W) ctx.drawImage(img, x, y);
  }
}
