import test from 'node:test';
import assert from 'node:assert/strict';
import { Realm, TICK } from '../src/mmo/sim/Realm.js';
import { CLASSES } from '../src/mmo/data/classes.js';
import { ITEMS, SHOPS, STACK, forClass } from '../src/mmo/data/items.js';
import { MONSTERS } from '../src/mmo/data/monsters.js';
import { QUESTS } from '../src/mmo/data/quests.js';
import { ZONES } from '../src/mmo/data/zones.js';
import { BAG_SIZE, MAX_LEVEL, addItem, addXp, countItem, createCharacter, removeItem, reviveCharacter, stats, xpNeed } from '../src/mmo/sim/character.js';

function setup({ random = () => 0.5 } = {}) {
  const log = [];
  const saves = { chars: {}, guilds: {} };
  let now = 1000;
  const realm = new Realm({
    send: (key, msg) => log.push([key, msg]),
    saveChars: (list) => list.forEach((c) => { saves.chars[c.name] = structuredClone(c); }),
    saveGuild: (name, g) => { saves.guilds[name] = g && structuredClone(g); },
  }, { clock: () => now, random });
  realm.eventAt = Infinity;
  const run = (s) => { for (let t = 0; t < s; t += TICK) { now += TICK; realm.tick(); } };
  const add = (name, cls = 'warrior', edit = () => {}) => {
    const c = createCharacter(name, cls);
    edit(c);
    return realm.join(name, c);
  };
  const got = (name, t) => log.filter(([k, m]) => k === name && m.t === t).map(([, m]) => m);
  const at = (p, npc) => { const n = realm.zones.get(p.zone).map.npcs.find((o) => o.id === npc); realm.place(p, { x: n.x, y: n.y - 16 }); };
  const pass = (s) => { now += s; };
  return { realm, log, saves, run, add, got, at, pass };
}
const mobOf = (realm, zone, kind) => [...realm.zones.get(zone).mobs.values()].find((m) => m.kind === kind && m.alive);
const slay = (realm, p, mob) => realm.hit(realm.zones.get(p.zone), p, mob, 9999);

test('all game data refers to things that exist', () => {
  for (const cls of Object.keys(CLASSES)) {
    for (const list of Object.values(SHOPS)) for (const id of list) assert.ok(ITEMS[forClass(id, cls)], id);
    for (const m of Object.values(MONSTERS)) for (const [id] of m.drops) assert.ok(ITEMS[forClass(id, cls)], id);
    for (const q of QUESTS) for (const [id] of q.items) assert.ok(ITEMS[forClass(id, cls)], id);
  }
  for (const q of QUESTS) assert.ok(MONSTERS[q.goal.kill] || ZONES[q.goal.reach], q.id);
});

test('bags stack, fill up and never half-apply', () => {
  const bag = [];
  assert.ok(addItem(bag, 'hp1', STACK + 1));
  assert.equal(bag.length, 2);
  assert.equal(removeItem(bag, 'hp1', STACK + 2), false);
  assert.equal(countItem(bag, 'hp1'), STACK + 1);
  while (bag.length < BAG_SIZE) addItem(bag, 'a1');
  assert.equal(addItem(bag, 'a1'), false);
  assert.equal(addItem(bag, 'hp1', STACK), false);
  assert.equal(countItem(bag, 'hp1'), STACK + 1);
});

test('levels raise stats and stop at the top', () => {
  const c = createCharacter('Ada', 'mage');
  const before = stats(c);
  assert.equal(addXp(c, xpNeed(1) + xpNeed(2) + 1), 2);
  assert.equal(c.level, 3);
  assert.equal(c.xp, 1);
  assert.ok(stats(c).atk > before.atk);
  addXp(c, 1e9);
  assert.equal(c.level, MAX_LEVEL);
});

test('damaged or edited saves are repaired', () => {
  const c = createCharacter('Ada', 'mage');
  const back = reviveCharacter({ ...c, level: 999, gold: NaN, zone: 'constructor', bag: [{ id: 'toString', n: 1 }, null, { id: 'hp1', n: 5 }], gear: { weapon: 'a1' }, quests: { done: ['x', 'q1'], active: { __proto__: 1 } } });
  assert.equal(back.level, MAX_LEVEL);
  assert.equal(back.gold, 0);
  assert.equal(back.zone, 'town');
  assert.deepEqual(back.bag, [{ id: 'hp1', n: 5 }]);
  assert.equal(back.gear.weapon, null);
  assert.deepEqual(back.quests.done, ['q1']);
  assert.equal(reviveCharacter({ name: 'x' }), null);
});

test('the realm refuses teleporting, speeding and walking into walls', () => {
  const { realm, add, got, pass } = setup();
  const p = add('Ada');
  const x = p.x;
  realm.handle(p, { t: 'mv', s: p.seq, x: x + 400, y: p.y, f: 1, a: 1 });
  assert.equal(p.x, x);
  assert.equal(got('Ada', 'pos').length, 1);
  for (let i = 0; i < 50; i++) { pass(0.02); realm.handle(p, { t: 'mv', s: p.seq, x: p.x + 20, y: p.y, f: 1, a: 1 }); }
  assert.ok(p.x - x < 260, `moved ${p.x - x} in one second`);
  const y = p.y;
  pass(1);
  realm.handle(p, { t: 'mv', s: p.seq, x: p.x, y: y + 24, f: 1, a: 0 });
  assert.equal(p.y, y);
  realm.handle(p, { t: 'mv', s: p.seq, x: NaN, y, f: 1 });
  assert.ok(Number.isFinite(p.x));
});

test('normal running is accepted', () => {
  const { realm, add, got, pass } = setup();
  const p = add('Ada');
  for (let i = 0; i < 40; i++) { pass(0.1); realm.handle(p, { t: 'mv', s: p.seq, x: p.x + 11.8, y: p.y, f: 1, a: 1 }); }
  assert.equal(got('Ada', 'pos').length, 0);
});

test('skills need the level, mana, and a finished cooldown', () => {
  const { realm, add, run } = setup();
  const p = add('Ada', 'warrior');
  realm.enter(p, 'greenwood', 'start');
  const mob = mobOf(realm, 'greenwood', 'slime');
  mob.x = p.x + 20;
  mob.hp = 1000;
  realm.handle(p, { t: 'skill', id: 'quake', f: 1 });
  assert.equal(mob.hp, 1000);
  realm.handle(p, { t: 'skill', id: 'slash', f: 1 });
  const once = mob.hp;
  assert.ok(once < 1000);
  realm.handle(p, { t: 'skill', id: 'slash', f: 1 });
  assert.equal(mob.hp, once);
  run(0.6);
  mob.x = p.x + 20;
  mob.y = p.y + 6;
  realm.handle(p, { t: 'skill', id: 'slash', f: 1 });
  assert.ok(mob.hp < once);
  p.c.level = 3;
  p.c.mp = 0;
  const hp = mob.hp;
  realm.handle(p, { t: 'skill', id: 'cleave', f: 1 });
  assert.equal(mob.hp, hp);
});

test('kills give xp, gold and quest progress, and monsters come back', () => {
  const { realm, add, at, run, got } = setup({ random: () => 0.01 });
  const p = add('Ada');
  at(p, 'rowan');
  realm.handle(p, { t: 'quest', a: 'take', id: 'q2' });
  assert.deepEqual(p.c.quests.active, {});
  realm.handle(p, { t: 'quest', a: 'take', id: 'q1' });
  realm.enter(p, 'greenwood', 'start');
  const gold = p.c.gold;
  for (let i = 0; i < 5; i++) slay(realm, p, mobOf(realm, 'greenwood', 'slime'));
  assert.ok(p.c.gold > gold);
  assert.ok(p.c.level > 1);
  assert.equal(p.c.quests.active.q1, 5);
  assert.ok(got('Ada', 'loot')[0].items.includes('gel'));
  realm.handle(p, { t: 'quest', a: 'turn', id: 'q1' });
  assert.ok('q1' in p.c.quests.active, 'must return to the giver');
  run(16);
  assert.equal([...realm.zones.get('greenwood').mobs.values()].filter((m) => m.alive).length, 17);
  realm.enter(p, 'town', 'start');
  at(p, 'rowan');
  realm.handle(p, { t: 'quest', a: 'turn', id: 'q1' });
  realm.handle(p, { t: 'quest', a: 'turn', id: 'q1' });
  assert.deepEqual(p.c.quests.done, ['q1']);
});

test('the whole quest line can be finished', () => {
  const { realm, add, at } = setup();
  const p = add('Ada', 'healer', (c) => { c.level = 16; });
  const home = { rowan: 'town', wren: 'duskfall', pella: 'crystal', tor: 'frostpeak' };
  for (const q of QUESTS) {
    realm.enter(p, home[q.giver], 'start');
    at(p, q.giver);
    realm.handle(p, { t: 'quest', a: 'take', id: q.id });
    assert.ok(q.id in p.c.quests.active, `${q.id} taken`);
    if (q.goal.reach) realm.enter(p, q.goal.reach, 'start');
    else {
      const zone = Object.keys(ZONES).find((z) => ZONES[z].mobs.some((m) => m[0] === q.goal.kill) || ZONES[z].bosses?.some((b) => b[0] === q.goal.kill));
      realm.enter(p, zone, 'start');
      for (let i = 0; i < q.goal.n; i++) {
        const mob = mobOf(realm, zone, q.goal.kill);
        slay(realm, p, mob);
        mob.reset();
      }
    }
    realm.enter(p, home[q.turnIn ?? q.giver], 'start');
    at(p, q.turnIn ?? q.giver);
    realm.handle(p, { t: 'quest', a: 'turn', id: q.id });
    assert.ok(p.c.quests.done.includes(q.id), `${q.id} done`);
  }
});

test('a hero saved before the new quests were added can carry on', () => {
  const { realm, add, at } = setup();
  const p = add('Ada', 'mage', (c) => { c.level = 17; c.quests.done = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9']; });
  const next = QUESTS.find((q) => !p.c.quests.done.includes(q.id));
  assert.equal(next.id, 'b1');
  at(p, next.giver);
  realm.handle(p, { t: 'quest', a: 'take', id: next.id });
  assert.ok('b1' in p.c.quests.active);
});

test('every boss lives somewhere, and every item can be found', () => {
  const homes = Object.values(ZONES).flatMap((z) => [...z.mobs, ...(z.bosses ?? [])].map((m) => m[0]));
  for (const [id, m] of Object.entries(MONSTERS)) assert.ok(m.event || homes.includes(id), id);
  for (const cls of Object.keys(CLASSES)) {
    const found = new Set([...Object.values(SHOPS).flat(), ...Object.values(MONSTERS).flatMap((m) => m.drops.map((d) => d[0])), ...QUESTS.flatMap((q) => q.items.map((i) => i[0]))].map((id) => forClass(id, cls)));
    for (const [id, item] of Object.entries(ITEMS)) if (!item.cls || item.cls === cls) assert.ok(found.has(id), id);
  }
});

test('monsters chase and hurt, death sends you home', () => {
  const { realm, add, run, got } = setup();
  const p = add('Ada');
  realm.enter(p, 'greenwood', 'start');
  const mob = mobOf(realm, 'greenwood', 'slime');
  realm.place(p, { x: mob.x + 50, y: mob.y + mob.h - 16 });
  run(5);
  assert.ok(p.c.hp < p.stats.hp, 'was hurt');
  p.c.hp = 1;
  p.inv = 0;
  realm.hurt(p, 50, p.x);
  assert.ok(p.dead);
  assert.equal(got('Ada', 'dead').length, 1);
  realm.handle(p, { t: 'skill', id: 'slash' });
  realm.handle(p, { t: 'respawn' });
  assert.equal(p.zone, 'town');
  assert.equal(p.c.hp, p.stats.hp);
});

test('the boss slam can be jumped, and the boss calls for help', () => {
  const { realm, add } = setup();
  const p = add('Ada', 'warrior', (c) => { c.level = 15; });
  realm.enter(p, 'keep', 'start');
  const king = mobOf(realm, 'keep', 'king');
  const floor = king.y + king.h - 16;
  assert.ok(king.slamHits({ x: king.x - 20, y: floor }));
  assert.ok(!king.slamHits({ x: king.x - 20, y: floor - 30 }));
  const z = realm.zones.get('keep');
  const before = z.mobs.size;
  realm.hit(z, p, king, 100);
  assert.equal(z.mobs.size, before + 2);
});

test('zones are locked by level', () => {
  const { realm, add } = setup();
  const p = add('Ada');
  realm.enter(p, 'greenwood', 'exit');
  const gate = realm.zones.get('greenwood').map.portals[1];
  realm.place(p, { x: gate.x, y: gate.y - 16 });
  realm.handle(p, { t: 'portal' });
  assert.equal(p.zone, 'greenwood');
  p.c.level = 4;
  realm.handle(p, { t: 'portal' });
  assert.equal(p.zone, 'duskfall');
});

test('shops check place, stock, price and amounts', () => {
  const { realm, add, at } = setup();
  const p = add('Ada', 'mage', (c) => { c.gold = 100; });
  const buy = (id, n = 1, shop = 'ivy') => realm.handle(p, { t: 'buy', shop, id, n });
  buy('hp1');
  assert.equal(p.c.gold, 100);
  at(p, 'ivy');
  buy('hp1', 2);
  assert.equal(p.c.gold, 76);
  for (const n of [-5, 0.5, 1e9, '3', NaN]) buy('hp1', n);
  buy('mage_w5');
  buy('__proto__');
  assert.equal(p.c.gold, 76);
  realm.handle(p, { t: 'sell', id: 'hp1', n: -3 });
  realm.handle(p, { t: 'sell', id: 'a5', n: 1 });
  assert.equal(p.c.gold, 76);
  realm.handle(p, { t: 'sell', id: 'hp1', n: 2 });
  assert.equal(p.c.gold, 82);
});

test('gear follows class and level', () => {
  const { realm, add } = setup();
  const p = add('Ada', 'mage', (c) => { addItem(c.bag, 'warrior_w2'); addItem(c.bag, 'mage_w2'); });
  realm.handle(p, { t: 'equip', id: 'warrior_w2' });
  realm.handle(p, { t: 'equip', id: 'mage_w2' });
  assert.equal(p.c.gear.weapon, 'mage_w1');
  p.c.level = 4;
  realm.handle(p, { t: 'equip', id: 'mage_w2' });
  assert.equal(p.c.gear.weapon, 'mage_w2');
  assert.equal(countItem(p.c.bag, 'mage_w1'), 1);
  assert.equal(countItem(p.c.bag, 'mage_w2'), 0);
});

const partyUp = (realm, a, b) => {
  realm.handle(a, { t: 'invite', kind: 'party', name: b.id });
  realm.handle(b, { t: 'answer', yes: true });
};

test('parties share rewards and healing', () => {
  const { realm, add, got } = setup();
  const a = add('Ada', 'healer', (c) => { c.level = 2; });
  const b = add('Bea');
  partyUp(realm, a, b);
  assert.equal(got('Bea', 'party').at(-1).members.length, 2);
  for (const p of [a, b]) realm.enter(p, 'greenwood', 'start');
  b.c.hp = 10;
  realm.handle(a, { t: 'skill', id: 'mend' });
  assert.ok(b.c.hp > 10);
  slay(realm, a, mobOf(realm, 'greenwood', 'slime'));
  assert.equal(b.c.kills, 1);
  realm.leave(a);
  assert.equal(b.party, null);
});

const openTrade = (realm, a, b) => {
  realm.handle(a, { t: 'invite', kind: 'trade', name: b.id });
  realm.handle(b, { t: 'answer', yes: true });
};

test('trades swap both sides, save together and keep totals', () => {
  const { realm, add, saves } = setup();
  const a = add('Ada', 'mage', (c) => { c.gold = 100; addItem(c.bag, 'a2'); });
  const b = add('Bea', 'mage', (c) => { c.gold = 10; });
  openTrade(realm, a, b);
  realm.handle(a, { t: 'trade', a: 'offer', items: [{ id: 'a2', n: 1 }], gold: 0 });
  realm.handle(b, { t: 'trade', a: 'offer', items: [], gold: 10 });
  realm.handle(a, { t: 'trade', a: 'ok', rev: 2 });
  realm.handle(b, { t: 'trade', a: 'ok', rev: 2 });
  assert.equal(countItem(b.c.bag, 'a2'), 1);
  assert.equal(countItem(a.c.bag, 'a2'), 0);
  assert.equal(a.c.gold, 110);
  assert.equal(b.c.gold, 0);
  assert.equal(saves.chars.Ada.gold + saves.chars.Bea.gold, 110);
});

test('trades cannot be cheated', () => {
  const { realm, add } = setup();
  const a = add('Ada', 'mage', (c) => { c.gold = 100; addItem(c.bag, 'a2'); });
  const b = add('Bea', 'mage', (c) => { c.gold = 50; });
  openTrade(realm, a, b);
  const offer = (p, items, gold) => realm.handle(p, { t: 'trade', a: 'offer', items, gold });
  offer(a, [{ id: 'a2', n: 1 }, { id: 'a2', n: 1 }], 0);
  offer(a, [], -50);
  offer(a, [], 101);
  offer(a, [{ id: 'a2', n: 0.5 }], 0);
  assert.equal(a.trade.rev, undefined, 'bad offers change nothing');
  offer(a, [{ id: 'a2', n: 1 }], 0);
  realm.handle(b, { t: 'trade', a: 'ok', rev: 1 });
  offer(a, [], 0);
  realm.handle(a, { t: 'trade', a: 'ok', rev: 2 });
  assert.ok(a.trade, 'changing the offer clears the approval');
  realm.handle(b, { t: 'trade', a: 'ok', rev: 1 });
  assert.ok(a.trade, 'approving an old offer does nothing');
  offer(a, [{ id: 'a2', n: 1 }], 0);
  realm.handle(a, { t: 'equip', id: 'a2' });
  assert.equal(countItem(a.c.bag, 'a2'), 1, 'items are held while trading');
  while (addItem(b.c.bag, 'a1'));
  realm.handle(a, { t: 'trade', a: 'ok', rev: 3 });
  realm.handle(b, { t: 'trade', a: 'ok', rev: 3 });
  assert.equal(countItem(a.c.bag, 'a2'), 1, 'a full bag cancels the trade');
  assert.equal(a.trade, null);
});

test('guilds: founding, joining, kicking and disbanding', () => {
  const { realm, add, at, saves } = setup();
  const a = add('Ada', 'mage', (c) => { c.gold = 250; });
  const b = add('Bea');
  realm.handle(a, { t: 'guild', a: 'create', name: 'Owls' });
  assert.equal(a.guild, null);
  at(a, 'odette');
  realm.handle(a, { t: 'guild', a: 'create', name: 'Owls' });
  assert.equal(a.guild, 'Owls');
  assert.equal(a.c.gold, 50);
  realm.handle(a, { t: 'invite', kind: 'guild', name: 'Bea' });
  realm.handle(b, { t: 'answer', yes: true });
  assert.deepEqual(saves.guilds.Owls.members, ['Ada', 'Bea']);
  realm.handle(b, { t: 'guild', a: 'kick', name: 'Ada' });
  assert.equal(a.guild, 'Owls');
  realm.leave(b);
  realm.handle(a, { t: 'guild', a: 'kick', name: 'Bea' });
  assert.deepEqual(saves.guilds.Owls.members, ['Ada']);
  realm.handle(a, { t: 'guild', a: 'leave' });
  assert.equal(saves.guilds.Owls, null);
});

test('chat is cleaned, limited and kept to its channel', () => {
  const { realm, add, got, run } = setup();
  const a = add('Ada');
  add('Bea');
  add('Cat');
  realm.handle(a, { t: 'chat', text: '  hi\u202e\u0007 there  ' });
  realm.handle(a, { t: 'chat', text: 'too soon' });
  assert.deepEqual(got('Bea', 'chat').map((m) => m.text), ['hi there']);
  run(1);
  realm.handle(a, { t: 'chat', ch: 'whisper', to: 'bea', text: 'secret' });
  assert.equal(got('Bea', 'chat').length, 2);
  assert.equal(got('Cat', 'chat').length, 1);
  run(1);
  realm.handle(a, { t: 'chat', text: 'x'.repeat(500) });
  assert.equal(got('Cat', 'chat').at(-1).text.length, 140);
});

test('nonsense messages are ignored', () => {
  const { realm, add, run } = setup();
  const p = add('Ada');
  const before = JSON.stringify(p.c);
  for (const t of ['mv', 'chat', 'skill', 'stomp', 'use', 'equip', 'unequip', 'buy', 'sell', 'quest', 'portal', 'invite', 'answer', 'guild', 'trade', 'respawn', '__proto__']) {
    for (const v of [undefined, null, {}, [], 'constructor', -1]) realm.handle(p, { t, id: v, slot: v, shop: v, n: v, a: v, kind: v, name: v, text: v, x: v, y: v, s: v });
  }
  for (const m of [null, 5, 'x', []]) realm.handle(p, m);
  assert.equal(JSON.stringify(p.c), before);
  run(1);
});

test('world events start, can be won and end', () => {
  const { realm, add, run, got } = setup();
  const p = add('Ada');
  realm.eventAt = 0;
  run(0.1);
  assert.ok(realm.event);
  const { mob, zone } = realm.event;
  realm.enter(p, zone, 'start');
  slay(realm, p, mob);
  assert.equal(realm.event, null);
  assert.ok(got('Ada', 'chat').some((m) => m.text.includes('defeated by Ada')));
  realm.eventAt = 0;
  run(0.1);
  realm.event.until = 0;
  run(0.1);
  assert.equal(realm.event, null);
});
