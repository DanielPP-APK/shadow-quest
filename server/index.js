import { DurableObject } from 'cloudflare:workers';
import { Realm, TICK } from '../src/mmo/sim/Realm.js';
import { createCharacter, reviveCharacter, validName } from '../src/mmo/sim/character.js';

/**
 * Each entry is one shared world with its own characters. Adding a line adds a world.
 * Every world with players in it uses its own share of the Cloudflare plan.
 */
export const REALMS = { oakheart: 'Oakheart' };

const CAPACITY = 60;
const MAX_MESSAGE = 2048;
const MESSAGES_PER_SECOND = 40;
const NEW_CHARACTERS_PER_HOUR = 6;
const AUTH_TIME = 10_000;

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

/** Other sites that may use this server, such as a copy of the game hosted on Pages. */
function cors(request, env) {
  const origin = request.headers.get('origin');
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return origin && allowed.includes(origin)
    ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', vary: 'origin' }
    : {};
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const headers = cors(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (url.pathname === '/api/realms') {
      const realms = await Promise.all(Object.entries(REALMS).map(async ([id, name]) => (
        { id, name, online: await env.REALM.getByName(id).online(), capacity: CAPACITY })));
      return json({ realms }, 200, headers);
    }
    const [, , , id, action] = url.pathname.split('/');
    if (!url.pathname.startsWith('/api/realm/') || !Object.hasOwn(REALMS, id)) return json({ error: 'Not found' }, 404, headers);
    const realm = env.REALM.getByName(id);

    if (action === 'ws') {
      if (request.headers.get('upgrade') !== 'websocket') return json({ error: 'Expected a WebSocket' }, 426, headers);
      return realm.fetch(request);
    }
    if (request.method !== 'POST' || !['create', 'delete'].includes(action)) return json({ error: 'Not found' }, 404, headers);
    if (Number(request.headers.get('content-length') ?? 0) > MAX_MESSAGE) return json({ error: 'Too large' }, 413, headers);
    const text = await request.text();
    let body = null;
    try { body = text.length <= MAX_MESSAGE ? JSON.parse(text) : null; } catch { /* handled below */ }
    if (!body || typeof body !== 'object') return json({ error: 'Bad request' }, 400, headers);
    const result = action === 'create'
      ? await realm.create(body.name, body.cls, request.headers.get('cf-connecting-ip') ?? 'local')
      : await realm.remove(body.name, body.token);
    return json(result, result.error ? 400 : 200, headers);
  },
};

const hash = async (token) => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

/** One world. All of its players meet in this single object, which also holds its database. */
export class RealmServer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY, token TEXT NOT NULL, data TEXT NOT NULL, seen INTEGER NOT NULL)`);
    this.sql.exec('CREATE TABLE IF NOT EXISTS guilds (name TEXT PRIMARY KEY, data TEXT NOT NULL)');
    this.sockets = new Map(); // WebSocket -> { player, budget, at }
    this.created = new Map(); // address -> recent creation times, in memory only
    this.timer = null;
    const guilds = Object.fromEntries(this.sql.exec('SELECT name, data FROM guilds').toArray().map((r) => [r.name, JSON.parse(r.data)]));
    this.realm = new Realm({
      send: (ws, msg) => this.send(ws, msg),
      saveChars: (list) => this.saveChars(list),
      saveGuild: (name, guild) => {
        if (guild) this.sql.exec('INSERT OR REPLACE INTO guilds (name, data) VALUES (?, ?)', name, JSON.stringify(guild));
        else this.sql.exec('DELETE FROM guilds WHERE name = ?', name);
      },
    }, { guilds });
  }

  send(ws, msg) {
    try { ws.send(JSON.stringify(msg)); } catch { /* closing; the close handler cleans up */ }
  }

  /** All or nothing, so a trade can never be saved for one side only. */
  saveChars(list) {
    this.ctx.storage.transactionSync(() => {
      for (const c of list) this.sql.exec('UPDATE characters SET data = ?, seen = ? WHERE id = ?', JSON.stringify(c), Date.now(), c.name.toLowerCase());
    });
  }

  online() { return this.realm.players.size; }

  row(name) {
    return validName(name) ? this.sql.exec('SELECT * FROM characters WHERE id = ?', name.toLowerCase()).toArray()[0] : undefined;
  }

  async create(name, cls, address) {
    const now = Date.now();
    for (const [key, times] of this.created) if (times.at(-1) < now - 3_600_000) this.created.delete(key);
    const recent = (this.created.get(address) ?? []).filter((t) => t > now - 3_600_000);
    if (recent.length >= NEW_CHARACTERS_PER_HOUR) return { error: 'Too many new characters. Try again later.' };
    let c;
    try { c = createCharacter(name, cls); } catch (e) { return { error: e.message }; }
    const token = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const hashed = await hash(token);
    if (this.row(name)) return { error: 'That name is taken.' };
    this.sql.exec('INSERT INTO characters (id, token, data, seen) VALUES (?, ?, ?, ?)', name.toLowerCase(), hashed, JSON.stringify(c), now);
    this.created.set(address, [...recent, now]);
    return { name, token };
  }

  async verify(name, token) {
    if (typeof token !== 'string' || token.length !== 48) return null;
    const hashed = await hash(token);
    const row = this.row(name);
    return row && row.token === hashed ? row : null;
  }

  /** Deletes a character and everything stored about it. */
  async remove(name, token) {
    const row = await this.verify(name, token);
    if (!row) return { error: 'Wrong character key.' };
    const real = JSON.parse(row.data).name;
    this.kick(real, 'This character was deleted.');
    this.realm.social.leaveGuild(real, this.realm.social.guildOf(real));
    this.sql.exec('DELETE FROM characters WHERE id = ?', row.id);
    return { ok: true };
  }

  kick(name, reason) {
    const p = this.realm.players.get(name.toLowerCase());
    if (!p) return;
    const ws = p.key;
    this.send(ws, { t: 'bye', text: reason });
    this.drop(ws);
    ws.close(4000, reason);
  }

  async fetch() {
    const { 0: client, 1: ws } = new WebSocketPair();
    // The world ticks many times a second while anyone is here, so hibernation would never apply.
    ws.accept();
    const session = { player: null, busy: false, budget: MESSAGES_PER_SECOND, at: Date.now() };
    this.sockets.set(ws, session);
    setTimeout(() => { if (!session.player) ws.close(4001, 'No character'); }, AUTH_TIME);
    ws.addEventListener('message', (e) => this.receive(ws, session, e.data));
    ws.addEventListener('close', () => this.drop(ws));
    ws.addEventListener('error', () => this.drop(ws));
    return new Response(null, { status: 101, webSocket: client });
  }

  receive(ws, session, data) {
    const now = Date.now();
    session.budget = Math.min(MESSAGES_PER_SECOND * 2, session.budget + ((now - session.at) / 1000) * MESSAGES_PER_SECOND);
    session.at = now;
    if (--session.budget < 0 || typeof data !== 'string' || data.length > MAX_MESSAGE) {
      this.drop(ws);
      ws.close(4002, 'Too many messages');
      return;
    }
    let msg;
    try { msg = JSON.parse(data); } catch { return; }
    if (session.player) this.realm.handle(session.player, msg);
    else if (msg?.t === 'auth' && !session.busy) this.auth(ws, session, msg);
  }

  async auth(ws, session, msg) {
    session.busy = true;
    const refuse = (text) => {
      this.send(ws, { t: 'bye', text });
      ws.close(4003, text);
    };
    if (!(await this.verify(msg.name, msg.token))) return refuse('Wrong character key.');
    if (!this.sockets.has(ws)) return; // left while we were checking
    this.kick(msg.name, 'This character signed in somewhere else.');
    if (this.realm.players.size >= CAPACITY) return refuse('This world is full. Try again in a few minutes.');
    // Read after the kick, which saves the newest version.
    const c = reviveCharacter(JSON.parse(this.row(msg.name).data));
    if (!c) return refuse('This character could not be loaded.');
    session.player = this.realm.join(ws, c);
    this.start();
  }

  drop(ws) {
    const session = this.sockets.get(ws);
    if (!session) return;
    this.sockets.delete(ws);
    if (session.player) this.realm.leave(session.player);
    if (!this.realm.players.size) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  start() {
    if (this.timer) return;
    let last = Date.now();
    this.timer = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      this.realm.tick(dt);
    }, TICK * 1000);
  }
}
