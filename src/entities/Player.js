import { moveX, moveY } from '../core/Physics.js';

const RUN_SPEED = 118;
const GROUND_ACCEL = 950;
const AIR_ACCEL = 680;
const FRICTION = 1100;
const JUMP_SPEED = 332;
const JUMP_CUT_SPEED = 120;
const GRAVITY_UP = 900;
const GRAVITY_DOWN = 1050;
const MAX_FALL = 360;
const COYOTE_TIME = 0.09;
const JUMP_BUFFER = 0.12;
const INVINCIBLE_TIME = 1.6;
const STUN_TIME = 0.24;

export const MAX_HP = 3;

/** Player states: alive, respawning (after a pit), dead, exiting (in the portal). */
export class Player {
  constructor(x, y) {
    this.w = 9;
    this.h = 16;
    this.hp = MAX_HP;
    this.place(x, y);
    this.invincible = 0;
  }

  place(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = true;
    this.platform = -1;
    this.coyote = 0;
    this.buffer = 0;
    this.stun = 0;
    this.jumping = false;
    // Assume held, so a key still down from a menu does not cause a jump.
    this.jumpWasDown = true;
    this.state = 'alive';
    this.timer = 0;
    this.runTime = 0;
  }

  update(dt, input, world) {
    this.invincible = Math.max(0, this.invincible - dt);
    this.stun = Math.max(0, this.stun - dt);

    const dir = this.stun > 0 ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      this.facing = dir;
      const accel = this.grounded ? GROUND_ACCEL : AIR_ACCEL;
      const turning = this.vx * dir < 0 ? 1.8 : 1;
      this.vx += dir * accel * turning * dt;
      if (Math.abs(this.vx) > RUN_SPEED) this.vx = RUN_SPEED * Math.sign(this.vx);
    } else if (this.stun === 0) {
      const drop = FRICTION * (this.grounded ? 1 : 0.6) * dt;
      this.vx = Math.abs(this.vx) <= drop ? 0 : this.vx - Math.sign(this.vx) * drop;
    }

    const pressed = input.jump && !this.jumpWasDown;
    this.jumpWasDown = input.jump;
    this.buffer = pressed ? JUMP_BUFFER : Math.max(0, this.buffer - dt);
    this.coyote = this.grounded ? COYOTE_TIME : Math.max(0, this.coyote - dt);

    if (this.buffer > 0 && this.coyote > 0 && this.stun === 0) {
      this.vy = -JUMP_SPEED;
      this.buffer = 0;
      this.coyote = 0;
      this.jumping = true;
      this.grounded = false;
      this.platform = -1;
      world.emit('jump', this.x + this.w / 2, this.y + this.h);
    }
    // Releasing early gives a short hop.
    if (this.jumping && !input.jump && this.vy < -JUMP_CUT_SPEED) this.vy = -JUMP_CUT_SPEED;
    if (this.vy >= 0) this.jumping = false;

    if (moveX(this, this.vx * dt, world.level) !== 0) this.vx = 0;

    // Velocity-Verlet integration: jump height does not depend on frame rate.
    const gravity = this.vy < 0 ? GRAVITY_UP : GRAVITY_DOWN;
    const dy = this.vy * dt + 0.5 * gravity * dt * dt;
    this.vy = Math.min(MAX_FALL, this.vy + gravity * dt);
    const wasAirborne = !this.grounded;
    const impact = this.vy;
    if (moveY(this, dy, world.level, world.platforms)) this.vy = 0;
    if (this.grounded) {
      this.vy = 0;
      if (wasAirborne && impact > 120) world.emit('land', this.x + this.w / 2, this.y + this.h);
    }
    this.runTime = this.grounded && Math.abs(this.vx) > 8 ? this.runTime + dt : 0;
  }

  bounce(high) {
    this.vy = high ? -JUMP_SPEED : -210;
    this.jumping = false;
    this.grounded = false;
    this.platform = -1;
  }

  /** Lose one heart. Returns false when the hit was ignored. */
  hurt(world, fromX) {
    if (this.invincible > 0 || this.state !== 'alive') return false;
    this.hp--;
    this.invincible = INVINCIBLE_TIME;
    this.stun = STUN_TIME;
    const away = Math.sign(this.x + this.w / 2 - fromX) || -this.facing;
    this.vx = away * 110;
    this.vy = -190;
    this.jumping = false;
    this.grounded = false;
    this.platform = -1;
    if (this.hp <= 0) this.die(world);
    else world.emit('hurt', this.x + this.w / 2, this.y + this.h / 2);
    return true;
  }

  fallInPit(world) {
    this.hp--;
    if (this.hp <= 0) {
      this.die(world);
    } else {
      this.state = 'respawning';
      this.timer = 0.55;
      world.emit('hurt', this.x + this.w / 2, world.level.height - 8);
    }
  }

  respawn(x, y) {
    this.place(x, y);
    this.invincible = INVINCIBLE_TIME;
  }

  die(world) {
    this.state = 'dead';
    this.timer = 1.3;
    this.vy = -280;
    world.emit('die', this.x + this.w / 2, this.y + this.h / 2);
  }
}
