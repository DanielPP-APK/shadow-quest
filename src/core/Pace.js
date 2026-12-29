const MAX_FRAME = 0.05; // after a stall, slow down rather than jump ahead
const LOW_FPS = 30;
const WATCH = 5; // seconds of play before judging the speed

/**
 * Decides which screen refreshes are worth drawing, and notices a computer that cannot keep up.
 * Frames are skipped evenly (every 2nd, every 3rd), so the limit is approximate but the motion stays regular.
 */
export class Pace {
  /** save: { fps: 60 | 30 | 0 for no limit, power: 'auto' | 'on' | 'off' } */
  constructor(save, onSlow) {
    this.save = save;
    this.onSlow = onSlow;
    this.struggling = false;
    this.gaps = [];
    this.refresh = 60; // of the screen, measured below
    this.turn = 0;
    this.seen = 0;
    this.last = 0;
    this.watched = 0;
    this.frames = 0;
  }

  /** Low power mode: fewer frames and less decoration. */
  get low() { return this.save.power === 'on' || (this.save.power === 'auto' && this.struggling); }

  /** The seconds to move the game on, or null to skip this refresh. `cap` limits quiet moments such as menus. */
  next(now, cap = Infinity) {
    this.measure(now - this.seen);
    this.seen = now;
    const want = Math.min(cap, this.low ? LOW_FPS : Infinity, this.save.fps || Infinity);
    const every = want === Infinity ? 1 : Math.max(1, Math.round(this.refresh / want - 0.1));
    if (++this.turn < every) return null;
    this.turn = 0;
    const dt = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    this.judge(dt, cap === Infinity ? want : 0);
    return Math.min(MAX_FRAME, dt);
  }

  measure(gap) {
    if (gap < 2 || gap > 250) return;
    this.gaps.push(gap);
    if (this.gaps.length < 40) return;
    // The short gaps show the screen's own speed even when some frames come late.
    this.refresh = 1000 / this.gaps.sort((a, b) => a - b)[10];
    this.gaps.length = 0;
  }

  judge(dt, want) {
    if (!want || this.low || this.save.power !== 'auto') { this.watched = this.frames = 0; return; }
    if (dt > 0.25) return; // a hidden tab or a new area, not a slow computer
    this.watched += dt;
    this.frames++;
    if (this.watched < WATCH) return;
    const fps = this.frames / this.watched;
    this.watched = this.frames = 0;
    if (fps >= Math.min(45, want * 0.75)) return;
    this.struggling = true;
    this.onSlow?.();
  }
}
