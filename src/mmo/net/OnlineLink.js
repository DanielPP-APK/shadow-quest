// Set VITE_REALM_URL when the game is hosted apart from its server. Otherwise they share an address.
const BASE = (import.meta.env?.VITE_REALM_URL ?? '').replace(/\/$/, '');
const KEY = 'shadow-quest-online';

/** Worlds that can be reached, or an empty list when this copy of the game has no server. */
export async function findRealms() {
  try {
    const res = await fetch(`${BASE}/api/realms`, { signal: AbortSignal.timeout(6000) });
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) return [];
    return (await res.json()).realms ?? [];
  } catch {
    return [];
  }
}

/** Character keys saved in this browser: [{ realm, name, token }]. */
export function savedKeys() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((k) => k && k.realm && k.name && k.token) : [];
  } catch { return []; }
}
function storeKeys(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage is blocked */ }
}
export function keepKey(entry) {
  storeKeys([...savedKeys().filter((k) => k.realm !== entry.realm || k.name !== entry.name), entry]);
}
export function forgetKey(entry) {
  storeKeys(savedKeys().filter((k) => k.token !== entry.token));
}

/** One line of text that moves a character to another device. */
export const exportKey = (k) => `${k.realm}.${k.name}.${k.token}`;
export function importKey(text) {
  const match = /^([a-z0-9]+)\.([A-Za-z][A-Za-z0-9]{2,11})\.([0-9a-f]{48})$/.exec(text.trim());
  return match ? { realm: match[1], name: match[2], token: match[3] } : null;
}

async function post(realm, action, body) {
  let data;
  try {
    const res = await fetch(`${BASE}/api/realm/${realm}/${action}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
    });
    data = await res.json();
  } catch {
    throw new Error('The world did not answer. Check your connection and try again.');
  }
  if (data.error) throw new Error(data.error);
  return data;
}
export async function createOnline(realm, name, cls) {
  const { token } = await post(realm, 'create', { name, cls });
  const entry = { realm, name, token };
  keepKey(entry);
  return entry;
}
export async function deleteOnline(entry) {
  await post(entry.realm, 'delete', { name: entry.name, token: entry.token });
  forgetKey(entry);
}

/** Talks to a shared world over a WebSocket. */
export class OnlineLink {
  constructor(entry, { onMessage, onClose }) {
    this.online = true;
    const url = new URL(`${BASE || location.origin}/api/realm/${entry.realm}/ws`);
    url.protocol = url.protocol.replace('http', 'ws');
    this.reason = 'The connection was lost.';
    this.ws = new WebSocket(url);
    this.ws.onopen = () => this.send({ t: 'auth', name: entry.name, token: entry.token });
    this.ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.t === 'bye') this.reason = msg.text;
      else onMessage(msg);
    };
    this.ws.onclose = () => { if (!this.closed) onClose(this.reason); };
  }

  send(msg) {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  close() {
    this.closed = true;
    this.ws.close();
  }
}
