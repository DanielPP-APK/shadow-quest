import { TILE } from '../core/Physics.js';
import { ROWS, TRAP } from '../levels/Level.js';
import { Background } from './Background.js';
import { createSprites } from './Sprites.js';
import { THEMES } from './Themes.js';
import { drawPlank, renderLevel, spikes, trapBase } from './TileArt.js';

const TARGET_HEIGHT = 224; // game pixels visible vertically on a landscape screen
const MIN_WIDTH = 220; // and at least this many horizontally on a portrait one
const MOTES = 16;

export class Renderer {
  constructor(canvas, camera) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.camera = camera;
    this.time = 0;
    this.iris = 1; // 0 = black, 1 = fully open
    this.motes = Array.from({ length: MOTES }, (_, i) => ({ x: (i * 97) % 600, y: (i * 53) % 260, seed: i * 1.7 }));
    this.low = false; // low power: leave out decoration that moves
    this.sprites = createSprites();
    this.themes = {}; // art is built once per theme
    this.maps = new Map(); // level -> its picture, for this one and the prepared ones
    this.jobs = new Map(); // level -> drawing work still to do
  }

  /** Fit the window using whole device pixels per game pixel, so art stays sharp. */
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(this.canvas.parentElement.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.parentElement.clientHeight * dpr));
    const scale = Math.max(1, Math.min(Math.round(h / TARGET_HEIGHT), Math.floor(w / MIN_WIDTH)));
    const viewW = Math.ceil(w / scale);
    const viewH = Math.ceil(h / scale);
    this.canvas.style.width = `${(viewW * scale) / dpr}px`;
    this.canvas.style.height = `${(viewH * scale) / dpr}px`;
    if (viewW === this.camera.w && viewH === this.camera.h && this.sized) return;
    this.sized = true;
    this.canvas.width = viewW;
    this.canvas.height = viewH;
    this.ctx.imageSmoothingEnabled = false;
    this.camera.resize(viewW, viewH);
    this.art?.background.resize(viewW, viewH);
  }

  setWorld(world) {
    const { level } = world;
    const before = this.world?.level;
    this.world = world;
    if (!this.maps.has(level)) for (const _ of this.jobs.get(level) ?? this.build(level));
    this.jobs.clear();
    // Each picture takes several megabytes: keep this one and the last, for the way back.
    for (const old of this.maps.keys()) if (old !== level && old !== before) this.maps.delete(old);
    this.art = this.themes[level.theme];
    this.art.background.resize(this.camera.w, this.camera.h);
    this.tiles = this.maps.get(level);
  }

  *build(level) {
    const theme = THEMES[level.theme];
    if (!this.themes[level.theme]) {
      const background = new Background(theme);
      yield* background.build();
      this.themes[level.theme] = { theme, background, sprites: this.sprites };
    }
    this.maps.set(level, yield* renderLevel(level, theme));
  }

  /** Levels that may come next: `work` draws them a little at a time. */
  prepare(levels) {
    for (const level of levels) if (!this.maps.has(level)) this.jobs.set(level, this.build(level));
  }

  work(ms) {
    if (!this.jobs.size) return;
    const end = performance.now() + ms;
    for (const [level, job] of this.jobs) {
      while (!job.next().done) if (performance.now() >= end) return;
      this.jobs.delete(level);
    }
  }

  draw(dt, showPlayer) {
    this.time += dt;
    const { ctx, camera: cam, world } = this;
    const { level } = world;
    const { background, sprites } = this.art;
    background.draw(ctx, cam, level, this.time);

    ctx.drawImage(this.tiles, -cam.drawX, -cam.drawY);
    this.drawTraps(level, world.time);
    this.drawPlatforms(world);
    this.drawMarkers(world, sprites);
    this.drawCoins(world, sprites);
    this.drawEnemies(world, sprites);
    if (showPlayer) this.drawPlayer(world.player, sprites.hero);
    this.particles.draw(ctx, cam);
    if (!this.low) this.drawMotes();
    if (this.iris < 1) this.drawIris(world.player);
  }

  onScreen(x, w) {
    return x + w > this.camera.drawX && x < this.camera.drawX + this.camera.w;
  }

  drawTraps(level, time) {
    const { ctx, camera: cam } = this;
    const from = Math.max(0, Math.floor(cam.drawX / TILE));
    const to = Math.min(level.cols - 1, Math.ceil((cam.drawX + cam.w) / TILE));
    for (let col = from; col <= to; col++) {
      for (let row = 0; row < ROWS; row++) {
        if (level.at(col, row) !== TRAP) continue;
        const x = col * TILE - cam.drawX;
        const y = row * TILE - cam.drawY;
        spikes(ctx, x, y, level.trapExtension(col, time), this.art.theme);
        trapBase(ctx, x, y);
      }
    }
  }

  drawPlatforms(world) {
    const { ctx, camera: cam } = this;
    for (const p of world.platforms) {
      if (!this.onScreen(p.x, p.w)) continue;
      const x = Math.round(p.x) - cam.drawX;
      const y = Math.round(p.y) - cam.drawY;
      if (p.kind === 'mover') {
        drawPlank(ctx, x, y, p.w, this.art.theme);
        ctx.fillStyle = '#80652d';
        ctx.fillRect(x + 1, y + 3, 3, 3);
        ctx.fillRect(x + p.w - 4, y + 3, 3, 3);
      } else if (p.active) {
        const shake = p.timer > 0 ? Math.round(Math.sin(this.time * 60)) : 0;
        drawPlank(ctx, x + shake, y, p.w, this.art.theme);
        ctx.fillStyle = '#0a090e';
        for (let i = 5; i < p.w - 3; i += 11) {
          ctx.fillRect(x + shake + i, y + 1, 1, 4);
          ctx.fillRect(x + shake + i + 1, y + 4, 1, 4);
        }
      } else if (p.timer < 0.5 && Math.floor(this.time * 12) % 2) {
        ctx.fillStyle = this.art.theme.woodLight;
        for (let i = 0; i < p.w; i += 4) ctx.fillRect(x + i, y, 2, 1);
      }
    }
  }

  drawMarkers(world, sprites) {
    const { ctx, camera: cam } = this;
    world.level.checkpoints.forEach((cp, i) => {
      if (!this.onScreen(cp.x - 20, 56)) return;
      const x = cp.x - cam.drawX;
      const y = cp.y + TILE - 30 - cam.drawY;
      const lit = i <= world.checkpoint;
      if (lit) this.glow(x + 8, y + 7, 22 + Math.round(Math.sin(this.time * 5)), '#e0501a');
      ctx.drawImage(lit ? sprites.lanternOn : sprites.lanternOff, x, y);
    });
    const e = world.level.exit;
    if (this.onScreen(e.x - 40, 90)) {
      const x = e.x + 5 - cam.drawX;
      const y = e.y + 28 - cam.drawY;
      this.glow(x, y - 22, 38 + Math.round(Math.sin(this.time * 3) * 2), '#a01430');
      ctx.drawImage(sprites.portal[Math.floor(this.time * 12) % 12], x - 20, y - 48);
    }
  }

  glow(x, y, r, color) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.13;
    for (let k = 0; k < 2; k++) {
      const rr = k ? Math.round(r * 0.62) : r;
      for (let dy = -rr; dy <= rr; dy += 2) {
        const half = Math.round(Math.sqrt(rr * rr - dy * dy));
        ctx.fillRect(x - half, y + dy, half * 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  drawCoins(world, sprites) {
    const { ctx, camera: cam } = this;
    for (const c of world.coins) {
      if (!this.onScreen(c.x, c.w)) continue;
      let y = c.y + Math.sin(this.time * 3 + c.x * 0.05) * 1.5;
      let speed = 7;
      if (c.collected) {
        // A quick spinning hop, then gone.
        if (c.popTime > 0.35) continue;
        y = c.y - Math.sin((c.popTime / 0.35) * Math.PI * 0.6) * 22;
        speed = 24;
      }
      const frame = sprites.coin[Math.floor(this.time * speed + c.x * 0.02) % 4];
      ctx.drawImage(frame, c.x - cam.drawX, Math.round(y) - cam.drawY);
    }
  }

  drawEnemies(world, sprites) {
    const { ctx, camera: cam } = this;
    for (const e of world.enemies) {
      if (!this.onScreen(e.x - 4, 20) || e.deadTime > 0.4) continue;
      const set = sprites[e.kind];
      let img = set.flat;
      if (e.alive) img = set.frames[!e.grounded || Math.floor(e.anim * 4) % 2 ? 1 : 0][e.dir < 0 ? 'left' : 'right'];
      ctx.drawImage(img, Math.round(e.x + 6 - img.width / 2) - cam.drawX, Math.round(e.y + 10) - img.height - cam.drawY);
    }
  }

  drawPlayer(p, hero) {
    if (p.state === 'respawning') return;
    const { ctx, camera: cam } = this;
    let frame = hero.idle;
    if (p.state === 'dead') frame = hero.fall;
    else if (!p.grounded) frame = p.vy < 0 ? hero.jump : hero.fall;
    else if (p.runTime > 0) frame = hero.run[Math.floor(p.runTime * 11) % 4];
    else if (this.time % 3 < 0.14) frame = hero.blink;

    const hurtFlash = p.stun > 0 || (p.state === 'dead' && p.timer > 1.15);
    if (!hurtFlash && p.invincible > 0 && p.state === 'alive' && Math.floor(this.time * 16) % 2) return;

    const bob = p.runTime > 0 && Math.floor(p.runTime * 11) % 2 ? -1 : 0;
    // The art is 18 by 23 around a body of 9 by 16: feet on the ground, room for the hood above.
    const x = Math.round(p.x) - cam.drawX - (p.facing > 0 ? 4 : 5);
    const y = Math.round(p.y) - cam.drawY - 7 + bob;
    if (p.state === 'exiting') ctx.globalAlpha = Math.max(0, Math.min(1, p.timer / 0.6));
    this.drawScarf(p, x, y);
    const right = p.facing > 0;
    ctx.drawImage(hurtFlash ? (right ? frame.flashRight : frame.flashLeft) : (right ? frame.right : frame.left), x - ((right ? frame.padX : frame.mirrorX) ?? 0), y - (frame.padY ?? 0));
    ctx.globalAlpha = 1;
  }

  /** Two loose scarf tails that stream behind the hero. */
  drawScarf(p, x, y) {
    const { ctx } = this;
    const neckX = x + (p.facing > 0 ? 4 : 12);
    const wind = Math.min(1, Math.abs(p.vx) / 110);
    const rise = Math.max(-1, Math.min(1, p.vy / 260));
    for (let i = 0; i < 7; i++) {
      const sag = (1 - wind) * i * 0.9 - rise * i * 0.8;
      const wave = Math.sin(this.time * 11 - i * 0.9) * (0.4 + wind) * i * 0.22;
      const sx = neckX - p.facing * Math.round(i * (0.45 + wind * 0.75));
      ctx.fillStyle = i > 4 ? '#3a0406' : '#7a1014';
      ctx.fillRect(sx, y + 13 + Math.round(sag + wave), 2, 2);
    }
  }

  /** Drifting leaves by day, fireflies at dusk. */
  drawMotes() {
    const { ctx, camera: cam, art } = this;
    ctx.fillStyle = art.theme.mote;
    const firefly = art.theme.motes === 'firefly';
    for (const m of this.motes) {
      const t = this.time;
      const fx = firefly ? m.x + Math.sin(t * 0.6 + m.seed) * 22 : m.x - t * (12 + (m.seed % 5)) + Math.sin(t + m.seed) * 9;
      const fy = firefly ? m.y + Math.sin(t * 0.9 + m.seed * 2) * 14 : m.y + t * (9 + (m.seed % 4));
      const x = mod(fx - cam.drawX * 0.9, cam.w + 20) - 10;
      const y = mod(fy - cam.drawY * 0.9, cam.h + 20) - 10;
      if (firefly) {
        const glow = Math.sin(t * 2.2 + m.seed * 3);
        if (glow < -0.3) continue;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1);
        ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3);
        ctx.globalAlpha = 1;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      } else {
        ctx.fillRect(Math.round(x), Math.round(y), Math.sin(t * 4 + m.seed) > 0 ? 2 : 1, 1);
      }
    }
  }

  drawIris(p) {
    const { ctx, camera: cam } = this;
    const x = Math.round(p.x + p.w / 2) - cam.drawX;
    const y = Math.round(p.y + p.h / 2) - cam.drawY;
    const r = Math.max(0, this.iris) * Math.hypot(Math.max(x, cam.w - x), Math.max(y, cam.h - y));
    ctx.fillStyle = '#07060a';
    for (let row = 0; row < cam.h; row += 2) {
      const d = row - y;
      const half = r > Math.abs(d) ? Math.round(Math.sqrt(r * r - d * d)) : -1;
      if (half < 0) {
        ctx.fillRect(0, row, cam.w, 2);
      } else {
        ctx.fillRect(0, row, Math.max(0, x - half), 2);
        ctx.fillRect(x + half, row, cam.w, 2);
      }
    }
  }
}

const mod = (v, n) => ((v % n) + n) % n;
