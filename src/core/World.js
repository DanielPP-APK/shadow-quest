import { Level, SPIKE, TRAP } from '../levels/Level.js';
import { TILE, moveX, overlaps } from './Physics.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Coin } from '../entities/Coin.js';
import { MovingPlatform, CrumblePlatform } from '../entities/Platform.js';

const MAX_STEP = 1 / 120;
export const COIN_POINTS = 10;
export const CLEAR_POINTS = 200;
export const HEART_POINTS = 100;

const noop = () => {};

/**
 * The complete simulation of one level. It never touches the DOM, canvas or
 * audio: it reports what happened through onEvent(type, x, y, value).
 */
export class World {
  constructor(levelData, { score = 0, onEvent = noop } = {}) {
    const level = new Level(levelData);
    this.level = level;
    this.emit = onEvent;
    this.time = 0;
    this.score = score;
    this.coinCount = 0;
    this.status = 'playing'; // playing | complete | gameover
    this.player = new Player(level.start.x, level.start.y);
    this.spawnX = level.start.x;
    this.spawnY = level.start.y;
    this.checkpoint = -1;
    this.enemies = level.enemies.map((e) => new Enemy(e.kind, e.x, e.y));
    this.coins = level.coins.map((c) => new Coin(c.x, c.y));
    this.platforms = [
      ...level.movers.map((m) => new MovingPlatform(m.x, m.y, m.w, m.rangeX, m.rangeY, m.period)),
      ...level.crumbles.map((c) => new CrumblePlatform(c.x, c.y, c.w)),
    ];
  }

  /** Advance by dt seconds, in equal sub-steps short enough to prevent tunnelling. */
  update(dt, input) {
    const steps = Math.max(1, Math.ceil(dt / MAX_STEP - 1e-6));
    const h = dt / steps;
    for (let i = 0; i < steps && this.status === 'playing'; i++) this.step(h, input);
  }

  /** Everything except the player: used behind the main menu. */
  updateScenery(dt) {
    this.time += dt;
    for (const p of this.platforms) p.update(dt, this.time);
    for (const e of this.enemies) e.update(dt, this.level);
    for (const c of this.coins) c.update(dt);
  }

  step(dt, input) {
    this.updateScenery(dt);
    const p = this.player;

    if (p.state === 'alive') {
      this.carryPlayer(p);
      p.update(dt, input, this);
      if (p.platform >= 0 && this.platforms[p.platform].kind === 'crumble') {
        this.platforms[p.platform].touch(this);
      }
      this.checkEnemies(p);
      this.checkHazards(p);
      this.checkPickups(p);
      if (p.state === 'alive' && p.y > this.level.height + 20) p.fallInPit(this);
      return;
    }

    p.timer -= dt;
    if (p.state === 'dead') {
      p.vy += 800 * dt;
      p.y += p.vy * dt;
      if (p.timer <= 0) this.status = 'gameover';
    } else if (p.state === 'respawning') {
      if (p.timer <= 0) {
        p.respawn(this.spawnX, this.spawnY);
        this.emit('respawn', p.x + p.w / 2, p.y + p.h / 2);
      }
    } else if (p.state === 'exiting') {
      const e = this.level.exit;
      const k = 1 - Math.exp(-8 * dt);
      p.x += (e.x + e.w / 2 - p.w / 2 - p.x) * k;
      p.y += (e.y + 8 - p.y) * k;
      if (p.timer <= 0) {
        this.score += CLEAR_POINTS + p.hp * HEART_POINTS;
        this.status = 'complete';
      }
    }
  }

  carryPlayer(p) {
    if (p.platform < 0) return;
    const plat = this.platforms[p.platform];
    if (!plat.active) {
      p.platform = -1;
      return;
    }
    moveX(p, plat.dx, this.level);
    p.y = plat.y - p.h;
  }

  checkEnemies(p) {
    for (const e of this.enemies) {
      if (!e.alive || !overlaps(p, e)) continue;
      if (p.vy > 0 && p.y + p.h - e.y < 9) {
        e.stomp();
        p.bounce(p.jumpWasDown);
        this.score += e.points;
        this.emit('stomp', e.x + e.w / 2, e.y + e.h / 2, e.points);
      } else {
        p.hurt(this, e.x + e.w / 2);
      }
    }
  }

  checkHazards(p) {
    const { level } = this;
    const left = Math.floor(p.x / TILE);
    const right = Math.floor((p.x + p.w) / TILE);
    const row = Math.floor((p.y + p.h - 1) / TILE);
    for (let col = left; col <= right; col++) {
      const t = level.at(col, row);
      if (t !== SPIKE && t !== TRAP) continue;
      if (t === TRAP && level.trapExtension(col, this.time) < 0.6) continue;
      const x = col * TILE;
      const tip = row * TILE + 7;
      if (p.x < x + 13 && p.x + p.w > x + 3 && p.y + p.h > tip) {
        p.hurt(this, x + TILE / 2);
        return;
      }
    }
  }

  checkPickups(p) {
    if (p.state !== 'alive') return;
    const { level } = this;
    for (const c of this.coins) {
      if (c.collected || !overlaps(p, c)) continue;
      c.collect();
      this.coinCount++;
      this.score += COIN_POINTS;
      this.emit('coin', c.x + 5, c.y + 5, COIN_POINTS);
    }
    for (let i = this.checkpoint + 1; i < level.checkpoints.length; i++) {
      const cp = level.checkpoints[i];
      if (!overlaps(p, cp)) continue;
      this.checkpoint = i;
      this.spawnX = cp.x + 3;
      this.spawnY = cp.y;
      this.emit('checkpoint', cp.x + 8, cp.y);
    }
    if (overlaps(p, level.exit)) {
      p.state = 'exiting';
      p.timer = 0.9;
      p.vx = 0;
      p.vy = 0;
      this.emit('portal', level.exit.x + 5, level.exit.y + 14);
    }
  }
}
