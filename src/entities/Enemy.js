import { TILE, moveX, moveY } from '../core/Physics.js';

const KINDS = {
  slime: { speed: 26, points: 50, hop: 0 },
  shade: { speed: 42, points: 80, hop: 1.5 },
};

/** A slime that patrols its ledge. Shades are quicker and hop. */
export class Enemy {
  constructor(kind, x, y) {
    const def = KINDS[kind];
    this.kind = kind;
    this.w = 12;
    this.h = 10;
    this.x = x;
    this.y = y;
    this.dir = -1;
    this.vy = 0;
    this.speed = def.speed;
    this.points = def.points;
    this.hopEvery = def.hop;
    this.hopTimer = def.hop;
    this.grounded = true;
    this.platform = -1;
    this.alive = true;
    this.anim = x * 0.01;
    this.deadTime = 0;
  }

  update(dt, level) {
    if (!this.alive) {
      this.deadTime += dt;
      return;
    }
    this.anim += dt;

    if (this.grounded) {
      if (!this.hasGround(level, 2)) this.dir = -this.dir;
      if (this.hopEvery > 0) {
        this.hopTimer -= dt;
        // Only hop where there is ground to land on.
        if (this.hopTimer <= 0 && this.hasGround(level, 22)) {
          this.vy = -185;
          this.hopTimer = this.hopEvery;
        }
      }
    }
    if (moveX(this, this.dir * this.speed * dt, level) !== 0) this.dir = -this.dir;
    this.vy = Math.min(300, this.vy + 900 * dt);
    moveY(this, this.vy * dt, level, null);
    if (this.grounded) this.vy = 0;
  }

  hasGround(level, ahead) {
    const footX = this.dir > 0 ? this.x + this.w + ahead : this.x - ahead;
    const col = Math.floor(footX / TILE);
    const row = Math.floor((this.y + this.h + 1) / TILE);
    // A wall ahead counts: the slime will bump into it and turn there.
    return level.isSolid(col, row) || level.isOneWay(col, row);
  }

  stomp() {
    this.alive = false;
    this.deadTime = 0;
  }
}
