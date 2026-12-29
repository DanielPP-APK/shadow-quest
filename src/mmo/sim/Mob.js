import { TILE, moveX, moveY } from '../../core/Physics.js';
import { MONSTERS } from '../data/monsters.js';

const LEASH = 170;
const SLAM_RADIUS = 92;
const FORGET = 5; // seconds without anyone in reach before a fight is over

/** One monster. Moves on the real map, chases whoever is near, and bosses slam the ground. */
export class Mob {
  constructor(id, kind, home) {
    const def = MONSTERS[kind];
    this.id = id;
    this.kind = kind;
    this.def = def;
    const scale = def.scale ?? 1;
    this.w = Math.round(12 * scale);
    this.h = Math.round(10 * scale);
    this.homeX = home.x;
    this.homeY = home.y;
    this.temporary = false; // summoned and event monsters do not come back
    this.reset();
  }

  reset() {
    this.x = this.homeX;
    this.y = this.homeY - this.h;
    this.vy = 0;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.hp = this.def.hp;
    this.alive = true;
    this.grounded = true;
    this.platform = -1;
    this.target = null;
    this.hits = new Map(); // who fought it, and how much damage they did
    this.slow = 0;
    this.respawnAt = 0;
    this.hopTimer = this.def.hop ?? 0;
    this.slamTimer = 4;
    this.windup = 0;
    this.summoned = false;
    this.alone = 0;
  }

  hasGround(level, ahead) {
    const footX = this.dir > 0 ? this.x + this.w + ahead : this.x - ahead;
    const col = Math.floor(footX / TILE);
    const row = Math.floor((this.y + this.h + 1) / TILE);
    // A one-tile step down is fine; a pit is not.
    return level.isSolid(col, row) || level.isOneWay(col, row) || level.isSolid(col, row + 1);
  }

  pickTarget(players) {
    let best = null;
    let bestScore = 0;
    for (const p of players) {
      if (p.dead) continue;
      const d = Math.abs(p.x - this.x);
      if (Math.abs(p.x - this.homeX) > LEASH * 1.5 || Math.abs(p.y - this.y) > 110) continue;
      const threat = this.hits.get(p.id) ?? 0;
      const sight = this.def.boss ? 150 : 74;
      if (!threat && d > sight) continue;
      const score = threat + (200 - d) / 200;
      if (score > bestScore) { best = p; bestScore = score; }
    }
    this.target = best;
  }

  /** Returns 'slam' when a boss's slam lands, 'windup' when one starts, else null. */
  update(dt, level, players) {
    this.pickTarget(players);
    this.slow = Math.max(0, this.slow - dt);
    let event = null;

    this.alone = this.target ? 0 : this.alone + dt;
    if (this.alone > FORGET && this.hits.size) {
      // Everyone ran or fell: forget the fight and heal.
      this.hits.clear();
      this.hp = this.def.hp;
      this.summoned = false;
      this.slamTimer = 4;
      this.windup = 0;
    }
    if (this.def.boss && this.target) {
      if (this.windup > 0) {
        this.windup = Math.max(0, this.windup - dt);
        if (this.windup === 0) event = 'slam';
      } else {
        this.slamTimer -= dt;
        if (this.slamTimer <= 0) {
          this.windup = 1.1;
          this.slamTimer = 5;
          event = 'windup';
        }
      }
    }

    let speed = this.def.speed * (this.slow > 0 ? 0.4 : 1);
    if (this.target) {
      const gap = this.target.x + 4.5 - (this.x + this.w / 2);
      if (Math.abs(gap) > 4) this.dir = Math.sign(gap);
      else speed = 0;
      speed *= 1.35;
      // Hold the edge of its area, so a fight cannot drift out of reach.
      const away = this.x - this.homeX;
      if (Math.abs(away) > LEASH && Math.sign(away) === this.dir) speed = 0;
    } else if (Math.abs(this.x - this.homeX) > 60) {
      this.dir = Math.sign(this.homeX - this.x);
    }
    if (this.windup > 0) speed = 0;

    if (this.grounded) {
      if (speed && !this.hasGround(level, 2)) {
        if (this.target) speed = 0;
        else this.dir = -this.dir;
      }
      if (this.def.hop) {
        this.hopTimer -= dt;
        if (this.hopTimer <= 0 && this.hasGround(level, 22)) {
          this.vy = -200;
          this.hopTimer = this.def.hop;
        }
      }
    }
    if (speed && moveX(this, this.dir * speed * dt, level) !== 0) {
      if (this.target && this.grounded) this.vy = -250; // climb steps while chasing
      else if (this.grounded) this.dir = -this.dir;
    }
    this.vy = Math.min(300, this.vy + 900 * dt);
    if (moveY(this, this.vy * dt, level, null)) this.vy = 0;
    if (this.grounded) this.vy = 0;
    if (this.y > level.height + 40) {
      this.x = this.homeX;
      this.y = this.homeY - this.h;
      this.vy = 0;
    }
    return event;
  }

  slamHits(p) {
    const near = Math.abs(p.x + 4.5 - (this.x + this.w / 2)) < SLAM_RADIUS;
    // Jumping clears it.
    return near && p.y + 16 > this.y + this.h - 10;
  }
}
