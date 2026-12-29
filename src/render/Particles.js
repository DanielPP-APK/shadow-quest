import { pointsLabel } from './Sprites.js';

const POOL = 160;
const LABELS = 12;

/** Fixed-size pools: nothing is allocated while playing. */
export class Particles {
  constructor() {
    this.items = Array.from({ length: POOL }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, size: 1, color: '' }));
    this.next = 0;
    this.few = false; // low power: a third of the sparks
    this.labels = Array.from({ length: LABELS }, () => ({ life: 0, x: 0, y: 0, img: null }));
    this.nextLabel = 0;
    this.images = { 10: pointsLabel('+10', '#ffe27a'), 50: pointsLabel('+50', '#b4f070'), 80: pointsLabel('+80', '#d9b8ff') };
  }

  clear() {
    for (const p of this.items) p.life = 0;
    for (const l of this.labels) l.life = 0;
  }

  burst(x, y, count, colors, { speed = 70, gravity = 260, life = 0.5, up = 30 } = {}) {
    const n = this.few ? Math.ceil(count / 3) : count;
    for (let i = 0; i < n; i++) {
      const p = this.items[this.next];
      this.next = (this.next + 1) % POOL;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s - up;
      p.g = gravity;
      p.life = life * (0.6 + Math.random() * 0.4);
      p.size = Math.random() < 0.4 ? 2 : 1;
      p.color = colors[i % colors.length];
    }
  }

  label(x, y, points) {
    const l = this.labels[this.nextLabel];
    this.nextLabel = (this.nextLabel + 1) % LABELS;
    l.img = this.images[points];
    l.x = x - 6;
    l.y = y - 10;
    l.life = 0.8;
  }

  update(dt) {
    for (const p of this.items) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const l of this.labels) {
      if (l.life <= 0) continue;
      l.life -= dt;
      l.y -= 26 * dt;
    }
  }

  draw(ctx, cam) {
    for (const p of this.items) {
      if (p.life <= 0) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x) - cam.drawX, Math.round(p.y) - cam.drawY, p.size, p.size);
    }
    for (const l of this.labels) {
      if (l.life > 0 && l.img) ctx.drawImage(l.img, Math.round(l.x) - cam.drawX, Math.round(l.y) - cam.drawY);
    }
  }
}
