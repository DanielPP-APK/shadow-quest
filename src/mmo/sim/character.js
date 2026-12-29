import { CLASSES } from '../data/classes.js';
import { ITEMS, STACK, forClass, isStack } from '../data/items.js';
import { ZONES } from '../data/zones.js';
import { QUEST } from '../data/quests.js';

export const MAX_LEVEL = 30;
export const BAG_SIZE = 24;
export const MAX_GOLD = 9_999_999;
export const validName = (name) => typeof name === 'string' && /^[A-Za-z][A-Za-z0-9]{2,11}$/.test(name);
export const xpNeed = (level) => Math.round(30 * level ** 1.55);

export function createCharacter(name, cls) {
  if (!validName(name)) throw new Error('Names need 3 to 12 letters or numbers and start with a letter.');
  if (!Object.hasOwn(CLASSES, cls)) throw new Error('Pick a class.');
  const c = {
    v: 1, name, cls, level: 1, xp: 0, gold: 50, hp: 0, mp: 0, zone: 'town', kills: 0,
    bag: [{ id: 'hp1', n: 3 }, { id: 'mp1', n: 2 }],
    gear: { weapon: `${cls}_w1`, armor: null, charm: null },
    quests: { active: {}, done: [] },
  };
  const s = stats(c);
  c.hp = s.hp;
  c.mp = s.mp;
  return c;
}

export function stats(c, buffs = {}) {
  const { base, grow } = CLASSES[c.cls];
  const s = { crit: 0.1 };
  for (const key of ['hp', 'mp', 'atk', 'def']) s[key] = base[key] + grow[key] * (c.level - 1);
  for (const id of Object.values(c.gear)) {
    if (!id) continue;
    for (const key of ['hp', 'mp', 'atk', 'def']) s[key] += ITEMS[id][key] ?? 0;
  }
  if (buffs.atk) s.atk *= 1 + buffs.atk;
  if (buffs.def) s.def *= 1 + buffs.def;
  for (const key of ['hp', 'mp', 'atk', 'def']) s[key] = Math.round(s[key]);
  return s;
}

export const countItem = (bag, id) => bag.reduce((n, slot) => n + (slot.id === id ? slot.n : 0), 0);

/** Adds everything or nothing. */
export function addItem(bag, id, n = 1) {
  const max = isStack(id) ? STACK : 1;
  let room = (BAG_SIZE - bag.length) * max;
  if (max > 1) for (const slot of bag) if (slot.id === id) room += max - slot.n;
  if (room < n) return false;
  if (max > 1) {
    for (const slot of bag) {
      if (slot.id !== id || !n) continue;
      const k = Math.min(n, max - slot.n);
      slot.n += k;
      n -= k;
    }
  }
  while (n > 0) {
    const k = Math.min(n, max);
    bag.push({ id, n: k });
    n -= k;
  }
  return true;
}

export function removeItem(bag, id, n = 1) {
  if (countItem(bag, id) < n) return false;
  for (let i = bag.length - 1; i >= 0 && n > 0; i--) {
    if (bag[i].id !== id) continue;
    const k = Math.min(n, bag[i].n);
    bag[i].n -= k;
    n -= k;
    if (!bag[i].n) bag.splice(i, 1);
  }
  return true;
}

/** Returns how many levels were gained. */
export function addXp(c, xp) {
  let gained = 0;
  if (c.level >= MAX_LEVEL) return 0;
  c.xp += Math.round(xp);
  while (c.level < MAX_LEVEL && c.xp >= xpNeed(c.level)) {
    c.xp -= xpNeed(c.level);
    c.level++;
    gained++;
  }
  if (c.level >= MAX_LEVEL) c.xp = 0;
  return gained;
}

export const addGold = (c, n) => { c.gold = Math.max(0, Math.min(MAX_GOLD, c.gold + n)); };

export function canEquip(c, id) {
  const item = ITEMS[id];
  return ['weapon', 'armor', 'charm'].includes(item.slot) && (!item.cls || item.cls === c.cls) && c.level >= (item.level ?? 1);
}

/** Gives rewards, or returns false and changes nothing when the bag is too full. */
export function giveItems(c, items) {
  const bag = structuredClone(c.bag);
  for (const [id, n] of items) if (!addItem(bag, forClass(id, c.cls), n)) return false;
  c.bag = bag;
  return true;
}

/** Repairs a stored character, dropping anything this version does not know. */
export function reviveCharacter(raw) {
  if (!raw || !validName(raw.name) || !Object.hasOwn(CLASSES, raw.cls)) return null;
  const c = createCharacter(raw.name, raw.cls);
  const int = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : fallback);
  c.level = int(raw.level, 1, MAX_LEVEL, 1);
  c.xp = int(raw.xp, 0, xpNeed(c.level) - 1, 0);
  c.gold = int(raw.gold, 0, MAX_GOLD, 0);
  c.kills = int(raw.kills, 0, 1e9, 0);
  c.zone = Object.hasOwn(ZONES, raw.zone) ? raw.zone : 'town';
  c.bag = [];
  for (const slot of Array.isArray(raw.bag) ? raw.bag : []) {
    if (slot && Object.hasOwn(ITEMS, slot.id)) addItem(c.bag, slot.id, int(slot.n, 1, STACK, 1));
  }
  for (const key of ['weapon', 'armor', 'charm']) {
    const id = raw.gear?.[key];
    c.gear[key] = id && Object.hasOwn(ITEMS, id) && ITEMS[id].slot === key ? id : null;
  }
  for (const id of raw.quests?.done ?? []) if (Object.hasOwn(QUEST, id) && !c.quests.done.includes(id)) c.quests.done.push(id);
  for (const [id, n] of Object.entries(raw.quests?.active ?? {})) if (Object.hasOwn(QUEST, id)) c.quests.active[id] = int(n, 0, 999, 0);
  const s = stats(c);
  c.hp = int(raw.hp, 1, s.hp, s.hp);
  c.mp = int(raw.mp, 0, s.mp, s.mp);
  return c;
}
