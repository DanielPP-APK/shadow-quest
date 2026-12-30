import { LEVELS } from '../levels/index.js';
import { Particles } from '../render/Particles.js';
import { Renderer } from '../render/Renderer.js';
import { HUD } from '../ui/HUD.js';
import { Menu } from '../ui/Menu.js';
import { Audio } from './Audio.js';
import { Camera } from './Camera.js';
import { Input } from './Input.js';
import { Pace } from './Pace.js';
import { loadSave, writeSave } from './Storage.js';
import { World } from './World.js';

const IRIS_TIME = 0.55;
const STEP = 0.29; // seconds between two footsteps
const PLACE = { day: 'greenwood', dusk: 'duskfall' }; // where each level sounds like
const SOUNDS = ['slime.call', 'slime.die', 'move.drag', 'crumble', 'checkpoint', 'victory'];

const BURSTS = {
  coin: [8, ['#ffe27a', '#fff6b8'], { speed: 50, gravity: 60, life: 0.4, up: 10 }],
  land: [5, ['#d8c9a0', '#b5a27a'], { speed: 34, gravity: 90, life: 0.3, up: 8 }],
  jump: [4, ['#d8c9a0', '#b5a27a'], { speed: 26, gravity: 60, life: 0.25, up: 0 }],
  stomp: [16, ['#b4f070', '#6fd14b', '#ffffff'], { speed: 95 }],
  hurt: [14, ['#ee4055', '#ffffff', '#ffc2c2'], { speed: 100 }],
  die: [26, ['#ee4055', '#97263f', '#ffffff'], { speed: 130, life: 0.8 }],
  crumble: [10, ['#a8713f', '#d09a56'], { speed: 40, life: 0.6 }],
  checkpoint: [18, ['#ffd84a', '#fff0a0'], { speed: 70, gravity: -30, life: 0.8 }],
  respawn: [18, ['#b06cf5', '#e6b8ff'], { speed: 70, gravity: -30, life: 0.6 }],
  portal: [34, ['#b06cf5', '#e6b8ff', '#7a3fd6'], { speed: 95, gravity: -40, life: 0.9 }],
};

/** Ties the simulation to the screen, sound, input and menus. */
export class Game {
  constructor({ canvas, hud, touch, menus }) {
    this.save = loadSave();
    this.pace = new Pace(this.save);
    this.audio = new Audio(this.save);
    this.input = new Input(touch);
    this.camera = new Camera();
    this.particles = new Particles();
    this.renderer = new Renderer(canvas, this.camera);
    this.renderer.particles = this.particles;
    this.hud = new HUD(hud, () => this.pause());
    this.menu = new Menu(menus, {
      onAction: (name) => this.act(name),
      onToggle: (key, on) => this.toggle(key, on),
    });
    this.menu.setToggle('music', this.save.music);
    this.menu.setToggle('sfx', this.save.sfx);
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.state = 'menu'; // menu | playing | paused | ended
    this.levelIndex = 0;
    this.startScore = 0;
    this.frame = this.frame.bind(this);

    this.bindWindow();
    this.renderer.resize();
    this.openMainMenu();
    requestAnimationFrame(this.frame);
  }

  bindWindow() {
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerup', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || e.repeat) return;
      if (this.state === 'playing') this.pause();
      else if (this.menu.current === 'pause') this.act('resume');
      else if (this.menu.current === 'settings' || this.menu.current === 'help') this.act('back');
    });
    window.addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause();
        this.audio.suspend();
      } else {
        this.audio.resume();
      }
    });
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.camera.snapTo(this.world.player, this.world.level);
    });
    // Touch buttons appear on touch devices, or as soon as a finger is used.
    const touchDevice = window.matchMedia('(pointer: coarse)');
    this.usesTouch = touchDevice.matches;
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        this.usesTouch = true;
        this.syncTouch();
      }
    });
  }

  syncTouch() {
    this.input.touchRoot.hidden = !(this.usesTouch && this.state === 'playing');
  }

  // --- Flow -----------------------------------------------------------------

  act(name) {
    this.audio.unlock();
    this.audio.play('select');
    switch (name) {
      case 'play': this.startLevel(0, 0); break;
      case 'next': this.startLevel(this.levelIndex + 1, this.world.score); break;
      case 'restart': this.startLevel(this.levelIndex, this.startScore); break;
      case 'resume': this.resume(); break;
      case 'menu': this.openMainMenu(); break;
      case 'settings': this.menu.show('settings'); break;
      case 'world': location.href = './index.html'; break;
      case 'help': this.menu.show('help'); break;
      case 'back': this.menu.back(); break;
    }
  }

  toggle(key, on) {
    this.save[key] = on;
    writeSave(this.save);
    if (key === 'music') this.audio.setMusic(on);
    else this.audio.setSfx(on);
    this.audio.play('select');
  }

  setState(state) {
    this.state = state;
    this.input.enabled = state === 'playing';
    this.input.clear();
    this.hud.show(state !== 'menu');
    this.syncTouch();
  }

  loadWorld(index, score) {
    this.levelIndex = index;
    this.startScore = score;
    this.world = new World(LEVELS[index], {
      score,
      onEvent: (type, x, y, value) => this.onEvent(type, x, y, value),
    });
    this.particles.clear();
    this.renderer.setWorld(this.world);
    this.camera.snapTo(this.world.player, this.world.level);
  }

  openMainMenu() {
    this.loadWorld(0, 0);
    this.setState('menu');
    this.renderer.iris = 1;
    this.menu.show('main', { best: this.bestLine() });
    this.audio.duck(false);
    this.audio.place('title', SOUNDS);
  }

  startLevel(index, score) {
    this.loadWorld(index, score);
    this.hud.setLevel(index + 1, this.world.level.name);
    this.hud.update(this.world);
    this.menu.show(null);
    this.setState('playing');
    this.renderer.iris = 0;
    this.audio.duck(false);
    this.audio.place(PLACE[this.world.level.theme], SOUNDS);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.setState('paused');
    this.audio.duck(true);
    this.menu.show('pause');
  }

  resume() {
    this.menu.show(null);
    this.setState('playing');
    this.audio.duck(false);
  }

  finish() {
    const { world } = this;
    this.setState('ended');
    const won = world.status === 'complete';
    const last = this.levelIndex === LEVELS.length - 1;
    if (won && !last) {
      this.audio.play('clear');
      this.menu.show('clear', {
        coins: `${world.coinCount}/${world.coins.length}`,
        hearts: String(world.player.hp),
        score: String(world.score),
      });
      return;
    }
    const record = world.score > this.save.best;
    if (record) {
      this.save.best = world.score;
      writeSave(this.save);
    }
    const best = record ? 'New best score!' : this.bestLine();
    this.audio.stopMusic();
    // The game-over tune already plays when the last heart is lost.
    if (won) this.audio.play('victory');
    this.menu.show(won ? 'victory' : 'gameover', { score: String(world.score), best });
  }

  bestLine() {
    return this.save.best > 0 ? `Best score: ${this.save.best}` : '';
  }

  onEvent(type, x, y, value) {
    this.audio.play(type);
    if (type === 'stomp') this.audio.play('slime.die');
    if (type === 'die') this.audio.stopMusic();
    const burst = BURSTS[type];
    if (burst) this.particles.burst(x, y, burst[0], burst[1], burst[2]);
    if (value) this.particles.label(x, y, value);
    if ((type === 'hurt' || type === 'die') && !this.calm.matches) this.camera.shake = 4;
  }

  // --- Loop -----------------------------------------------------------------

  frame(now) {
    requestAnimationFrame(this.frame);
    const dt = this.pace.next(now, this.state === 'playing' ? Infinity : this.state === 'paused' ? 20 : 30);
    if (dt === null) return;
    this.renderer.low = this.particles.few = this.audio.low = this.pace.low;
    this.update(dt);
    this.renderer.draw(this.state === 'paused' ? 0 : dt, this.state !== 'menu');
  }

  update(dt) {
    const { world, camera } = this;
    if (dt === 0 || this.state === 'paused') return;
    this.particles.update(dt);

    if (this.state === 'menu') {
      world.updateScenery(dt);
      this.panCamera();
      return;
    }
    if (this.state === 'ended') {
      world.updateScenery(dt);
      return;
    }
    this.renderer.iris = Math.min(1, this.renderer.iris + dt / IRIS_TIME);
    world.update(dt, this.input.read());
    const { player } = world;
    this.sound(player, dt);
    if (player.state === 'alive' || player.state === 'exiting') camera.follow(player, world.level, dt);
    this.hud.update(world);
    if (world.status !== 'playing') this.finish();
  }

  /** Footsteps, rotlings nearby and the wood around. */
  sound(player, dt) {
    const { audio } = this;
    audio.ear = { x: player.x };
    this.stepAt = player.runTime > 0 ? this.stepAt - dt : 0.06;
    if (this.stepAt <= 0) {
      this.stepAt = STEP;
      audio.play(`step.${audio.where.ground}`);
    }
    this.callAt = (this.callAt ?? 3) - dt;
    if (this.callAt > 0) return;
    this.callAt = 3 + Math.random() * 5;
    const near = this.world.enemies.find((e) => e.alive !== false && Math.abs(e.x - player.x) < 200);
    const { far } = audio.where;
    if (near) audio.play('slime.call', { x: near.x });
    else audio.play(far[Math.floor(Math.random() * far.length)]);
  }

  /** Slow drift through the first level behind the main menu. */
  panCamera() {
    const { camera, world } = this;
    const span = world.level.width - camera.w;
    const speed = this.calm.matches ? 0 : 14;
    camera.x = span * (0.5 - 0.5 * Math.cos((world.time * speed * Math.PI) / span));
    camera.y = world.level.height;
    camera.clamp(world.level);
    camera.drawX = Math.round(camera.x);
    camera.drawY = Math.round(camera.y);
  }
}
