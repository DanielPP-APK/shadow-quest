const CRUMBLE_DELAY = 0.45;
const CRUMBLE_RESPAWN = 2.4;

/** Moves along a line. Its position is a pure function of level time. */
export class MovingPlatform {
  constructor(x, y, w, rangeX, rangeY, period) {
    this.kind = 'mover';
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = 8;
    this.dx = 0;
    this.dy = 0;
    this.rangeX = rangeX;
    this.rangeY = rangeY;
    this.period = period;
    this.active = true;
  }

  update(dt, time) {
    const k = 0.5 - 0.5 * Math.cos((time / this.period) * Math.PI * 2);
    const x = this.startX + this.rangeX * k;
    const y = this.startY + this.rangeY * k;
    this.dx = x - this.x;
    this.dy = y - this.y;
    this.x = x;
    this.y = y;
  }
}

/** Drops away shortly after being stood on, then grows back. */
export class CrumblePlatform {
  constructor(x, y, w) {
    this.kind = 'crumble';
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = 8;
    this.dx = 0;
    this.dy = 0;
    this.active = true;
    this.timer = 0; // > 0 while counting down to the next change
  }

  touch(world) {
    if (this.active && this.timer === 0) {
      this.timer = CRUMBLE_DELAY;
      world.emit('crumble', this.x + this.w / 2, this.y + 4);
    }
  }

  update(dt) {
    if (this.timer === 0) return;
    this.timer = Math.max(0, this.timer - dt);
    if (this.timer > 0) return;
    this.active = !this.active;
    if (!this.active) this.timer = CRUMBLE_RESPAWN;
  }
}
