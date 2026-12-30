import { makeCanvas } from '../../render/Pixels.js';
import { Renderer } from '../../render/Renderer.js';
import { folkSprites, hatRise, heroSprites, monsterSprites, SWING_STEPS } from '../../render/Sprites.js';
import { CLASSES } from '../data/classes.js';
import { MONSTERS } from '../data/monsters.js';
import { NPCS } from '../data/zones.js';
import { pixelText } from './PixelText.js';

/** A frame of one colour that closes in from the edges of the screen in five soft steps. */
function edgeShade(w, h, [r, g, b], reach) {
  const c = makeCanvas(Math.ceil(w / 2), Math.ceil(h / 2));
  const ctx = c.getContext('2d');
  const image = ctx.createImageData(c.width, c.height);
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const far = Math.hypot((x / c.width - 0.5) * 2, (y / c.height - 0.5) * 2);
      const step = Math.min(5, Math.floor(((far - 1.42 + reach) / reach) * 5 + ((x + y) % 2) * 0.35));
      if (step > 0) image.data.set([r, g, b, step * 40], (y * c.width + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return c;
}

/** Draws the online world on top of the classic renderer's tiles, sky and light effects. */
export class RpgRenderer extends Renderer {
  constructor(canvas, camera) {
    super(canvas, camera);
    this.effects = [];
    this.labels = [];
    this.heroes = {};
    for (const id of Object.keys(NPCS)) this.heroes[id] = folkSprites(id);
    this.geared = {};
    this.monsters = {}; // drawn when first met
    this.danger = 0; // how red the edges of the screen are
  }

  resize() {
    super.resize();
    const { w, h } = this.camera;
    if (this.edges?.w === w && this.edges.h === h) return;
    this.edges = { w, h, dark: edgeShade(w, h, [4, 3, 7], 0.75), red: edgeShade(w, h, [120, 0, 8], 0.8) };
  }

  /** view: { map, me, players, mobs, npcMark(id) } */
  setView(view) {
    this.view = view;
    this.effects.length = 0;
    this.labels.length = 0;
    this.setWorld({ level: view.map.level });
  }

  label(text, x, y, color, life = 0.9) {
    this.labels.push({ img: pixelText(text, color), x, y, life });
    if (this.labels.length > 40) this.labels.shift();
  }

  effect(e) {
    this.effects.push({ age: 0, life: 0.35, ...e });
    if (this.effects.length > 60) this.effects.shift();
  }

  draw(dt) {
    this.time += dt;
    const { ctx, camera: cam, view } = this;
    this.art.background.draw(ctx, cam, view.map.level, this.time);
    ctx.drawImage(this.tiles, -cam.drawX, -cam.drawY);
    this.drawPortals(view.map.portals);
    for (const n of view.map.npcs) this.drawNpc(n, view.npcMark?.(n.id));
    for (const m of view.mobs.values()) this.drawMob(m);
    for (const p of view.players.values()) this.drawHero(p, false);
    if (view.me) this.drawHero(view.me, true);
    this.drawEffects(dt);
    this.particles.draw(ctx, cam);
    for (const l of this.labels) {
      l.life -= dt;
      l.y -= 22 * dt;
      if (l.life > 0) ctx.drawImage(l.img, Math.round(l.x - l.img.width / 2) - cam.drawX, Math.round(l.y) - cam.drawY);
    }
    this.labels = this.labels.filter((l) => l.life > 0);
    if (!this.low) this.drawMotes();
    this.drawEdges(dt);
    if (this.iris < 1 && view.me) this.drawIris(view.me);
  }

  /** Darkness at the edges; it turns red while a boss gathers its strength. */
  drawEdges(dt) {
    const { ctx, edges } = this;
    if (!edges) return;
    this.danger = Math.max(0, this.danger - dt * 1.6);
    if (this.danger > 0) {
      ctx.globalAlpha = this.danger * 0.8;
      ctx.drawImage(edges.red, 0, 0, edges.red.width * 2, edges.red.height * 2);
    }
    if (!this.low) {
      ctx.globalAlpha = 0.6;
      ctx.drawImage(edges.dark, 0, 0, edges.dark.width * 2, edges.dark.height * 2);
    }
    ctx.globalAlpha = 1;
  }

  text(text, x, y, color) {
    const img = pixelText(text, color);
    this.ctx.drawImage(img, Math.round(x - img.width / 2) - this.camera.drawX, Math.round(y) - this.camera.drawY);
  }

  bar(x, y, w, share, color) {
    const { ctx, camera: cam } = this;
    const left = Math.round(x - w / 2) - cam.drawX;
    const top = Math.round(y) - cam.drawY;
    ctx.fillStyle = '#0a090e';
    ctx.fillRect(left - 1, top - 1, w + 2, 4);
    ctx.fillStyle = color;
    ctx.fillRect(left, top, Math.max(1, Math.round(w * share)), 2);
  }

  drawPortals(portals) {
    const { ctx, camera: cam } = this;
    for (const p of portals) {
      if (!this.onScreen(p.x - 45, 90)) continue;
      this.glow(Math.round(p.x) - cam.drawX, p.y - 22 - cam.drawY, 38 + Math.round(Math.sin(this.time * 3) * 2), '#a01430');
      ctx.drawImage(this.art.sprites.portal[Math.floor(this.time * 12) % 12], Math.round(p.x) - 20 - cam.drawX, p.y - 48 - cam.drawY);
    }
  }

  drawNpc(n, mark) {
    if (!this.onScreen(n.x - 40, 90)) return;
    const { ctx, camera: cam } = this;
    const set = this.heroes[n.id];
    const frame = (this.time + n.x) % 3.4 < 0.14 ? set.blink : set.idle;
    const right = !this.view.me || this.view.me.x > n.x;
    const img = right ? frame.right : frame.left;
    ctx.drawImage(img, Math.round(n.x) + 5 - (img.width >> 1) - cam.drawX, n.y - img.height - cam.drawY);
    this.text(NPCS[n.id].name, n.x + 4, n.y - 42, '#a8b87a');
    if (mark) this.text(mark, n.x + 4, n.y - 52 + Math.round(Math.sin(this.time * 5)), '#e8c060');
  }

  drawMob(m) {
    const def = MONSTERS[m.kind];
    const scale = def.scale ?? 1;
    if (!this.onScreen(m.x - 30, 60 + 16 * scale)) return;
    const { ctx, camera: cam } = this;
    const frames = (this.monsters[m.kind] ??= monsterSprites(m.kind));
    const img = frames[Math.floor(this.time * (def.boss ? 2.6 : 4) + m.id) % 2][m.dir < 0 ? 'left' : 'right'];
    const mid = m.x + 6 * scale;
    const shake = m.windup ? Math.round(Math.sin(this.time * 50) * 2) : 0;
    const x = Math.round(mid - img.width / 2) - cam.drawX + shake;
    const foot = Math.round(m.y + 10 * scale) - cam.drawY;
    const y = foot - img.height;
    if (m.gone) return this.dissolve(img, x, foot, m.gone, def.blood);
    if (def.boss && !this.low) this.smoke(mid - cam.drawX, foot, img, def.blood[0]);
    if (m.windup) {
      this.danger = Math.min(1, this.danger + 0.06);
      // A clear warning of where the slam will reach.
      ctx.fillStyle = Math.floor(this.time * 10) % 2 ? '#ff2a2a' : '#ffb03a';
      ctx.fillRect(Math.round(mid) - 92 - cam.drawX, foot - 1, 184, 2);
    }
    ctx.drawImage(img, x, y);
    if (m.flash > 0) {
      ctx.globalAlpha = 0.5;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(img, x, y);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
    if (m.slow) {
      ctx.fillStyle = '#9be8ff';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + ((i * 7 + 3) % img.width), foot - 3 - ((i * 5) % 6), 2, 2);
    }
    const top = m.y + 10 * scale - img.height;
    if (m.hp < 100 || def.boss) this.bar(mid, top - 5, Math.round(12 * Math.min(3, scale)) + 4, m.hp / 100, '#b81420');
    if (def.boss || (this.view.me && Math.abs(m.x - this.view.me.x) < 70)) {
      const gap = this.view.level ? def.level - this.view.level : 0;
      this.text(`${def.name} ${def.level}`, mid, top - 15, gap > 3 ? '#ff6a5a' : gap < -5 ? '#8f8a94' : def.boss ? '#e8c878' : '#e6dfc8');
    }
  }

  /** A beaten monster comes apart from the top down, while its blood sinks into the ground. */
  dissolve(img, x, foot, t, [blood]) {
    const { ctx } = this;
    const left = Math.round(img.height * (1 - t));
    // Every second column falls behind, so the edge looks torn.
    for (let i = 0; i < img.width; i += 3) {
      const h = Math.min(img.height, Math.max(0, left + ((i * 7) % 11) - 5));
      if (h) ctx.drawImage(img, i, img.height - h, 3, h, x + i, foot - h, 3, h);
    }
    ctx.fillStyle = blood;
    const half = Math.round(img.width * 0.5 * Math.min(1, t * 2));
    ctx.fillRect(x + (img.width >> 1) - half, foot - 1, half * 2, 1);
  }

  /** Dark smoke with a few sparks behind a boss. */
  smoke(mid, foot, img, spark) {
    const { ctx } = this;
    for (let i = 0; i < 12; i++) {
      const t = (this.time * 0.45 + i / 12) % 1;
      const size = i % 4 ? 2 + Math.round((1 - t) * 5) : 1;
      ctx.fillStyle = i % 4 ? '#0a090e' : spark;
      const x = mid + (((i * 37) % 100) / 100 - 0.5) * img.width * 0.95 + Math.sin(t * 5 + i) * 4;
      ctx.fillRect(Math.round(x - size / 2), Math.round(foot - 6 - t * (img.height + 12)), size, size);
    }
  }

  /** p looks like a classic Player, plus: id, cls, level, hp, guild, swing, dead. */
  drawHero(p, mine) {
    if (!this.onScreen(p.x - 40, 90)) return;
    if (!p.dead) {
      this.scarf = CLASSES[p.cls].colors;
      this.drawPlayer(p, this.lookOf(p));
    }
    const x = p.x + 4.5;
    if (p.dead) {
      // A gravestone.
      const left = Math.round(x) - this.camera.drawX;
      const top = Math.round(p.y) - this.camera.drawY;
      for (const [dx, dy, w, h, color] of [[-6, 3, 12, 13, '#0a090e'], [-5, 4, 10, 12, '#4f5853'], [-5, 4, 2, 12, '#727a6d'], [-1, 6, 2, 7, '#1b1f20'], [-3, 8, 6, 1, '#1b1f20']]) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(left + dx, top + dy, w, h);
      }
    }
    const y = p.y - (p.dead ? 0 : hatRise(p.armor));
    if (!mine) this.bar(x, y - 11, 18, p.hp / 100, '#7a9a3a');
    this.text(p.id, x, y - (mine ? 17 : 21), mine ? '#e8c060' : this.view.party?.has(p.id) ? '#8aa4d8' : '#e6dfc8');
    if (p.guild) this.text(`<${p.guild}>`, x, y - (mine ? 25 : 29), '#8f9a86');
  }

  /** The hero's pictures in the armor and with the weapon they use, at the current step of a swing. */
  lookOf(p) {
    const step = p.weapon && p.swing > 0 ? 1 + Math.min(SWING_STEPS - 1, Math.max(0, Math.floor((1 - p.swing / 0.22) * SWING_STEPS))) : 0;
    const key = `${p.cls} ${p.weapon} ${p.armor} ${step}`;
    return (this.geared[key] ??= heroSprites(p.cls, p.weapon, p.armor, step));
  }

  /** The scarf follows the class colour. */
  drawScarf(p, x, y) {
    const { ctx } = this;
    const neckX = x + (p.facing > 0 ? 4 : 12);
    const wind = Math.min(1, Math.abs(p.vx) / 110);
    const rise = Math.max(-1, Math.min(1, p.vy / 260));
    for (let i = 0; i < 7; i++) {
      const sag = (1 - wind) * i * 0.9 - rise * i * 0.8;
      const wave = Math.sin(this.time * 11 - i * 0.9) * (0.4 + wind) * i * 0.22;
      ctx.fillStyle = i > 4 ? this.scarf.R : this.scarf.r;
      ctx.fillRect(neckX - p.facing * Math.round(i * (0.45 + wind * 0.75)), y + 13 + Math.round(sag + wave), 2, 2);
    }
  }

  drawEffects(dt) {
    const { ctx, camera: cam } = this;
    for (const e of this.effects) {
      e.age += dt;
      const t = Math.min(1, e.age / e.life);
      if (t >= 1) continue;
      const x = Math.round(e.x) - cam.drawX;
      const y = Math.round(e.y) - cam.drawY;
      if (e.kind === 'arc') {
        // A crescent: dark blood outside, the skill's colour, and a pale edge that leads.
        for (const [color, grow] of [['#3a0408', 3], [e.color, 0], ['#ffe6d8', -2]]) {
          ctx.fillStyle = color;
          for (let i = 0; i < 20; i++) {
            const a = -1.5 + (i / 19) * 2.6;
            if (a > -1.5 + t * 3.4) break;
            const size = Math.round(Math.sin((i / 19) * Math.PI) * 5 * (1 - t * 0.7)) + grow;
            if (size <= 0) continue;
            const r = e.r - Math.abs(i - 10) * 0.4 - size / 2;
            ctx.fillRect(x + Math.round(Math.cos(a) * r) * e.f, y + Math.round(Math.sin(a) * r * 0.7) - (size >> 1), size, size);
          }
        }
      } else if (e.kind === 'ring') {
        // Flames that run outwards over the ground, with marks burnt behind them.
        const r = e.r * (0.25 + t * 0.75);
        const size = Math.max(1, Math.round((1 - t) * 4));
        const n = Math.round(24 + r * 0.6);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const px = x + Math.round(Math.cos(a) * r);
          const py = y + Math.round(Math.sin(a) * r * 0.55);
          const tall = size + ((i * 5) % 4) * (t < 0.7 ? 2 : 0);
          ctx.fillStyle = '#12060c';
          ctx.fillRect(px - 1, py - tall - 1, size + 2, tall + 3);
          ctx.fillStyle = e.color;
          ctx.fillRect(px, py - tall, size, tall + 1);
          if (i % 3 === 0) ctx.fillRect(x + Math.round(Math.cos(a) * r * 0.6), y + Math.round(Math.sin(a) * r * 0.33), 2, 1);
        }
      } else if (e.kind === 'bolt') {
        // A dark ball with a burning heart and a ragged tail.
        for (let i = 6; i >= 0; i--) {
          const k = Math.max(0, t - i * 0.045);
          const size = Math.max(1, (e.big ? 9 : 6) - i);
          const px = Math.round(x + (e.tx - e.x) * k - size / 2);
          const py = Math.round(y + (e.ty - e.y) * k - size / 2 + (i % 2 ? 1 : -1) * (i > 2 ? 1 : 0));
          ctx.fillStyle = '#12060c';
          ctx.fillRect(px - 1, py - 1, size + 2, size + 2);
          ctx.fillStyle = e.color;
          ctx.fillRect(px, py, size, size);
          if (i) continue;
          ctx.fillStyle = '#fff2e0';
          ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
        }
      } else if (e.kind === 'wave') {
        // Jagged stone breaks out of the ground on both sides.
        const reach = 92 * t;
        for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
          const h = Math.round((1 - t) * (20 - i * 3));
          const at = x + Math.round(side * (reach - i * 8));
          if (h <= 0 || reach < i * 8) continue;
          for (const [color, half] of [['#0a090e', 4], [i ? '#4a1014' : '#8b0000', 3], ['#ff6a2a', 1]]) {
            ctx.fillStyle = color;
            for (let k = 0; k < h; k += 2) ctx.fillRect(at - Math.round((half * k) / h), y - h + k, Math.max(1, Math.round((half * 2 * k) / h)), 2);
          }
        }
      } else if (e.kind === 'fall') {
        this.drawMob({ ...e.mob, gone: Math.max(0.01, t) });
      }
    }
    this.effects = this.effects.filter((e) => e.age < e.life);
  }
}
