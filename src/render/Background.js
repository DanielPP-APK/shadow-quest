import { disc, makeCanvas, seeded } from './Pixels.js';

const W = 512; // every layer tiles at this width

function conifer(ctx, x, base, height, color, light) {
  const tiers = Math.max(3, Math.round(height / 15));
  const tier = height / tiers;
  ctx.fillStyle = color;
  ctx.fillRect(x - 1, base - 6, 3, 6);
  for (let i = 0; i < tiers; i++) {
    const top = base - height + i * tier;
    const reach = 3 + (i + 1) * (height / tiers) * 0.32;
    for (let y = 0; y < tier + 3; y++) {
      const half = Math.max(0, Math.round((y / (tier + 3)) * reach));
      const yy = Math.round(top + y);
      if (yy >= base - 4) break;
      ctx.fillStyle = color;
      ctx.fillRect(x - half, yy, half * 2 + 1, 1);
      if (half > 1) {
        ctx.fillStyle = light;
        ctx.fillRect(x - half, yy, Math.ceil(half * 0.55), 1);
      }
    }
  }
}

/** Draw something three times so it wraps around the tile edge. */
const wrap = (x, draw) => [x - W, x, x + W].forEach(draw);

function hillLayer(color, height, amplitude, seed) {
  const c = makeCanvas(W, height);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  for (let x = 0; x < W; x++) {
    const a = (x / W) * Math.PI * 2;
    const y = Math.sin(a * 2 + seed) * 0.5 + Math.sin(a * 5 + seed * 2) * 0.3 + Math.sin(a * 11) * 0.12;
    const top = Math.round((height - amplitude) / 2 + (y * amplitude) / 2);
    ctx.fillRect(x, top, 1, height - top);
  }
  return c;
}

function treeLayer(color, light, { count, min, max, seed, floor }) {
  const c = makeCanvas(W, max + floor);
  const ctx = c.getContext('2d');
  const rnd = seeded(seed);
  const trees = [];
  for (let i = 0; i < count; i++) {
    trees.push({ x: Math.round(((i + rnd() * 0.8) / count) * W), h: min + rnd() * (max - min) });
  }
  trees.sort((a, b) => b.h - a.h);
  for (const t of trees) wrap(t.x, (x) => conifer(ctx, x, max + 6, t.h, color, light));
  ctx.fillStyle = color;
  ctx.fillRect(0, max, W, floor);
  for (let x = 0; x < W; x += 9) wrap(x, (xx) => disc(ctx, xx, max + 2, 4 + Math.floor(rnd() * 5), color));
  return c;
}

function cloudLayer(theme) {
  const c = makeCanvas(W, 90);
  const ctx = c.getContext('2d');
  const rnd = seeded(12);
  for (let i = 0; i < 5; i++) {
    const x = Math.round(i * 104 + rnd() * 40);
    const y = Math.round(24 + rnd() * 46);
    const puffs = [[-16, 3, 5], [-8, -1, 8], [2, -4, 10], [13, 0, 8], [21, 4, 4]];
    for (const [color, dy] of [[theme.cloudShade, 2], [theme.cloud, 0]]) {
      wrap(x, (xx) => {
        for (const [px, py, r] of puffs) disc(ctx, xx + px, y + py + dy, r, color);
      });
    }
    wrap(x, (xx) => ctx.clearRect(Math.round(xx) - 30, Math.round(y) + 7, 62, 12));
  }
  return c;
}

export class Background {
  constructor(theme) {
    this.theme = theme;
    // drift: horizontal parallax. lift: height of the layer above the ground line.
    this.layers = [
      { img: hillLayer(theme.hills, 110, 60, 1.3), drift: 0.12, lift: 118, fill: theme.hills },
      { img: treeLayer(theme.far, theme.farLight, { count: 26, min: 40, max: 80, seed: 3, floor: 20 }), drift: 0.25, lift: 104, fill: theme.far },
      { img: treeLayer(theme.mid, theme.midLight, { count: 17, min: 55, max: 108, seed: 8, floor: 20 }), drift: 0.42, lift: 106, fill: theme.mid },
      { img: treeLayer(theme.near, theme.nearLight, { count: 9, min: 24, max: 74, seed: 21, floor: 20 }), drift: 0.6, lift: 54, fill: theme.near },
    ];
    this.clouds = cloudLayer(theme);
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
      if (i === 0) return;
      // Dithered seam between two bands.
      for (let x = 0; x < w; x += 2) {
        ctx.fillRect(x, y - 1, 1, 1);
        ctx.fillRect(x + 1, y - 2, 1, 1);
        if (x % 4 === 0) ctx.fillRect(x, y - 4, 1, 1);
      }
    });
    if (this.theme.motes === 'firefly') {
      const rnd = seeded(5);
      ctx.fillStyle = '#dfe4ff';
      for (let i = 0; i < (w * h) / 1300; i++) ctx.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h * 0.6), 1, 1);
    }
    disc(ctx, w * 0.78, h * 0.2, 17, orbGlow);
    disc(ctx, w * 0.78, h * 0.2, 12, orb);
  }

  draw(ctx, cam, level, time) {
    ctx.drawImage(this.sky, 0, 0);
    this.tile(ctx, this.clouds, cam.drawX * 0.06 + time * 3, Math.round(cam.h * 0.06), cam.w);
    // Layers follow the ground line, with softened vertical motion.
    const rest = Math.max(0, level.height - cam.h);
    const ground = level.height - 48 - Math.min(cam.drawY, rest);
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
