import { Renderer } from '../../render/Renderer.js';
import { heroSprites, monsterSprites } from '../../render/Sprites.js';
import { disc } from '../../render/Pixels.js';
import { CLASSES } from '../data/classes.js';
import { MONSTERS } from '../data/monsters.js';
import { NPCS } from '../data/zones.js';
import { pixelText } from './PixelText.js';

const WEAPON = {
  sword: { blade: '#e8eef7', edge: '#9aa6ba', grip: '#f0c04a' },
  staff: { blade: '#8a5f3c', edge: '#6a4329', grip: '#bf94ff' },
};

/** Draws the online world on top of the classic renderer's tiles, sky and light effects. */
export class RpgRenderer extends Renderer {
  constructor(canvas, camera) {
    super(canvas, camera);
    this.effects = [];
    this.labels = [];
    this.heroes = {};
    for (const [id, cls] of Object.entries(CLASSES)) this.heroes[id] = heroSprites(id);
    for (const [id, npc] of Object.entries(NPCS)) this.heroes[id] = heroSprites(npc.look, npc.colors);
    this.monsters = {};
    for (const id of Object.keys(MONSTERS)) this.monsters[id] = monsterSprites(id);
  }

  /** view: { map, me, players, mobs, npcMark(id) } */
  setView(view) {
    this.view = view;
    this.effects.length = 0;
    this.labels.length = 0;
    this.setWorld({ level: view.map.level });
    const ctx = this.tiles.getContext('2d');
    for (const col of view.map.def.houses ?? []) this.house(ctx, col * 16, 15 * 16, col);
  }

  house(ctx, x, ground, seed) {
    const { theme } = this.art;
    const box = (dx, dy, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x + dx, ground + dy, w, h); };
    const roof = ['#a8453f', '#3d6d9e', '#5b7f3a', '#8a5a9e'][seed % 4];
    const shade = ['#7d2f33', '#2a4b77', '#3f5c28', '#643f78'][seed % 4];
    box(0, -42, 72, 42, '#1a1423');
    box(1, -41, 70, 41, '#d9c6a0');
    box(1, -12, 70, 12, '#b89f78');
    for (const dx of [1, 34, 67]) box(dx, -41, 4, 41, theme.woodDark);
    for (let i = 0; i < 26; i++) {
      box(-8 + i, -42 - i, 88 - i * 2, 1, i % 6 === 5 ? shade : roof);
    }
    box(-9, -42, 90, 3, shade);
    box(12, -24, 14, 24, '#1a1423');
    box(13, -23, 12, 23, theme.wood);
    box(22, -12, 2, 2, '#ffcf3f');
    box(44, -31, 16, 14, '#1a1423');
    box(45, -30, 14, 12, '#ffe27a');
    box(51, -30, 2, 12, theme.woodDark);
    box(45, -25, 14, 1, theme.woodDark);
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
    this.drawMotes();
    if (this.iris < 1 && view.me) this.drawIris(view.me);
  }

  text(text, x, y, color) {
    const img = pixelText(text, color);
    this.ctx.drawImage(img, Math.round(x - img.width / 2) - this.camera.drawX, Math.round(y) - this.camera.drawY);
  }

  bar(x, y, w, share, color) {
    const { ctx, camera: cam } = this;
    const left = Math.round(x - w / 2) - cam.drawX;
    const top = Math.round(y) - cam.drawY;
    ctx.fillStyle = '#1a1423';
    ctx.fillRect(left - 1, top - 1, w + 2, 4);
    ctx.fillStyle = color;
    ctx.fillRect(left, top, Math.max(1, Math.round(w * share)), 2);
  }

  drawPortals(portals) {
    const { ctx, camera: cam } = this;
    for (const p of portals) {
      if (!this.onScreen(p.x - 45, 90)) continue;
      this.glow(Math.round(p.x) - cam.drawX, p.y - 22 - cam.drawY, 38 + Math.round(Math.sin(this.time * 3) * 2), '#b06cf5');
      ctx.drawImage(this.art.sprites.portal[Math.floor(this.time * 12) % 12], Math.round(p.x) - 20 - cam.drawX, p.y - 48 - cam.drawY);
    }
  }

  drawNpc(n, mark) {
    if (!this.onScreen(n.x - 40, 90)) return;
    const { ctx, camera: cam } = this;
    const set = this.heroes[n.id];
    const frame = (this.time + n.x) % 3.4 < 0.14 ? set.blink : set.idle;
    const right = !this.view.me || this.view.me.x > n.x;
    ctx.drawImage(right ? frame.right : frame.left, Math.round(n.x) - 4 - cam.drawX, n.y - 23 - cam.drawY);
    this.text(NPCS[n.id].name, n.x + 4, n.y - 42, '#a4e05c');
    if (mark) this.text(mark, n.x + 4, n.y - 52 + Math.round(Math.sin(this.time * 5)), '#ffd84a');
  }

  drawMob(m) {
    const def = MONSTERS[m.kind];
    const scale = def.scale ?? 1;
    if (!this.onScreen(m.x - 20, 40 + 16 * scale)) return;
    const { ctx, camera: cam } = this;
    const set = this.monsters[m.kind];
    const img = m.flat ? set.wide : Math.floor(this.time * 4 + m.id) % 2 ? set.tall : set.wide;
    // Squashed flat when beaten.
    const w = m.flat ? Math.round(img.width * 1.2) : img.width;
    const h = m.flat ? Math.max(3, Math.round(img.height * 0.3)) : img.height;
    const mid = m.x + 6 * scale;
    const shake = m.windup ? Math.round(Math.sin(this.time * 50) * 2) : 0;
    const x = Math.round(mid - w / 2) - cam.drawX + shake;
    const y = Math.round(m.y + 10 * scale) - h - cam.drawY;
    if (m.windup) {
      // A clear warning of where the slam will reach.
      ctx.fillStyle = Math.floor(this.time * 10) % 2 ? '#ff5a4a' : '#ffcf3f';
      ctx.fillRect(Math.round(mid) - 92 - cam.drawX, y + h - 1, 184, 2);
    }
    ctx.drawImage(img, x, y, w, h);
    if (m.flash > 0) {
      ctx.globalAlpha = 0.5;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(img, x, y, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
    if (m.slow) {
      ctx.fillStyle = '#9be8ff';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + ((i * 7 + 3) % w), y + h - 3 - ((i * 5) % 6), 2, 2);
    }
    if (m.flat) return;
    const king = m.kind === 'king';
    if (king) this.crown(Math.round(x + w / 2), y + 3);
    const top = m.y + 10 * scale - set.tall.height;
    if (m.hp < 100 || def.boss) this.bar(mid, top - (king ? 15 : 5), Math.round(12 * Math.min(3, scale)) + 4, m.hp / 100, '#ee4055');
    if (def.boss || (this.view.me && Math.abs(m.x - this.view.me.x) < 70)) {
      const gap = this.view.level ? def.level - this.view.level : 0;
      this.text(`${def.name} ${def.level}`, mid, top - (king ? 25 : 15), gap > 3 ? '#ff7f7f' : gap < -5 ? '#b8bfcc' : '#ffffff');
    }
  }

  crown(x, y) {
    const { ctx } = this;
    ctx.fillStyle = '#1a1423';
    ctx.fillRect(x - 13, y - 7, 26, 10);
    ctx.fillStyle = '#ffcf3f';
    ctx.fillRect(x - 12, y - 4, 24, 6);
    for (const dx of [-12, -2, 8]) ctx.fillRect(x + dx, y - 11, 4, 8);
    ctx.fillStyle = '#ee4055';
    for (const dx of [-7, 5]) ctx.fillRect(x + dx, y - 2, 2, 2);
  }

  /** p looks like a classic Player, plus: id, cls, level, hp, guild, swing, dead. */
  drawHero(p, mine) {
    if (!this.onScreen(p.x - 40, 90)) return;
    if (!p.dead) {
      this.scarf = CLASSES[p.cls].colors;
      this.drawPlayer(p, this.heroes[p.cls]);
      this.drawWeapon(p);
    }
    const x = p.x + 4.5;
    if (p.dead) {
      this.ctx.fillStyle = '#1a1423';
      this.ctx.fillRect(Math.round(x) - 5 - this.camera.drawX, Math.round(p.y) + 5 - this.camera.drawY, 10, 11);
      this.ctx.fillStyle = '#8b93a0';
      this.ctx.fillRect(Math.round(x) - 4 - this.camera.drawX, Math.round(p.y) + 6 - this.camera.drawY, 8, 10);
    }
    if (!mine) this.bar(x, p.y - 11, 18, p.hp / 100, '#6fd14b');
    this.text(p.id, x, p.y - (mine ? 17 : 21), mine ? '#ffd84a' : this.view.party?.has(p.id) ? '#8fc4ff' : '#ffffff');
    if (p.guild) this.text(`<${p.guild}>`, x, p.y - (mine ? 25 : 29), '#a9c7a0');
  }

  drawWeapon(p) {
    const { ctx, camera: cam } = this;
    const style = WEAPON[CLASSES[p.cls].weapon];
    const sword = CLASSES[p.cls].weapon === 'sword';
    const x = Math.round(p.x + 4.5 + p.facing * 5) - cam.drawX;
    const y = Math.round(p.y + 9) - cam.drawY;
    // Held upright at rest, swept forward and down in a swing.
    const t = p.swing > 0 ? 1 - p.swing / 0.22 : -1;
    const angle = t < 0 ? -1.15 : -1.9 + t * 2.6;
    const length = sword ? 12 : 14;
    for (let i = sword ? 0 : -5; i < length; i++) {
      const px = x + Math.round(Math.cos(angle) * i * p.facing);
      const py = y + Math.round(Math.sin(angle) * i);
      ctx.fillStyle = i < 2 && sword ? style.grip : i % 3 ? style.blade : style.edge;
      ctx.fillRect(px, py, 2, 2);
    }
    if (!sword) disc(ctx, x + Math.round(Math.cos(angle) * 15 * p.facing), y + Math.round(Math.sin(angle) * 15), 2, CLASSES[p.cls].skills[0].color);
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
      ctx.fillStyle = e.color;
      if (e.kind === 'arc') {
        for (let i = 0; i < 16; i++) {
          const a = -1.5 + (i / 15) * 2.6;
          if (a > -1.5 + t * 3.4) break;
          const r = e.r - Math.abs(i - 8) * 0.5;
          const size = Math.max(1, Math.round((1 - t) * 4));
          ctx.fillRect(x + Math.round(Math.cos(a) * r) * e.f, y + Math.round(Math.sin(a) * r * 0.7), size, size);
        }
      } else if (e.kind === 'ring') {
        const r = e.r * (0.25 + t * 0.75);
        const size = Math.max(1, Math.round((1 - t) * 5));
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          ctx.fillRect(x + Math.round(Math.cos(a) * r), y + Math.round(Math.sin(a) * r * 0.55), size, size);
        }
      } else if (e.kind === 'bolt') {
        for (let i = 0; i < 5; i++) {
          const k = Math.max(0, t - i * 0.05);
          const size = e.big ? 7 - i : 5 - i;
          ctx.fillRect(Math.round(x + (e.tx - e.x) * k - size / 2), Math.round(y + (e.ty - e.y) * k - size / 2), size, size);
        }
      } else if (e.kind === 'wave') {
        const reach = 92 * t;
        const h = Math.round((1 - t) * 16);
        for (const side of [-1, 1]) for (let i = 0; i < 4; i++) ctx.fillRect(x + Math.round(side * (reach - i * 6)), y - h + i * 3, 4, Math.max(0, h - i * 3));
      } else if (e.kind === 'squash') {
        this.drawMob({ ...e.mob, flat: true });
      }
    }
    this.effects = this.effects.filter((e) => e.age < e.life);
  }
}
