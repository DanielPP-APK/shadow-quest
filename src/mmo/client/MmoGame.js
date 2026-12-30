import { Audio } from '../../core/Audio.js';
import { Camera } from '../../core/Camera.js';
import { Input } from '../../core/Input.js';
import { Pace } from '../../core/Pace.js';
import { loadSave, writeSave } from '../../core/Storage.js';
import { overlaps } from '../../core/Physics.js';
import { Player } from '../../entities/Player.js';
import { Particles } from '../../render/Particles.js';
import { CLASSES } from '../data/classes.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { QUEST, QUESTS } from '../data/quests.js';
import { NPCS, ZONES, getZone } from '../data/zones.js';
import { LocalLink } from '../net/LocalLink.js';
import { OnlineLink } from '../net/OnlineLink.js';
import { RpgRenderer } from './RpgRenderer.js';
import { Soundscape } from './Soundscape.js';
import { turnPhone } from './TurnPhone.js';
import { Ui } from './Ui.js';

const STEP = 1 / 120;
const MOVE_EVERY = 0.1;
const SWING = 0.22;
const REACH = 40;
const EARLY = 0.4; // a skill pressed this many seconds too soon still goes off

/** The first quest not yet started, if everything before it is done. */
export function nextQuest(c) {
  const q = QUESTS.find(({ id }) => !c.quests.done.includes(id));
  return q && !(q.id in c.quests.active) ? q : null;
}
export const questReady = (c, id) => id in c.quests.active && c.quests.active[id] >= (QUEST[id].goal.n ?? 1);

export class MmoGame {
  constructor({ canvas, hud, touch, menus }) {
    this.save = loadSave();
    this.pace = new Pace(this.save, () => this.ui.toast('This computer is a bit slow, so low power is on. You can change it in Settings.'));
    this.audio = new Audio(this.save);
    this.sounds = new Soundscape(this.audio);
    this.input = new Input(touch, { stick: true });
    this.touch = touch;
    this.camera = new Camera();
    this.camera.lift = 172; // clears the touch buttons
    this.particles = new Particles();
    this.renderer = new RpgRenderer(canvas, this.camera);
    this.renderer.particles = this.particles;
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.link = null;
    this.sheet = null; // the latest character sheet from the world
    this.time = 0;
    this.cooldowns = {};
    this.held = new Map(); // key or finger -> the skill it keeps using
    this.queued = null; // a skill pressed just before it was ready
    this.ui = new Ui(this, { hud, menus });
    this.renderer.resize();
    this.showTitle();
    this.bindWindow();
    turnPhone(canvas.parentElement, (upright) => this.setUpright(upright));
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  get playing() { return this.link !== null; }

  bindWindow() {
    const unlock = () => { if (!this.upright) this.audio.unlock(); };
    window.addEventListener('pointerup', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', (e) => this.key(e));
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
    // Fingers may slide off a button, or the button may be redrawn, so letting go counts anywhere.
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, (e) => this.held.delete(e.pointerId));
    this.renderer.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button === 0) this.press(e.pointerId, 0);
    });
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.camera.snapTo(this.view.me ?? { x: 0, y: 0, w: 0, h: 0 }, this.view.map.level);
    });
    document.addEventListener('visibilitychange', () => (document.hidden || this.upright ? this.audio.suspend() : this.audio.resume()));
    this.usesTouch = window.matchMedia('(pointer: coarse)').matches;
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.usesTouch = true; });
  }

  /** Held upright, a phone shows only "turn your phone", so nothing should run or play behind it. */
  setUpright(upright) {
    if (this.upright === upright) return;
    this.upright = upright;
    if (this.link) this.link.waiting = upright;
    this.held.clear();
    this.input.clear();
    if (upright) {
      document.activeElement?.blur();
      this.audio.suspend();
    } else this.audio.resume();
  }

  // --- Starting and stopping --------------------------------------------------

  showTitle() {
    this.link?.close();
    this.link = null;
    this.sheet = null;
    this.party = [];
    this.view = { map: getZone('greenwood'), me: null, players: new Map(), mobs: new Map() };
    this.renderer.setView(this.view);
    this.renderer.prepare([getZone('town').level]);
    this.renderer.iris = 1;
    this.particles.clear();
    this.audio.duck(false);
    this.audio.place('title');
    this.ui.reset();
    this.ui.screen('title');
  }

  playSolo(character) {
    this.start((handlers) => new LocalLink(character, handlers));
  }

  playOnline(entry) {
    this.entry = entry;
    this.start((handlers) => new OnlineLink(entry, handlers));
    this.ui.screen('wait');
  }

  start(connect) {
    this.link?.close();
    this.party = [];
    this.guild = null;
    this.trade = null;
    this.cooldowns = {};
    this.sheet = null;
    this.ui.reset();
    this.ui.screen(null);
    this.link = connect({
      onMessage: (msg) => this.receive(msg),
      onClose: (reason) => {
        this.link = null;
        this.showTitle();
        this.ui.screen('lost', reason);
      },
    });
  }

  send(msg) { this.link?.send(msg); }

  setOption(key, value) {
    this.save[key] = value;
    writeSave(this.save);
    if (key === 'music') this.audio.setMusic(value);
    else if (key === 'sfx') this.audio.setSfx(value);
  }

  // --- Messages from the world --------------------------------------------------

  receive(msg) {
    switch (msg.t) {
      case 'zone': return this.enterZone(msg);
      case 'pos': return this.moveTo(msg);
      case 'snap': return this.snapshot(msg);
      case 'me': {
        const first = !this.sheet;
        this.heard(this.sheet?.c, msg.c);
        this.sheet = msg;
        const { me } = this.view;
        if (me) Object.assign(me, { id: msg.c.name, cls: msg.c.cls, level: msg.c.level, guild: msg.guild, weapon: msg.c.gear.weapon, armor: msg.c.gear.armor });
        this.view.level = msg.c.level;
        this.ui.sheet(first);
        return;
      }
      case 'cd': this.cooldowns[msg.id] = { until: this.time + msg.s, total: msg.s }; return;
      case 'loot': {
        const { me } = this.view;
        if (me) this.renderer.label(`+${msg.gold}`, msg.x, msg.y - 12, '#e8c060', 1.2);
        this.audio.play('coin');
        for (const id of msg.items) this.ui.log({ ch: 'loot', text: `You found ${ITEMS[id].name}.` });
        return;
      }
      case 'dead':
        this.view.me.dead = true;
        this.held.clear();
        this.audio.play('die');
        this.audio.duck(true);
        this.ui.screen('dead');
        return;
      case 'done':
        this.audio.play('quest');
        this.ui.log({ ch: 'system', text: `Quest complete: ${QUEST[msg.id].name}` });
        return;
      case 'toast': return this.ui.toast(msg.text);
      case 'chat': return this.ui.log(msg);
      case 'ask': return this.ui.ask(msg);
      case 'party':
        this.party = msg.members;
        this.view.party = new Set(msg.members.map((m) => m.name));
        return this.ui.social();
      case 'guild': this.guild = msg.guild; return this.ui.social();
      case 'trade': this.trade = msg.trade; return this.ui.trade();
    }
  }

  /** Gear put on and gold that changed hands. Gold from a fight has its own message. */
  heard(before, now) {
    if (!before || !this.ui.open) return;
    if (['weapon', 'armor', 'charm'].some((slot) => now.gear[slot] !== before.gear[slot])) this.audio.play('equip');
    else if (now.gold !== before.gold) this.audio.play('coin');
  }

  enterZone(msg) {
    const map = getZone(msg.id);
    const me = new Player(msg.x, msg.y);
    const c = this.sheet?.c;
    Object.assign(me, { id: c?.name ?? '', cls: c?.cls ?? 'warrior', level: c?.level ?? 1, guild: this.sheet?.guild, weapon: c?.gear.weapon, armor: c?.gear.armor, swing: 0, dead: false, seq: msg.seq, hp: 100 });
    this.view = { map, me, players: new Map(), mobs: new Map(), level: me.level, party: new Set(this.party.map((m) => m.name)), npcMark: (id) => this.npcMark(id) };
    this.world = { level: map.level, platforms: [], emit: (type, x, y) => this.moved(type, x, y) };
    this.renderer.setView(this.view);
    this.renderer.prepare(map.portals.map((p) => getZone(p.to).level));
    this.particles.clear();
    this.camera.snapTo(me, map.level);
    this.renderer.iris = 0;
    this.sentAt = 0;
    this.audio.duck(false);
    this.sounds.enter(map, this.view, me.cls);
    this.audio.play('portal');
    this.ui.zone(map);
  }

  moveTo({ x, y, seq }) {
    const { me } = this.view;
    const { id, cls, level, guild, weapon, armor, invincible } = me;
    me.place(x, y);
    Object.assign(me, { id, cls, level, guild, weapon, armor, invincible, seq, falling: false });
    this.camera.snapTo(me, this.view.map.level);
  }

  snapshot(msg) {
    const { view } = this;
    if (!view.me?.id) return; // the character sheet has not arrived yet
    const seen = new Set();
    for (const [id, x, y, f, a, hp, cls, level, dead, guild, weapon, armor] of msg.p) {
      if (id === view.me.id) { view.me.hp = hp; continue; }
      if (this.ui.blocked.has(id)) continue;
      seen.add(id);
      let p = view.players.get(id);
      if (!p) {
        p = { id, x, y, vx: 0, vy: 0, w: 9, h: 16, runTime: 0, stun: 0, invincible: 0, state: 'alive', swing: 0 };
        view.players.set(id, p);
      }
      Object.assign(p, { tx: x, ty: y, facing: f, grounded: a !== 2, running: a === 1, hp, cls, level, dead: dead === 1, guild, weapon, armor });
    }
    for (const id of view.players.keys()) if (!seen.has(id)) view.players.delete(id);

    const alive = new Set();
    for (const [id, kind, x, y, dir, hp, windup, slow] of msg.m) {
      alive.add(id);
      let m = view.mobs.get(id);
      if (!m) {
        const scale = MONSTERS[kind].scale ?? 1;
        m = { id, kind, x, y, w: Math.round(12 * scale), h: Math.round(10 * scale), flash: 0 };
        view.mobs.set(id, m);
      }
      Object.assign(m, { tx: x, ty: y, dir, hp, windup: windup === 1, slow: slow === 1 });
    }
    for (const e of msg.e ?? []) this.event(e);
    for (const id of view.mobs.keys()) if (!alive.has(id)) view.mobs.delete(id);
  }

  who(name) { return name === this.view.me.id ? this.view.me : this.view.players.get(name); }

  event(e) {
    const { view, renderer, particles, audio } = this;
    const { me } = view;
    if (e.k === 'skill') {
      const skill = CLASSES[e.cls].skills.find((s) => s.id === e.id);
      const p = this.who(e.by);
      if (p && p !== me) p.swing = SWING;
      if (skill.kind === 'melee') renderer.effect({ kind: 'arc', x: e.x + e.f * 4, y: e.y, r: skill.range - 8, f: e.f, color: skill.color, life: 0.22 });
      else if (skill.kind === 'bolt') {
        const life = Math.max(0.08, Math.abs(e.tx - e.x) / 620);
        renderer.effect({ kind: 'bolt', x: e.x, y: e.y, tx: e.tx, ty: e.ty, big: Boolean(skill.splash), color: skill.color, life });
        if (skill.splash) renderer.effect({ kind: 'ring', x: e.tx, y: e.ty, r: skill.splash, color: skill.color, life: 0.4, age: -life });
      } else renderer.effect({ kind: 'ring', x: e.x, y: e.y, r: skill.range ?? 30, color: skill.color, life: 0.45 });
      this.sounds.skill(skill, e, p?.weapon, p === me);
    } else if (e.k === 'hit') {
      const m = view.mobs.get(e.m);
      if (!m) return;
      m.flash = 0.1;
      renderer.label(`${e.d}${e.c ? '!' : ''}`, m.x + m.w / 2 + (Math.random() - 0.5) * 12, m.y - 10, e.c ? '#ff8a3a' : '#e6dfc8');
      particles.burst(m.x + m.w / 2, m.y + m.h / 2, 5, MONSTERS[m.kind].blood, { speed: 80, life: 0.4 });
      this.sounds.hit(m, e.c);
    } else if (e.k === 'die') {
      const m = view.mobs.get(e.m);
      const def = MONSTERS[e.mk];
      const mob = { id: e.m, kind: e.mk, x: e.x, y: e.y, hp: 0, dir: m?.dir ?? 1 };
      renderer.effect({ kind: 'fall', mob, x: e.x, y: e.y, life: def.boss ? 1.2 : 0.45 });
      particles.burst(e.x + (m?.w ?? 12) / 2, e.y + 6, def.boss ? 60 : 16, [...def.blood, '#0a090e'], { speed: def.boss ? 150 : 80, life: def.boss ? 1.2 : 0.6 });
      if (def.boss) renderer.danger = 1;
      audio.play(`${e.mk}.die`, { x: e.x });
      if (def.boss) audio.play('bossdead');
    } else if (e.k === 'hurt') {
      const p = this.who(e.n);
      if (!p) return;
      renderer.label(`-${e.d}`, p.x + 4, p.y - 19, '#ff7f7f');
      particles.burst(p.x + 4, p.y + 8, 10, ['#8b0000', '#d8303c'], { speed: 90 });
      if (p !== me || me.dead) return;
      audio.play('hurt');
      if (!this.calm.matches) this.camera.shake = 3;
      me.invincible = 0.9;
      me.stun = 0.2;
      me.vx = (Math.sign(me.x + 4.5 - e.x) || -me.facing) * 110;
      me.vy = -170;
      me.grounded = false;
      me.jumping = false;
    } else if (e.k === 'heal') {
      const p = this.who(e.n);
      if (!p) return;
      renderer.label(`+${e.d}`, p.x + 4, p.y - 19, e.mp ? '#8fc4ff' : '#9ad06a');
      particles.burst(p.x + 4, p.y + 10, 10, e.mp ? ['#8fc4ff', '#ffffff'] : ['#9ad06a', '#ffffff'], { speed: 40, gravity: -60, life: 0.7 });
      if (p === me) audio.play(this.time < (this.drankAt ?? -9) + 1 ? 'drink' : 'buff');
    } else if (e.k === 'level') {
      const p = this.who(e.n);
      if (!p) return;
      renderer.label('Level up!', p.x + 4, p.y - 32, '#e8c060', 1.8);
      renderer.effect({ kind: 'ring', x: p.x + 4, y: p.y + 8, r: 50, color: '#e8c060', life: 0.7 });
      particles.burst(p.x + 4, p.y + 8, 40, ['#b08f45', '#dcc478', '#8b0000'], { speed: 110, gravity: -40, life: 1 });
      if (p === me) audio.play('level');
    } else if (e.k === 'slam') {
      renderer.effect({ kind: 'wave', x: e.x, y: e.y, life: 0.45 });
      if (!this.calm.matches) this.camera.shake = 6;
      audio.play('slam', { x: e.x });
    } else if (e.k === 'windup') audio.play('windup', { x: view.mobs.get(e.m)?.x });
  }

  /** Sounds and dust from the player's own body. */
  moved(type, x, y) {
    if (type === 'jump' || type === 'land') {
      this.audio.play(type);
      this.particles.burst(x, y, 4, ['#4a4038', '#2b2622'], { speed: 28, gravity: 70, life: 0.28, up: 4 });
    }
  }

  // --- Controls -----------------------------------------------------------------

  key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
    if (e.code === 'Escape') {
      if (!e.repeat) this.ui.escape();
      return;
    }
    if (!this.playing || typing || this.ui.current) return;
    if (e.code === 'Enter') {
      // Enter also presses a focused button; only open the chat when none is.
      if (document.activeElement?.tagName === 'BUTTON') return;
      e.preventDefault();
      this.ui.openChat();
      return;
    }
    const slot = { KeyJ: 0, Digit1: 0, Digit2: 1, KeyK: 1, Digit3: 2, KeyL: 2, Digit4: 3 }[e.code];
    if (slot !== undefined) {
      if (e.repeat) this.held.set(e.code, slot);
      else this.press(e.code, slot);
      return;
    }
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyE': return this.interact();
      case 'KeyR': case 'Digit5': return this.drink('hp');
      case 'KeyF': case 'Digit6': return this.drink('mp');
      case 'KeyB': case 'KeyI': return this.ui.toggle('bag');
      case 'KeyC': return this.ui.toggle('hero');
      case 'KeyQ': return this.ui.toggle('quests');
      case 'KeyP': case 'KeyG': return this.ui.toggle('social');
      case 'KeyM': return this.ui.toggle('map');
    }
  }

  ready(id) { return (this.cooldowns[id]?.until ?? 0) <= this.time; }

  /** Uses a skill now, and again whenever it is ready until the key or finger is lifted. */
  press(source, slot) {
    if (!this.playing || this.ui.current) return;
    this.held.set(source, slot);
    this.useSkill(slot);
  }

  repeatSkills() {
    const { c } = this.sheet;
    const { skills } = CLASSES[c.cls];
    for (const i of new Set([this.queued, ...this.held.values()])) {
      if (i === null || !this.ready(skills[i].id)) continue;
      if (i === this.queued) this.queued = null;
      if (c.level >= skills[i].level && c.mp >= skills[i].mp) this.useSkill(i);
    }
  }

  useSkill(i) {
    const { me } = this.view;
    if (!me || me.dead || !this.sheet) return;
    const { c } = this.sheet;
    const skill = CLASSES[c.cls].skills[i];
    if (!this.ready(skill.id)) {
      if (this.cooldowns[skill.id].until - this.time < EARLY) this.queued = i;
      return;
    }
    if (c.level < skill.level) return this.ui.toast(`${skill.name} unlocks at level ${skill.level}.`);
    if (c.mp < skill.mp) return this.ui.toast('Not enough mana.');
    // Hold the button briefly here too, so a slow connection does not cause repeats.
    this.cooldowns[skill.id] = { until: this.time + skill.cd, total: skill.cd };
    me.swing = SWING;
    this.sendMove(true);
    this.send({ t: 'skill', id: skill.id, f: me.facing });
  }

  /** Drinks the smallest potion that is any use, biggest first when badly hurt. */
  drink(kind) {
    if (!this.sheet) return;
    const { c, st } = this.sheet;
    const have = c.bag.map((s) => s.id).filter((id) => ITEMS[id].slot === 'use' && ITEMS[id][kind]).sort((a, b) => ITEMS[a][kind] - ITEMS[b][kind]);
    if (!have.length) return this.ui.toast(kind === 'hp' ? 'You have no health potions.' : 'You have no mana potions.');
    const missing = st[kind] - c[kind];
    this.drankAt = this.time;
    this.send({ t: 'use', id: have.find((id) => ITEMS[id][kind] >= missing) ?? have.at(-1) });
  }

  /** The person or portal within reach. */
  nearby() {
    const { me, map } = this.view;
    if (!me || me.dead) return null;
    const npc = map.npcs.find((n) => Math.abs(n.x - me.x) < REACH - 6 && Math.abs(n.y - me.y - 16) < 40);
    if (npc) return { npc: npc.id, text: `Talk to ${NPCS[npc.id].name}` };
    const portal = map.portals.find((p) => Math.abs(p.x - me.x - 4.5) < 24 && Math.abs(p.y - me.y - 16) < 28);
    return portal ? { portal, text: `Go to ${ZONES[portal.to].name}` } : null;
  }

  interact() {
    const near = this.nearby();
    if (!near) return;
    this.sendMove(true);
    if (near.npc) this.ui.talk(near.npc);
    else this.send({ t: 'portal' });
  }

  npcMark(id) {
    if (!this.sheet) return null;
    const { c } = this.sheet;
    if (Object.keys(c.quests.active).some((q) => (QUEST[q].turnIn ?? QUEST[q].giver) === id && questReady(c, q))) return '?';
    return nextQuest(c)?.giver === id ? '!' : null;
  }

  // --- Loop ---------------------------------------------------------------------

  frame(now) {
    requestAnimationFrame(this.frame);
    if (this.upright) return this.renderer.work(2);
    // Menus need few frames, and a paused world even fewer.
    const dt = this.pace.next(now, this.link?.paused ? 20 : this.ui.current ? 30 : Infinity);
    if (dt === null) return;
    this.renderer.low = this.particles.few = this.audio.low = this.pace.low;
    this.time += dt;
    this.particles.update(dt);
    if (this.view.me) this.updatePlay(dt);
    else this.pan();
    this.renderer.draw(dt);
    this.renderer.work(2);
    this.ui.frame(dt);
  }

  pan() {
    const { camera, view } = this;
    const { level } = view.map;
    const span = level.width - camera.w;
    camera.x = this.calm.matches ? 0 : span * (0.5 - 0.5 * Math.cos((this.time * 14 * Math.PI) / span));
    camera.y = level.height;
    camera.clamp(level);
    camera.drawX = Math.round(camera.x);
    camera.drawY = Math.round(camera.y);
  }

  updatePlay(dt) {
    const { view, input, renderer } = this;
    const { me, map } = view;
    renderer.iris = Math.min(1, renderer.iris + dt / 0.5);
    const active = !me.dead && !this.ui.busy;
    if (input.enabled !== active) {
      input.enabled = active;
      input.clear();
    }
    this.touch.hidden = !(this.usesTouch && active);
    if (this.usesTouch) this.touch.parentElement.classList.add('touching');
    const keys = input.read();
    if (!me.dead && !me.falling) {
      const steps = Math.max(1, Math.ceil(dt / STEP - 1e-6));
      for (let i = 0; i < steps; i++) me.update(dt / steps, keys, this.world);
      if (me.y > map.level.height + 24) me.falling = true;
      this.tryStomp(me);
    }
    me.swing = Math.max(0, me.swing - dt);
    if (!active) this.queued = null;
    else if (this.sheet) this.repeatSkills();

    // Other players and monsters glide towards their last known place.
    const k = 1 - Math.exp(-16 * dt);
    for (const list of [view.players, view.mobs]) {
      for (const o of list.values()) {
        const dx = o.tx - o.x;
        const dy = o.ty - o.y;
        if (Math.abs(dx) > 90 || Math.abs(dy) > 120) { o.x = o.tx; o.y = o.ty; continue; }
        o.vx = o.running ? 110 * o.facing : 0;
        o.vy = o.grounded ? 0 : dy * 10;
        o.x += dx * k;
        o.y += dy * k;
        if (o.running) o.runTime += dt; else o.runTime = 0;
        if (o.flash > 0) o.flash -= dt;
        if (o.swing > 0) o.swing -= dt;
      }
    }
    this.camera.follow(me, map.level, dt);
    if (this.sheet && !this.link?.paused) this.sounds.update(dt);
    this.sendMove(false);
  }

  tryStomp(me) {
    if (me.vy <= 0 || this.time < (this.stompAt ?? 0)) return;
    for (const m of this.view.mobs.values()) {
      if (!overlaps(me, m) || me.y + me.h - m.y > 11) continue;
      this.sendMove(true);
      this.send({ t: 'stomp', id: m.id });
      me.bounce(me.jumpWasDown);
      this.audio.play('stomp');
      this.stompAt = this.time + 0.36;
      return;
    }
  }

  /** Sends the position when it changed, about ten times a second. */
  sendMove(now) {
    const { me } = this.view;
    if (!me || me.dead || (!now && this.time < (this.sentAt ?? 0))) return;
    const x = Math.round(me.x * 10) / 10;
    const y = Math.round(me.y * 10) / 10;
    const a = !me.grounded ? 2 : me.runTime > 0 ? 1 : 0;
    const key = `${x},${y},${me.facing},${a},${me.seq}`;
    if (key === this.sentKey && !(me.falling && this.time > this.sentAt + 0.5)) return;
    this.sentKey = key;
    this.sentAt = this.time + MOVE_EVERY;
    this.send({ t: 'mv', s: me.seq, x, y, f: me.facing, a });
  }
}
