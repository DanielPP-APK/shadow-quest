const LOOK_AHEAD = 34;

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.w = 320;
    this.h = 216;
    this.lift = 110; // on tall screens, how far the ground sits above the bottom
    this.look = 0;
    this.shake = 0;
    this.time = 0;
    // Whole-pixel position used for drawing.
    this.drawX = 0;
    this.drawY = 0;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
  }

  clamp(level) {
    this.x = Math.max(0, Math.min(this.x, level.width - this.w));
    if (this.h >= level.height) {
      // Tall (portrait) screens: lift the ground clear of the touch buttons.
      this.y = level.height - this.h + Math.min(this.lift, this.h - level.height);
    } else {
      this.y = Math.max(0, Math.min(this.y, level.height - this.h));
    }
  }

  snapTo(body, level) {
    this.look = 0;
    this.x = body.x + body.w / 2 - this.w / 2;
    this.y = body.y + body.h / 2 - this.h * 0.58;
    this.clamp(level);
    this.updateDraw(body);
  }

  follow(body, level, dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 14);
    const wantLook = body.facing * LOOK_AHEAD * Math.min(1, Math.abs(body.vx) / 80);
    this.look += (wantLook - this.look) * (1 - Math.exp(-2.5 * dt));
    const tx = body.x + body.w / 2 - this.w / 2 + this.look;
    const ty = body.y + body.h / 2 - this.h * 0.58;
    this.x += (tx - this.x) * (1 - Math.exp(-9 * dt));
    this.y += (ty - this.y) * (1 - Math.exp(-6 * dt));
    this.clamp(level);
    this.updateDraw(body);
  }

  updateDraw(body) {
    // Rounding the offset, rather than the camera, stops the followed body
    // from flickering by a pixel while both move at the same speed.
    this.drawX = Math.round(body.x) - Math.round(body.x - this.x);
    this.drawY = Math.round(body.y) - Math.round(body.y - this.y);
    if (this.shake > 0) {
      this.drawX += Math.round(Math.sin(this.time * 71) * this.shake);
      this.drawY += Math.round(Math.cos(this.time * 93) * this.shake);
    }
  }
}
