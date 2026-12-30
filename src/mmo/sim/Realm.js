import { TILE } from '../../core/Physics.js';
import { SPIKE } from '../../levels/Level.js';
import { CLASSES } from '../data/classes.js';
import { ITEMS, SHOPS, forClass, isStack, sellPrice } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { QUEST, QUESTS } from '../data/quests.js';
import { EVENT_ZONES, ZONES, getZone } from '../data/zones.js';
import { addGold, addItem, addXp, canEquip, countItem, giveItems, removeItem, stats, xpNeed } from './character.js';
import { Mob } from './Mob.js';
import { Social } from './Social.js';

export const TICK = 1 / 15;
const STEP = 1 / 60;
const RESPAWN = 14;
const EVENT_EVERY = 480;
const EVENT_LASTS = 240;
const SAVE_EVERY = 20;
const POTION_WAIT = 4;
const TALK_RANGE = 44;
const SHARE_RANGE = 420;
// How fast a client may claim to move, in pixels per second.
const MAX_VX = 150;
const MAX_VY = 420;
const SLACK = 70;
const BODY = { w: 9, h: 16 };

/**
 * The whole online world: movement checks, combat, loot, quests and trade.
 * It has no idea whether it runs in a browser tab (solo) or on a server.
 * hooks: send(playerKey, message), saveChars(characters), saveGuild(name, guild | null)
 */
export class Realm {
  constructor(hooks, { guilds, clock = () => Date.now() / 1000, random = Math.random } = {}) {
    this.hooks = hooks;
    this.clock = clock;
    this.random = random;
    this.time = 0;
    this.players = new Map();
    this.zones = new Map();
    this.nextMob = 1;
    this.saveAt = SAVE_EVERY;
    this.regenAt = 1;
    this.eventAt = 90;
    this.event = null;
    this.social = new Social(this, guilds);
  }

  send(p, msg) { this.hooks.send(p.key, msg); }
  toast(p, text) { this.send(p, { t: 'toast', text }); }
  save(players) { this.hooks.saveChars?.(players.map((p) => p.c)); }

  // --- Coming and going -----------------------------------------------------

  /** Takes a revived character. The key identifies the connection. */
  join(key, c) {
    const old = this.players.get(c.name.toLowerCase());
    if (old) throw new Error('already online');
    const p = {
      key, id: c.name, c, stats: stats(c), zone: null, x: 0, y: 0, f: 1, a: 0, seq: 0, dead: false,
      allowX: SLACK, allowY: SLACK, movedAt: this.clock(), inv: 2, cds: {}, buffs: {}, potionAt: 0, stompAt: 0,
      foughtAt: -99, chatAt: 0, homeAt: 0, party: null, trade: null, guild: this.social.guildOf(c.name), dirty: true, safe: null,
    };
    this.players.set(c.name.toLowerCase(), p);
    this.enter(p, c.zone, 'start');
    const guild = this.social.guilds.get(p.guild);
    if (guild) this.social.sendGuild(guild);
    return p;
  }

  leave(p) {
    if (this.players.get(p.id.toLowerCase()) !== p) return;
    this.social.drop(p);
    this.zones.get(p.zone)?.players.delete(p);
    this.players.delete(p.id.toLowerCase());
    if (p.dead) {
      p.c.hp = p.stats.hp;
      p.c.zone = 'town';
    }
    this.save([p]);
    const guild = this.social.guilds.get(p.guild);
    if (guild) this.social.sendGuild(guild);
  }

  zone(id) {
    let z = this.zones.get(id);
    if (!z) {
      const map = getZone(id);
      z = { id, map, players: new Set(), mobs: new Map(), fx: [] };
      this.zones.set(id, z);
      for (const home of map.homes) this.spawn(z, home.kind, home);
    }
    return z;
  }

  spawn(z, kind, home) {
    const mob = new Mob(this.nextMob++, kind, home);
    z.mobs.set(mob.id, mob);
    return mob;
  }

  enter(p, zoneId, at) {
    if (p.trade) this.social.cancelTrade(p.trade, 'The trade was cancelled.');
    this.zones.get(p.zone)?.players.delete(p);
    const z = this.zone(zoneId);
    z.players.add(p);
    p.zone = zoneId;
    p.c.zone = zoneId;
    p.inv = 2;
    this.place(p, z.map[at]);
    p.safe = { x: p.x, y: p.y };
    this.send(p, { t: 'zone', id: zoneId, x: p.x, y: p.y, seq: p.seq });
    for (const [id, n] of Object.entries(p.c.quests.active)) {
      if (QUEST[id].goal.reach === zoneId && !n) this.progress(p, id, 1);
    }
    this.changed(p);
    if (p.party) this.social.sendParty(p.party);
  }

  place(p, { x, y }) {
    p.x = x;
    p.y = y;
    p.seq++;
    p.allowX = SLACK;
    p.allowY = SLACK;
    p.movedAt = this.clock();
  }

  changed(p) {
    p.stats = stats(p.c, p.buffs);
    p.c.hp = Math.min(p.c.hp, p.stats.hp);
    p.c.mp = Math.min(p.c.mp, p.stats.mp);
    p.dirty = true;
  }

  // --- Messages from a player -----------------------------------------------

  handle(p, msg) {
    if (!msg || typeof msg !== 'object') return;
    switch (msg.t) {
      case 'mv': return this.move(p, msg);
      case 'chat': return this.social.chat(p, msg);
      case 'respawn': return this.revive(p);
      case 'answer': return this.social.answer(p, msg);
      case 'leaveparty': return this.social.leaveParty(p);
    }
    if (p.dead) return;
    switch (msg.t) {
      case 'skill': return this.skill(p, msg);
      case 'stomp': return this.stomp(p, msg);
      case 'use': return this.use(p, msg.id);
      case 'equip': return this.equip(p, msg.id);
      case 'unequip': return this.unequip(p, msg.slot);
      case 'buy': return this.buy(p, msg);
      case 'sell': return this.sell(p, msg);
      case 'quest': return this.quest(p, msg);
      case 'portal': return this.portal(p);
      case 'home': return this.home(p);
      case 'invite': return this.social.invite(p, msg);
      case 'guild': return this.social.guild(p, msg);
      case 'trade': return this.social.trade(p, msg);
    }
  }

  move(p, msg) {
    if (p.dead || msg.s !== p.seq || !Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return;
    const now = this.clock();
    const dt = Math.max(0, Math.min(1, now - p.movedAt));
    p.movedAt = now;
    p.allowX = Math.min(SLACK, p.allowX + MAX_VX * dt);
    p.allowY = Math.min(SLACK, p.allowY + MAX_VY * dt);
    const z = this.zones.get(p.zone);
    const { level } = z.map;
    const dx = Math.abs(msg.x - p.x);
    const dy = Math.abs(msg.y - p.y);
    const inWall = level.isSolid(Math.floor((msg.x + BODY.w / 2) / TILE), Math.floor((msg.y + BODY.h / 2) / TILE));
    if (dx > p.allowX || dy > p.allowY || inWall) {
      // Keep the used-up allowance, or refused moves would earn fresh speed.
      p.seq++;
      this.send(p, { t: 'pos', x: p.x, y: p.y, seq: p.seq });
      return;
    }
    p.allowX -= dx;
    p.allowY -= dy;
    p.x = msg.x;
    p.y = msg.y;
    p.f = msg.f === -1 ? -1 : 1;
    p.a = msg.a === 1 || msg.a === 2 ? msg.a : 0;

    if (p.y > level.height + 20) {
      this.place(p, p.safe);
      this.send(p, { t: 'pos', x: p.x, y: p.y, seq: p.seq });
      p.inv = 0;
      this.hurt(p, Math.round(p.stats.hp * 0.2), p.x, true);
      return;
    }
    const row = Math.floor((p.y + BODY.h - 1) / TILE);
    const left = Math.floor((p.x + 2) / TILE);
    const right = Math.floor((p.x + BODY.w - 2) / TILE);
    if (level.at(left, row) === SPIKE || level.at(right, row) === SPIKE) this.hurt(p, Math.round(p.stats.hp * 0.12), p.x - p.f, true);
    else if (p.a !== 2) {
      const mid = Math.floor((p.x + BODY.w / 2) / TILE);
      if (level.isSolid(mid - 1, row + 1) && level.isSolid(mid, row + 1) && level.isSolid(mid + 1, row + 1)) p.safe = { x: p.x, y: p.y };
    }
  }

  // --- Combat ---------------------------------------------------------------

  skill(p, msg) {
    const skill = CLASSES[p.c.cls].skills.find((s) => s.id === msg.id);
    if (!skill || p.c.level < skill.level) return;
    if ((p.cds[skill.id] ?? 0) > this.time + 0.05) return;
    if (p.c.mp < skill.mp) return this.toast(p, 'Not enough mana.');
    p.c.mp -= skill.mp;
    p.cds[skill.id] = this.time + skill.cd;
    p.dirty = true;
    if (msg.f === 1 || msg.f === -1) p.f = msg.f;
    this.send(p, { t: 'cd', id: skill.id, s: skill.cd });

    const z = this.zones.get(p.zone);
    const cx = p.x + BODY.w / 2;
    const cy = p.y + BODY.h / 2;
    const fx = { k: 'skill', by: p.id, id: skill.id, cls: p.c.cls, f: p.f, x: Math.round(cx), y: Math.round(cy) };
    z.fx.push(fx);
    const mobs = [...z.mobs.values()].filter((m) => m.alive);
    // Distance from the player to the nearest edge of a monster.
    const gapX = (m, x) => Math.max(0, m.x - x, x - (m.x + m.w));
    const gapY = (m, y) => Math.max(0, m.y - y, y - (m.y + m.h));
    const strike = (list) => { for (const m of list) this.hit(z, p, m, skill.power, skill.slow); };

    if (skill.kind === 'melee') {
      strike(mobs.filter((m) => gapX(m, cx) < skill.range && gapY(m, cy) < 26 && (m.x + m.w / 2 - cx) * p.f > -m.w / 2 - 4));
    } else if (skill.kind === 'nova') {
      strike(mobs.filter((m) => Math.hypot(gapX(m, cx), gapY(m, cy)) < skill.range));
      if (skill.heal) this.healAround(z, p, skill.heal, skill.range);
    } else if (skill.kind === 'bolt') {
      const ahead = mobs
        .filter((m) => gapX(m, cx) < skill.range && gapY(m, cy) < 22 && (m.x + m.w / 2 - cx) * p.f > -m.w / 2)
        .sort((a, b) => gapX(a, cx) - gapX(b, cx));
      const first = ahead[0];
      fx.tx = Math.round(first ? cx + p.f * Math.max(8, gapX(first, cx)) : cx + p.f * skill.range);
      fx.ty = Math.round(first ? Math.max(first.y, Math.min(cy, first.y + first.h)) : cy);
      if (first) strike(skill.splash ? mobs.filter((m) => m === first || Math.hypot(gapX(m, fx.tx), gapY(m, fx.ty)) < skill.splash) : [first]);
    } else if (skill.kind === 'heal') this.healAround(z, p, skill.power, skill.range);
    else if (skill.kind === 'buff') {
      for (const ally of skill.party ? this.allies(z, p, skill.range) : [p]) {
        ally.buffs[skill.stat] = skill.amount;
        ally.buffs[`${skill.stat}Until`] = this.time + skill.time;
        this.changed(ally);
      }
    }
  }

  allies(z, p, range) {
    if (!p.party) return [p];
    return p.party.members.filter((m) => m === p || (m.zone === z.id && !m.dead && Math.hypot(m.x - p.x, m.y - p.y) < range));
  }

  healAround(z, p, power, range) {
    for (const ally of this.allies(z, p, range)) {
      const amount = Math.min(ally.stats.hp - ally.c.hp, Math.round(p.stats.atk * power));
      if (amount <= 0) continue;
      ally.c.hp += amount;
      ally.dirty = true;
      z.fx.push({ k: 'heal', n: ally.id, d: amount });
    }
  }

  hit(z, p, mob, power, slow = 0) {
    if (!mob.alive) return;
    const crit = this.random() < p.stats.crit;
    const damage = Math.max(1, Math.round(p.stats.atk * power * (0.9 + this.random() * 0.2) * (crit ? 1.8 : 1)));
    const dealt = Math.min(mob.hp, damage);
    mob.hp -= dealt;
    mob.slow = Math.max(mob.slow, slow);
    mob.hits.set(p.id, (mob.hits.get(p.id) ?? 0) + dealt);
    p.foughtAt = this.time;
    z.fx.push({ k: 'hit', m: mob.id, d: damage, c: crit ? 1 : 0 });
    if (mob.hp <= 0) this.kill(z, mob);
    else if (mob.def.summons && !mob.summoned && mob.hp < mob.def.hp / 2) {
      mob.summoned = true;
      for (const side of [-60, 60]) this.spawn(z, mob.def.summons, { x: mob.x + side, y: mob.homeY }).temporary = true;
      this.announce(`${mob.def.name} calls for help!`, z);
    }
  }

  stomp(p, msg) {
    const z = this.zones.get(p.zone);
    const mob = z.mobs.get(msg.id);
    if (!mob?.alive || p.stompAt > this.time) return;
    const near = Math.abs(p.x + 4.5 - (mob.x + mob.w / 2)) < mob.w / 2 + 26 && Math.abs(p.y + BODY.h - mob.y) < 34;
    if (!near) return;
    p.stompAt = this.time + 0.35;
    p.inv = Math.max(p.inv, 0.45);
    this.hit(z, p, mob, 1.2);
  }

  kill(z, mob) {
    mob.alive = false;
    mob.respawnAt = this.time + (mob.def.respawn ?? RESPAWN);
    z.fx.push({ k: 'die', m: mob.id, x: Math.round(mob.x), y: Math.round(mob.y), mk: mob.kind });
    // Fighters earn the reward, and so do party members close enough to help.
    const winners = new Set();
    for (const name of mob.hits.keys()) {
      const p = this.players.get(name.toLowerCase());
      if (!p || p.zone !== z.id) continue;
      winners.add(p);
      for (const m of p.party?.members ?? []) if (m.zone === z.id && !m.dead && Math.abs(m.x - mob.x) < SHARE_RANGE) winners.add(m);
    }
    const share = winners.size > 1 ? 0.75 : 1;
    for (const p of winners) this.reward(z, p, mob, share);
    // The great ones are news everywhere, the others only where they fell.
    if (mob.def.boss) this.announce(`${mob.def.name} was defeated by ${[...winners].slice(0, 6).map((p) => p.id).join(', ')}.`, mob.def.crown || mob.def.event ? null : z);
    if (this.event?.mob === mob) this.event = null;
    if (mob.temporary) z.mobs.delete(mob.id);
  }

  reward(z, p, mob, share) {
    const { def } = mob;
    const { c } = p;
    c.kills++;
    const tooEasy = c.level > def.level + 6;
    const gold = Math.round(def.gold[0] + this.random() * (def.gold[1] - def.gold[0]));
    addGold(c, gold);
    this.gainXp(p, def.xp * share * (tooEasy ? 0.2 : 1));
    const loot = [];
    for (const [drop, chance] of def.drops) {
      if (this.random() >= chance) continue;
      const id = forClass(drop, c.cls);
      if (addItem(c.bag, id)) loot.push(id);
      else this.toast(p, `Your bag is full. You left ${ITEMS[id].name} behind.`);
    }
    this.send(p, { t: 'loot', gold, items: loot, x: Math.round(mob.x + mob.w / 2), y: Math.round(mob.y) });
    for (const [id, n] of Object.entries(c.quests.active)) {
      const { goal } = QUEST[id];
      if (goal.kill === mob.kind && n < goal.n) this.progress(p, id, n + 1);
    }
    this.changed(p);
  }

  gainXp(p, xp) {
    if (!addXp(p.c, xp)) return;
    this.changed(p);
    p.c.hp = p.stats.hp;
    p.c.mp = p.stats.mp;
    this.zones.get(p.zone).fx.push({ k: 'level', n: p.id, l: p.c.level });
    const learned = CLASSES[p.c.cls].skills.find((s) => s.level === p.c.level);
    if (learned) this.toast(p, `New skill: ${learned.name}`);
    if (p.party) this.social.sendParty(p.party);
  }

  hurt(p, raw, fromX, plain = false) {
    if (p.inv > 0 || p.dead) return;
    const damage = Math.max(1, plain ? raw : Math.round(raw * (45 / (45 + p.stats.def)) * (0.9 + this.random() * 0.2)));
    p.c.hp = Math.max(0, p.c.hp - damage);
    p.inv = 0.9;
    p.foughtAt = this.time;
    p.dirty = true;
    this.zones.get(p.zone).fx.push({ k: 'hurt', n: p.id, d: damage, x: Math.round(fromX) });
    if (p.c.hp > 0) return;
    p.dead = true;
    if (p.trade) this.social.cancelTrade(p.trade, 'The trade was cancelled.');
    this.send(p, { t: 'dead' });
  }

  revive(p) {
    if (!p.dead) return;
    p.dead = false;
    p.buffs = {};
    this.changed(p);
    p.c.hp = p.stats.hp;
    p.c.mp = p.stats.mp;
    this.enter(p, 'town', 'start');
  }

  // --- Items and shops ------------------------------------------------------

  use(p, id) {
    if (!Object.hasOwn(ITEMS, id) || ITEMS[id].slot !== 'use' || p.trade) return;
    const item = ITEMS[id];
    if (!countItem(p.c.bag, id)) return this.toast(p, `You have no ${item.name.toLowerCase()} left.`);
    if (p.potionAt > this.time) return this.toast(p, 'You are still drinking the last one.');
    const { hp, mp } = p.stats;
    if ((!item.hp || p.c.hp >= hp) && (!item.mp || p.c.mp >= mp)) return this.toast(p, 'You do not need that now.');
    removeItem(p.c.bag, id);
    p.potionAt = this.time + POTION_WAIT;
    p.c.hp = Math.min(hp, p.c.hp + (item.hp ?? 0));
    p.c.mp = Math.min(mp, p.c.mp + (item.mp ?? 0));
    this.zones.get(p.zone).fx.push({ k: 'heal', n: p.id, d: item.hp ?? item.mp, mp: item.mp ? 1 : 0 });
    this.send(p, { t: 'cd', id: 'potion', s: POTION_WAIT });
    this.changed(p);
  }

  equip(p, id) {
    if (!Object.hasOwn(ITEMS, id) || p.trade || !countItem(p.c.bag, id)) return;
    if (!canEquip(p.c, id)) return this.toast(p, 'You cannot wear that yet.');
    const { slot } = ITEMS[id];
    const old = p.c.gear[slot];
    removeItem(p.c.bag, id);
    if (old) addItem(p.c.bag, old);
    p.c.gear[slot] = id;
    this.changed(p);
  }

  unequip(p, slot) {
    if (p.trade || !['weapon', 'armor', 'charm'].includes(slot) || !p.c.gear[slot]) return;
    if (!addItem(p.c.bag, p.c.gear[slot])) return this.toast(p, 'Your bag is full.');
    p.c.gear[slot] = null;
    this.changed(p);
  }

  nearNpc(p, id) {
    const npc = this.zones.get(p.zone).map.npcs.find((n) => n.id === id);
    return Boolean(npc) && Math.abs(npc.x - p.x) < TALK_RANGE;
  }

  readCount(msg) {
    return Number.isInteger(msg.n) && msg.n >= 1 && msg.n <= 20 ? msg.n : 0;
  }

  buy(p, msg) {
    const n = this.readCount(msg);
    if (!n || p.trade || !Object.hasOwn(SHOPS, msg.shop) || !this.nearNpc(p, msg.shop)) return;
    if (!SHOPS[msg.shop].some((id) => forClass(id, p.c.cls) === msg.id)) return;
    const cost = ITEMS[msg.id].price * n;
    if (p.c.gold < cost) return this.toast(p, 'Not enough gold.');
    if (!addItem(p.c.bag, msg.id, n)) return this.toast(p, 'Your bag is full.');
    addGold(p.c, -cost);
    this.changed(p);
  }

  sell(p, msg) {
    const n = this.readCount(msg);
    if (!n || p.trade || !Object.hasOwn(ITEMS, msg.id) || !Object.keys(SHOPS).some((id) => this.nearNpc(p, id))) return;
    if (!removeItem(p.c.bag, msg.id, isStack(msg.id) ? n : 1)) return;
    addGold(p.c, sellPrice(msg.id) * (isStack(msg.id) ? n : 1));
    this.changed(p);
  }

  // --- Quests and travel ----------------------------------------------------

  quest(p, msg) {
    if (!Object.hasOwn(QUEST, msg.id)) return;
    const q = QUEST[msg.id];
    const { active, done } = p.c.quests;
    if (msg.a === 'take') {
      const i = QUESTS.indexOf(q);
      if (q.id in active || done.includes(q.id) || (i > 0 && !done.includes(QUESTS[i - 1].id)) || !this.nearNpc(p, q.giver)) return;
      active[q.id] = q.goal.reach === p.zone ? 1 : 0;
    } else if (msg.a === 'turn') {
      if (!(q.id in active) || active[q.id] < (q.goal.n ?? 1) || !this.nearNpc(p, q.turnIn ?? q.giver)) return;
      if (!giveItems(p.c, q.items)) return this.toast(p, 'Make room in your bag for the reward first.');
      delete active[q.id];
      done.push(q.id);
      addGold(p.c, q.gold);
      this.gainXp(p, q.xp);
      this.send(p, { t: 'done', id: q.id });
      this.save([p]);
    } else return;
    this.changed(p);
  }

  progress(p, id, n) {
    p.c.quests.active[id] = n;
    const { goal, name } = QUEST[id];
    if (n >= (goal.n ?? 1)) this.toast(p, `Quest ready to hand in: ${name}`);
    p.dirty = true;
  }

  portal(p) {
    const portal = this.zones.get(p.zone).map.portals.find((o) => Math.abs(o.x - (p.x + 4.5)) < 26 && Math.abs(o.y - (p.y + BODY.h)) < 30);
    if (!portal) return;
    const { minLevel, name } = ZONES[portal.to];
    if (p.c.level < minLevel) return this.toast(p, `${name} opens at level ${minLevel}.`);
    this.enter(p, portal.to, portal.at);
  }

  home(p) {
    if (p.zone === 'town') return;
    if (this.time - p.foughtAt < 6) return this.toast(p, 'You cannot travel while fighting.');
    if (p.homeAt > this.time) return this.toast(p, 'You can travel again in a moment.');
    p.homeAt = this.time + 30;
    this.enter(p, 'town', 'start');
  }

  // --- The clock ------------------------------------------------------------

  announce(text, zone = null) {
    for (const p of zone ? zone.players : this.players.values()) this.send(p, { t: 'chat', ch: 'system', text });
  }

  tick(dt = TICK) {
    this.time += dt;
    this.runEvent();
    const regen = this.time >= this.regenAt;
    if (regen) this.regenAt = this.time + 1;
    for (const z of this.zones.values()) if (z.players.size) this.tickZone(z, dt, regen);
    for (const p of this.players.values()) {
      if (!p.dirty) continue;
      p.dirty = false;
      this.send(p, { t: 'me', c: p.c, st: p.stats, need: xpNeed(p.c.level), guild: p.guild, buffs: Object.keys(p.buffs).filter((k) => !k.endsWith('Until')) });
    }
    if (regen) for (const party of this.social.parties.values()) this.social.sendParty(party);
    if (this.time >= this.saveAt) {
      this.saveAt = this.time + SAVE_EVERY;
      if (this.players.size) this.save([...this.players.values()]);
    }
  }

  tickZone(z, dt, regen) {
    const players = [...z.players];
    for (const p of players) {
      p.inv = Math.max(0, p.inv - dt);
      for (const stat of ['atk', 'def']) {
        if (p.buffs[stat] && p.buffs[`${stat}Until`] < this.time) {
          delete p.buffs[stat];
          delete p.buffs[`${stat}Until`];
          this.changed(p);
        }
      }
      if (regen && !p.dead) this.regen(p, z);
    }
    for (const mob of [...z.mobs.values()]) {
      if (!mob.alive) {
        if (!mob.temporary && this.time >= mob.respawnAt) mob.reset();
        continue;
      }
      const steps = Math.max(1, Math.round(dt / STEP));
      for (let i = 0; i < steps; i++) {
        const event = mob.update(dt / steps, z.map.level, players);
        if (event === 'windup') z.fx.push({ k: 'windup', m: mob.id });
        else if (event === 'slam') {
          z.fx.push({ k: 'slam', x: Math.round(mob.x + mob.w / 2), y: Math.round(mob.y + mob.h) });
          for (const p of players) if (mob.slamHits(p)) this.hurt(p, mob.def.atk * 1.5, mob.x + mob.w / 2);
        }
      }
      for (const p of players) {
        if (p.dead || p.inv > 0) continue;
        if (p.x < mob.x + mob.w - 1 && p.x + BODY.w > mob.x + 1 && p.y + 2 < mob.y + mob.h && p.y + BODY.h > mob.y + 3) {
          this.hurt(p, mob.def.atk, mob.x + mob.w / 2);
        }
      }
    }
    const snap = {
      t: 'snap',
      p: players.map((p) => [p.id, Math.round(p.x), Math.round(p.y), p.f, p.a, Math.ceil((p.c.hp / p.stats.hp) * 100), p.c.cls, p.c.level, p.dead ? 1 : 0, p.guild ?? '', p.c.gear.weapon ?? '', p.c.gear.armor ?? '']),
      m: [...z.mobs.values()].filter((m) => m.alive).map((m) => [m.id, m.kind, Math.round(m.x), Math.round(m.y), m.dir, Math.ceil((m.hp / m.def.hp) * 100), m.windup > 0 ? 1 : 0, m.slow > 0 ? 1 : 0]),
    };
    if (z.fx.length) snap.e = z.fx;
    z.fx = [];
    for (const p of players) this.send(p, snap);
  }

  regen(p, z) {
    const { c, stats: s } = p;
    const calm = this.time - p.foughtAt > 5;
    const hp = Math.min(s.hp, c.hp + s.hp * (z.map.def.safe ? 0.1 : calm ? 0.04 : 0));
    const mp = Math.min(s.mp, c.mp + Math.max(1, s.mp * (calm ? 0.06 : 0.035)));
    if (Math.round(hp) === c.hp && Math.round(mp) === c.mp) return;
    c.hp = Math.round(hp);
    c.mp = Math.round(mp);
    p.dirty = true;
  }

  /** Every few minutes a cursed hoard, a chest that bites, appears somewhere for everyone to hunt together. */
  runEvent() {
    if (this.event && this.time > this.event.until) {
      this.zones.get(this.event.zone).mobs.delete(this.event.mob.id);
      this.event = null;
      this.announce('The cursed hoard crept away.');
    }
    if (this.time < this.eventAt) return;
    this.eventAt = this.time + EVENT_EVERY;
    if (this.event || !this.players.size) return;
    const id = EVENT_ZONES[Math.floor(this.random() * EVENT_ZONES.length)];
    const z = this.zone(id);
    const { homes } = z.map;
    const mob = this.spawn(z, 'golden', homes[Math.floor(homes.length / 2)]);
    mob.temporary = true;
    this.event = { zone: id, mob, until: this.time + EVENT_LASTS };
    this.announce(`World event: a cursed hoard appeared in ${ZONES[id].name}!`);
  }
}

export { MONSTERS };
