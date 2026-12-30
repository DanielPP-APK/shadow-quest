import { Realm, TICK } from '../sim/Realm.js';
import { createCharacter, reviveCharacter } from '../sim/character.js';

const KEY = 'shadow-quest-solo';

export function loadSolo() {
  try { return reviveCharacter(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
}
export function newSolo(name, cls) {
  const c = createCharacter(name, cls);
  storeSolo(c);
  return c;
}
function storeSolo(c) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* storage is blocked: play on without saving */ }
}

/** Runs the whole world inside this tab, for one player. */
export class LocalLink {
  constructor(character, { onMessage }) {
    this.online = false;
    this.queue = [];
    this.onMessage = onMessage;
    // Copy each message, as a network would, so the screen can never change the world directly.
    this.realm = new Realm({ send: (_, msg) => this.queue.push(JSON.parse(JSON.stringify(msg))), saveChars: ([c]) => storeSolo(c) });
    this.player = this.realm.join('me', character);
    this.last = performance.now();
    this.timer = setInterval(() => this.tick(), TICK * 1000);
    this.saveNow = () => this.realm.save([this.player]);
    window.addEventListener('pagehide', this.saveNow);
  }

  tick() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (document.hidden || this.paused || this.waiting) return; // the world waits while nobody is looking
    this.realm.tick(dt);
    this.flush();
  }

  flush() {
    const list = this.queue;
    this.queue = [];
    for (const msg of list) this.onMessage(msg);
  }

  send(msg) { this.realm.handle(this.player, msg); }

  close() {
    clearInterval(this.timer);
    window.removeEventListener('pagehide', this.saveNow);
    this.realm.leave(this.player);
  }
}
