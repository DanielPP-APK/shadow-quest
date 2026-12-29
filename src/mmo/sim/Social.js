import { ITEMS } from '../data/items.js';
import { addGold, addItem, countItem, removeItem, validName } from './character.js';

export const PARTY_MAX = 4;
export const GUILD_MAX = 30;
export const GUILD_COST = 200;
const ASK_TIME = 30;
const OFFER_MAX = 8;

/** Chat, parties, guilds and trades. Everything here is decided on the realm, never by a client. */
export class Social {
  constructor(realm, guilds = {}) {
    this.realm = realm;
    this.parties = new Map();
    this.guilds = new Map(Object.entries(guilds));
    this.asks = new Map();
    this.nextParty = 1;
  }

  // --- Chat -----------------------------------------------------------------

  chat(p, msg) {
    const { realm } = this;
    if (typeof msg.text !== 'string') return;
    // eslint-disable-next-line no-control-regex
    const text = msg.text.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 140);
    if (!text) return;
    if (realm.time < p.chatAt) return realm.toast(p, 'You are typing too fast.');
    p.chatAt = realm.time + 0.8;
    const out = { t: 'chat', ch: 'all', from: p.id, text };
    if (msg.ch === 'party') {
      if (!p.party) return realm.toast(p, 'You are not in a party.');
      out.ch = 'party';
      this.toParty(p.party, out);
    } else if (msg.ch === 'guild') {
      const guild = this.guilds.get(p.guild);
      if (!guild) return realm.toast(p, 'You are not in a guild.');
      out.ch = 'guild';
      this.toGuild(guild, out);
    } else if (msg.ch === 'whisper') {
      const to = realm.players.get(String(msg.to).toLowerCase());
      if (!to) return realm.toast(p, 'That player is not online.');
      out.ch = 'whisper';
      out.to = to.id;
      realm.send(to, out);
      if (to !== p) realm.send(p, out);
    } else {
      for (const other of realm.players.values()) realm.send(other, out);
    }
  }

  // --- Invitations ----------------------------------------------------------

  invite(p, msg) {
    const { realm } = this;
    const { kind } = msg;
    if (!['party', 'guild', 'trade'].includes(kind)) return;
    const to = realm.players.get(String(msg.name).toLowerCase());
    if (!to || to === p) return realm.toast(p, 'That player is not online.');
    if (kind === 'party') {
      if (to.party) return realm.toast(p, `${to.id} is already in a party.`);
      if (p.party && p.party.members.length >= PARTY_MAX) return realm.toast(p, 'Your party is full.');
    } else if (kind === 'guild') {
      const guild = this.guilds.get(p.guild);
      if (!guild) return realm.toast(p, 'You are not in a guild.');
      if (to.guild) return realm.toast(p, `${to.id} is already in a guild.`);
      if (guild.members.length >= GUILD_MAX) return realm.toast(p, 'Your guild is full.');
    } else if (p.trade || to.trade) return realm.toast(p, 'One of you is already trading.');
    else if (p.zone !== to.zone) return realm.toast(p, 'You need to be in the same place to trade.');
    const pending = this.asks.get(to.id);
    if (pending && pending.until > realm.time) return realm.toast(p, `${to.id} is answering someone else.`);
    this.asks.set(to.id, { kind, from: p.id, until: realm.time + ASK_TIME });
    realm.send(to, { t: 'ask', kind, from: p.id, guild: kind === 'guild' ? p.guild : undefined });
    realm.toast(p, `Asked ${to.id}.`);
  }

  answer(p, msg) {
    const { realm } = this;
    const ask = this.asks.get(p.id);
    if (!ask) return;
    this.asks.delete(p.id);
    const from = realm.players.get(ask.from.toLowerCase());
    if (!from || ask.until < realm.time) return realm.toast(p, 'That invitation has expired.');
    if (msg.yes !== true) return realm.toast(from, `${p.id} said no.`);
    if (ask.kind === 'party') this.joinParty(from, p);
    else if (ask.kind === 'guild') this.joinGuild(from, p);
    else this.openTrade(from, p);
  }

  // --- Parties --------------------------------------------------------------

  joinParty(leader, p) {
    if (p.party) return;
    let party = leader.party;
    if (!party) {
      party = { id: this.nextParty++, members: [leader] };
      this.parties.set(party.id, party);
      leader.party = party;
    }
    if (party.members.length >= PARTY_MAX) return this.realm.toast(p, 'That party is full.');
    party.members.push(p);
    p.party = party;
    this.toParty(party, { t: 'chat', ch: 'party', text: `${p.id} joined the party.` });
    this.sendParty(party);
  }

  leaveParty(p) {
    const { party } = p;
    if (!party) return;
    party.members = party.members.filter((m) => m !== p);
    p.party = null;
    this.realm.send(p, { t: 'party', members: [] });
    this.toParty(party, { t: 'chat', ch: 'party', text: `${p.id} left the party.` });
    if (party.members.length < 2) {
      for (const m of party.members) {
        m.party = null;
        this.realm.send(m, { t: 'party', members: [] });
      }
      this.parties.delete(party.id);
    } else this.sendParty(party);
  }

  sendParty(party) {
    const members = party.members.map((m) => ({ name: m.id, cls: m.c.cls, level: m.c.level, hp: Math.round((m.c.hp / m.stats.hp) * 100), zone: m.zone }));
    this.toParty(party, { t: 'party', members });
  }

  toParty(party, msg) {
    for (const m of party.members) this.realm.send(m, msg);
  }

  // --- Guilds ---------------------------------------------------------------

  guild(p, msg) {
    const { realm } = this;
    if (msg.a === 'create') {
      if (!realm.nearNpc(p, 'odette')) return realm.toast(p, 'Talk to Clerk Odette in Hollowbrook.');
      if (p.guild) return realm.toast(p, 'Leave your guild first.');
      if (!validName(msg.name)) return realm.toast(p, 'Guild names need 3 to 12 letters or numbers.');
      const taken = [...this.guilds.keys()].some((g) => g.toLowerCase() === msg.name.toLowerCase());
      if (taken) return realm.toast(p, 'That guild name is taken.');
      if (p.c.gold < GUILD_COST) return realm.toast(p, `Founding a guild costs ${GUILD_COST} gold.`);
      addGold(p.c, -GUILD_COST);
      const guild = { name: msg.name, members: [p.id] };
      this.guilds.set(guild.name, guild);
      p.guild = guild.name;
      realm.changed(p);
      this.saveGuild(guild);
      realm.save([p]);
      realm.toast(p, `You founded ${guild.name}.`);
    } else if (msg.a === 'leave') this.leaveGuild(p.id, p.guild);
    else if (msg.a === 'kick') {
      const guild = this.guilds.get(p.guild);
      if (!guild || guild.members[0] !== p.id || msg.name === p.id || !guild.members.includes(msg.name)) return;
      this.leaveGuild(msg.name, guild.name);
    }
  }

  joinGuild(from, p) {
    const guild = this.guilds.get(from.guild);
    if (!guild || p.guild || guild.members.length >= GUILD_MAX) return;
    guild.members.push(p.id);
    p.guild = guild.name;
    this.realm.changed(p);
    this.saveGuild(guild);
    this.toGuild(guild, { t: 'chat', ch: 'guild', text: `${p.id} joined the guild.` });
  }

  /** Also used for members who are offline. The oldest member leads. */
  leaveGuild(name, guildName) {
    const guild = this.guilds.get(guildName);
    if (!guild) return;
    this.toGuild(guild, { t: 'chat', ch: 'guild', text: `${name} left the guild.` });
    guild.members = guild.members.filter((m) => m !== name);
    const p = this.realm.players.get(name.toLowerCase());
    if (p) {
      p.guild = null;
      this.realm.changed(p);
      this.realm.send(p, { t: 'guild', guild: null });
    }
    if (!guild.members.length) {
      this.guilds.delete(guildName);
      this.realm.hooks.saveGuild?.(guildName, null);
    } else this.saveGuild(guild);
  }

  guildOf(name) {
    for (const guild of this.guilds.values()) if (guild.members.includes(name)) return guild.name;
    return null;
  }

  saveGuild(guild) {
    this.realm.hooks.saveGuild?.(guild.name, guild);
    this.sendGuild(guild);
  }

  sendGuild(guild) {
    const members = guild.members.map((name) => ({ name, online: this.realm.players.has(name.toLowerCase()) }));
    this.toGuild(guild, { t: 'guild', guild: { name: guild.name, members } });
  }

  toGuild(guild, msg) {
    for (const name of guild.members) {
      const p = this.realm.players.get(name.toLowerCase());
      if (p) this.realm.send(p, msg);
    }
  }

  // --- Trades ---------------------------------------------------------------

  openTrade(a, b) {
    if (a.trade || b.trade || a.zone !== b.zone) return this.realm.toast(b, 'That trade is no longer possible.');
    const trade = { sides: [a, b].map((p) => ({ p, items: [], gold: 0, ok: false })) };
    a.trade = trade;
    b.trade = trade;
    this.sendTrade(trade);
  }

  trade(p, msg) {
    const { trade } = p;
    if (!trade) return;
    const mine = trade.sides.find((s) => s.p === p);
    if (msg.a === 'cancel') return this.cancelTrade(trade, `${p.id} cancelled the trade.`);
    if (msg.a === 'offer') {
      const offer = this.readOffer(p, msg);
      if (!offer) return this.realm.toast(p, 'You cannot offer that.');
      Object.assign(mine, offer);
      // Any change clears both approvals, so nobody can swap an item at the last moment.
      for (const s of trade.sides) s.ok = false;
      trade.rev = (trade.rev ?? 0) + 1;
    } else if (msg.a === 'ok') {
      // The approval must be for the offer now on the table.
      if (msg.rev !== (trade.rev ?? 0)) return;
      mine.ok = true;
      if (trade.sides.every((s) => s.ok)) return this.finishTrade(trade);
    } else return;
    this.sendTrade(trade);
  }

  readOffer(p, msg) {
    if (!Array.isArray(msg.items) || msg.items.length > OFFER_MAX) return null;
    if (!Number.isInteger(msg.gold) || msg.gold < 0 || msg.gold > p.c.gold) return null;
    const totals = new Map();
    for (const slot of msg.items) {
      if (!slot || !Object.hasOwn(ITEMS, slot.id) || !Number.isInteger(slot.n) || slot.n < 1) return null;
      totals.set(slot.id, (totals.get(slot.id) ?? 0) + slot.n);
    }
    for (const [id, n] of totals) if (countItem(p.c.bag, id) < n) return null;
    return { items: [...totals].map(([id, n]) => ({ id, n })), gold: msg.gold };
  }

  finishTrade(trade) {
    const [a, b] = trade.sides;
    // Work on copies: either both bags change or neither does.
    const bags = [structuredClone(a.p.c.bag), structuredClone(b.p.c.bag)];
    const ok = [a, b].every((s, i) => s.gold <= s.p.c.gold && s.items.every(({ id, n }) => removeItem(bags[i], id, n)))
      && [a, b].every((s, i) => s.items.every(({ id, n }) => addItem(bags[1 - i], id, n)));
    if (!ok) return this.cancelTrade(trade, 'The trade failed. Check that both bags have room.');
    a.p.c.bag = bags[0];
    b.p.c.bag = bags[1];
    addGold(a.p.c, b.gold - a.gold);
    addGold(b.p.c, a.gold - b.gold);
    this.realm.save([a.p, b.p]);
    this.cancelTrade(trade, 'Trade complete.');
  }

  cancelTrade(trade, text) {
    for (const { p } of trade.sides) {
      p.trade = null;
      this.realm.changed(p);
      this.realm.send(p, { t: 'trade', trade: null });
      this.realm.toast(p, text);
    }
  }

  sendTrade(trade) {
    trade.sides.forEach((mine, i) => {
      const other = trade.sides[1 - i];
      const view = (s) => ({ name: s.p.id, items: s.items, gold: s.gold, ok: s.ok });
      this.realm.send(mine.p, { t: 'trade', trade: { rev: trade.rev ?? 0, mine: view(mine), other: view(other) } });
    });
  }

  /** Someone disconnected. */
  drop(p) {
    if (p.trade) this.cancelTrade(p.trade, `${p.id} left.`);
    this.leaveParty(p);
    this.asks.delete(p.id);
    const guild = this.guilds.get(p.guild);
    if (guild) this.sendGuild(guild);
  }
}
