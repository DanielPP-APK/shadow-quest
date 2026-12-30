import { coinImage, heroPicture, itemPicture, townPortrait } from '../../render/Sprites.js';
import { CLASSES } from '../data/classes.js';
import { ITEMS, RARITIES, SHOPS, forClass, isStack, sellPrice } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { QUEST } from '../data/quests.js';
import { NPCS, ZONES } from '../data/zones.js';
import { BAG_SIZE, MAX_LEVEL, canEquip } from '../sim/character.js';
import { GUILD_COST } from '../sim/Social.js';
import { loadSolo, newSolo } from '../net/LocalLink.js';
import { createOnline, deleteOnline, exportKey, findRealms, forgetKey, importKey, keepKey, savedKeys } from '../net/OnlineLink.js';
import { iconImage } from './Icons.js';
import { nextQuest, questReady } from './MmoGame.js';

/** Builds an element. Text always goes in as text, never as HTML. */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
const button = (text, onclick, props = {}) => h('button', { type: 'button', onclick, ...props }, text);
const BLOCK_KEY = 'shadow-quest-blocked';
const LOG_MAX = 80;
const goalText = (q, n) => (q.goal.kill ? `${MONSTERS[q.goal.kill].name}: ${n} of ${q.goal.n}` : `Reach ${ZONES[q.goal.reach].name}`);

function itemStats(id) {
  const item = ITEMS[id];
  if (item.slot === 'junk') return 'Sell it in town';
  const parts = [];
  if (item.slot === 'use') parts.push(item.hp ? `Restores ${item.hp} health` : `Restores ${item.mp} mana`);
  else for (const [key, name] of [['atk', 'attack'], ['def', 'defense'], ['hp', 'health'], ['mp', 'mana']]) if (item[key]) parts.push(`+${item[key]} ${name}`);
  if (item.level > 1 && item.slot !== 'use') parts.push(`level ${item.level}`);
  return parts.join(', ');
}
const itemName = (id) => h('span', { class: `item ${RARITIES[ITEMS[id].rarity]}` }, ITEMS[id].name);

export class Ui {
  constructor(game, { hud, menus }) {
    this.game = game;
    this.hud = hud;
    this.menus = menus;
    this.current = null; // full-screen page
    this.open = null; // window beside the game
    this.channel = 'all';
    this.faces = {};
    try { this.blocked = new Set(JSON.parse(localStorage.getItem(BLOCK_KEY)) ?? []); } catch { this.blocked = new Set(); }
    this.build();
    // A clicked button must not keep the focus, or Space would press it again.
    hud.addEventListener('click', (e) => { if (e.detail > 0 && e.target.closest('button')) document.activeElement?.blur(); });
    menus.addEventListener('keydown', (e) => this.arrows(e));
  }

  /** True while the keyboard belongs to a page or a text box. */
  get busy() { return Boolean(this.current) || /^(INPUT|SELECT)$/.test(document.activeElement?.tagName ?? ''); }

  // --- HUD ------------------------------------------------------------------------

  build() {
    const bar = (cls, name) => {
      const fill = h('i');
      const text = h('span');
      return { el: h('div', { class: `bar ${cls}`, role: 'img' }, fill, text), set: (v, max) => {
        fill.style.width = `${Math.min(100, (v / max) * 100)}%`;
        text.textContent = `${v} / ${max}`;
        this[`${name}Bar`].el.setAttribute('aria-label', `${name} ${v} of ${max}`);
      } };
    };
    this.HealthBar = bar('hp', 'Health');
    this.ManaBar = bar('mp', 'Mana');
    this.nameText = h('b');
    this.goldText = h('span');
    this.partyBox = h('div', { class: 'party' });
    this.zoneText = h('b');
    this.map = h('canvas', { class: 'px', role: 'img', 'aria-label': 'Map of this area' });
    this.tracker = h('div', { class: 'tracker' });
    this.bossName = h('b');
    this.bossFill = h('i');
    this.bossBox = h('div', { class: 'boss', hidden: true }, this.bossName, h('div', { class: 'bar hp' }, this.bossFill));
    this.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    this.prompt = button('', () => this.game.interact(), { class: 'prompt', hidden: true });
    this.logBox = h('div', { class: 'log', role: 'log', 'aria-label': 'Chat' });
    this.chatInput = h('input', { type: 'text', maxlength: '140', 'aria-label': 'Message', placeholder: 'Message, or /w name message', autocomplete: 'off' });
    this.channelBox = h('select', { 'aria-label': 'Channel', onchange: (e) => { this.channel = e.target.value; } },
      h('option', { value: 'all' }, 'World'), h('option', { value: 'party' }, 'Party'), h('option', { value: 'guild' }, 'Guild'));
    this.chatForm = h('form', { hidden: true, onsubmit: (e) => { e.preventDefault(); this.sendChat(); } }, this.channelBox, this.chatInput, button('Send', () => this.sendChat(), { class: 'small' }));
    this.xpFill = h('i');
    this.xpText = h('span');
    this.skillBox = h('div', { class: 'skills', oncontextmenu: (e) => e.preventDefault() });
    this.touchBox = h('div', { class: 'acts' }); // the same buttons, round, for thumbs
    this.game.touch.append(this.touchBox);
    this.askBox = h('div', { class: 'ask', hidden: true, role: 'alertdialog', 'aria-label': 'Invitation' });
    this.windowBox = h('section', { class: 'window', hidden: true });
    this.tradeBox = h('section', { class: 'window trade', hidden: true, 'aria-label': 'Trade' });
    const coin = h('img', { class: 'px', alt: 'Gold', src: coinImage().toDataURL() });
    this.dockButtons = {};
    const dock = [['bag', 'Bag', 'B'], ['hero', 'Hero', 'C'], ['quests', 'Quests', 'Q'], ['social', 'Social', 'P'], ['map', 'Map', 'M']].map(([id, name, key]) => (
      (this.dockButtons[id] = button(name, () => this.toggle(id), { title: `${name} (${key})`, 'aria-pressed': 'false' }))));
    this.hud.replaceChildren(
      h('div', { class: 'corner tl' }, h('div', { class: 'card' }, this.nameText, this.HealthBar.el, this.ManaBar.el, h('div', { class: 'gold' }, coin, this.goldText)), this.partyBox),
      h('div', { class: 'corner tr' }, h('div', { class: 'card minimap' }, this.zoneText, this.map), this.tracker),
      h('div', { class: 'corner tc' }, this.bossBox, this.toasts, this.askBox),
      h('div', { class: 'corner bl' }, this.logBox, this.chatForm),
      h('div', { class: 'corner bc' }, this.prompt, this.skillBox),
      this.dock = h('nav', { class: 'corner br', 'aria-label': 'Windows' }, button('Chat', () => this.openChat(), { title: 'Chat (Enter)' }), dock, button('Menu', () => this.screen('pause'), { title: 'Menu (Esc)' })),
      h('div', { class: 'xp', role: 'img' }, this.xpFill, this.xpText),
      this.windowBox, this.tradeBox,
    );
    // The menu buttons take one row or more, and on phones the messages go right below them.
    new ResizeObserver(() => this.hud.style.setProperty('--dock', `${this.dock.offsetHeight}px`)).observe(this.dock);
  }

  reset() {
    this.logBox.replaceChildren();
    this.toasts.replaceChildren();
    this.partyBox.replaceChildren();
    this.askBox.hidden = true;
    this.tradeBox.hidden = true;
    this.chatForm.hidden = true;
    this.close();
    this.hud.hidden = !this.game.playing;
    this.skillKey = '';
  }

  sheet(first) {
    const { c, st, need } = this.game.sheet;
    this.hud.hidden = false;
    if (first) {
      if (this.current === 'wait') this.screen(null);
      this.channel = 'all';
      this.channelBox.value = 'all';
      if (!c.quests.done.length && !Object.keys(c.quests.active).length) this.log({ ch: 'system', text: this.game.usesTouch ? 'Welcome! Walk right and talk to Elder Rowan.' : 'Welcome! Walk right with D, then press E to talk to Elder Rowan.' });
    }
    this.nameText.textContent = `${c.name}, level ${c.level} ${CLASSES[c.cls].name.toLowerCase()}`;
    this.HealthBar.set(c.hp, st.hp);
    this.ManaBar.set(c.mp, st.mp);
    this.goldText.textContent = c.gold.toLocaleString('en');
    const share = c.level >= MAX_LEVEL ? 100 : Math.floor((c.xp / need) * 100);
    this.xpFill.style.width = `${share}%`;
    this.xpText.textContent = c.level >= MAX_LEVEL ? 'Highest level' : `XP ${c.xp} / ${need}`;
    this.skills();
    this.track();
    this.refresh();
  }

  /** Handlers for a button that works when touched, not when released. */
  onPress(press, click = press) {
    return {
      onpointerdown: (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        document.activeElement?.blur();
        press(e.pointerId);
      },
      onmousedown: (e) => e.preventDefault(), // keeps the focus, so Space still jumps
      ondragstart: (e) => e.preventDefault(),
      onclick: (e) => { if (e.detail === 0) click(); }, // keyboard and screen readers
    };
  }

  skills() {
    const { c } = this.game.sheet;
    const count = (kind) => c.bag.reduce((n, s) => n + (ITEMS[s.id].slot === 'use' && ITEMS[s.id][kind] ? s.n : 0), 0);
    const key = `${c.cls}${c.level}|${count('hp')}|${count('mp')}`;
    if (key === this.skillKey) return;
    this.skillKey = key;
    const { skills } = CLASSES[c.cls];
    const make = (kind, { id, icon, label, hint, on, need, badge, index }) => {
      const shade = h('i', { class: 'shade' });
      const note = need && kind ? `Lv ${need}` : badge;
      const el = button([h('img', { class: 'px', alt: '', src: ITEMS[icon] ? itemPicture(icon) : iconImage(icon) }), shade, !kind && h('kbd', {}, hint), note !== undefined && h('small', {}, String(note))], undefined, {
        ...on, title: label, 'aria-label': label, tabindex: kind ? '-1' : null, class: `${kind && `act act-${index}`} ${need ? 'locked' : ''}`,
      });
      return { id, el, shade, index };
    };
    const list = skills.map((s, i) => {
      const need = c.level < s.level ? s.level : undefined;
      const label = need ? `${s.name}, unlocks at level ${need}` : `${s.name}${s.mp ? `, ${s.mp} mana` : ''}`;
      return { id: s.id, icon: s.icon, label, hint: String(i + 1), on: this.onPress((finger) => this.game.press(finger, i), () => this.game.useSkill(i)), need, index: i };
    });
    for (const [kind, label, hint] of [['hp', 'Health potion', 'R'], ['mp', 'Mana potion', 'F']]) {
      list.push({ id: 'potion', icon: `${kind}1`, label, hint, on: this.onPress(() => this.game.drink(kind)), badge: count(kind), index: kind });
    }
    const bar = list.map((b) => make('', b));
    const round = list.map((b) => make('touch', b));
    this.slots = [...bar, ...round];
    this.skillBox.replaceChildren(...bar.map((b) => b.el));
    this.touchBox.replaceChildren(...round.map((b) => b.el));
  }

  track() {
    const { c } = this.game.sheet;
    const lines = Object.entries(c.quests.active).map(([id, n]) => {
      const q = QUEST[id];
      return h('div', {}, h('b', {}, q.name), questReady(c, id) ? `Return to ${NPCS[q.turnIn ?? q.giver].name}` : goalText(q, n));
    });
    const next = nextQuest(c);
    if (!lines.length && next) lines.push(h('div', {}, h('b', {}, 'New quest'), `Talk to ${NPCS[next.giver].name}`));
    this.tracker.replaceChildren(...lines);
  }

  zone(map) {
    this.close();
    this.zoneText.textContent = map.def.name;
    const { level } = map;
    const ground = document.createElement('canvas');
    ground.width = level.cols;
    ground.height = level.rows;
    const ctx = ground.getContext('2d');
    ctx.fillStyle = '#6a6472';
    for (let row = 0; row < level.rows; row++) for (let col = 0; col < level.cols; col++) if (level.at(col, row) === 1 || level.at(col, row) === 3) ctx.fillRect(col, row, 1, 1);
    this.ground = ground;
    this.map.width = level.cols;
    this.map.height = level.rows;
    this.toast(map.def.name);
  }

  /** Runs every frame, so it only touches the page when something changed. */
  frame(dt) {
    const { game } = this;
    if (!game.view.me || !game.sheet) return;
    const held = [...game.held.values()];
    for (const slot of this.slots ?? []) {
      const cd = game.cooldowns[slot.id];
      const left = cd ? Math.max(0, (cd.until - game.time) / cd.total) : 0;
      const height = `${Math.ceil(left * 100)}%`;
      if (slot.last !== height) slot.shade.style.height = slot.last = height;
      const down = held.includes(slot.index);
      if (slot.down !== down) slot.el.classList.toggle('down', slot.down = down);
    }
    this.slow = (this.slow ?? 0) - dt;
    if (this.slow > 0) return;
    this.slow = 0.15;
    const near = game.nearby();
    const text = near && !this.open && !this.current ? `${near.text}${game.usesTouch ? '' : ' (E)'}` : '';
    if (this.prompt.textContent !== text) this.prompt.textContent = text;
    this.prompt.hidden = !text;
    this.drawMap();
    const boss = [...game.view.mobs.values()].filter((m) => MONSTERS[m.kind].boss && Math.abs(m.x - game.view.me.x) < 320)
      .sort((a, b) => Math.abs(a.x - game.view.me.x) - Math.abs(b.x - game.view.me.x))[0];
    this.bossBox.hidden = !boss;
    if (boss) {
      this.bossName.textContent = `${MONSTERS[boss.kind].name}, level ${MONSTERS[boss.kind].level}`;
      this.bossFill.style.width = `${boss.hp}%`;
    }
    if (this.open === 'talk' && near?.npc !== this.npc) this.close();
    if (this.open === 'social') this.refresh();
    if (!this.askBox.hidden && game.time > this.askUntil) this.askBox.hidden = true;
  }

  drawMap() {
    const { view } = this.game;
    const ctx = this.map.getContext('2d');
    ctx.fillStyle = '#14121a';
    ctx.fillRect(0, 0, this.map.width, this.map.height);
    ctx.drawImage(this.ground, 0, 0);
    const dot = (o, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(o.x / 16) - 1, Math.min(this.map.height - 3, Math.round(o.y / 16) - 1), 3, 3); };
    for (const p of view.map.portals) dot({ x: p.x, y: p.y - 24 }, '#c46bff');
    for (const m of view.mobs.values()) if (MONSTERS[m.kind].boss) dot(m, '#ff2a3a');
    for (const n of view.map.npcs) dot({ x: n.x, y: n.y - 16 }, '#8fc46a');
    for (const p of view.players.values()) dot(p, view.party.has(p.id) ? '#8fc4ff' : '#ffffff');
    dot(view.me, '#ffc050');
  }

  toast(text) {
    if ([...this.toasts.children].some((el) => el.textContent === text)) return;
    const el = h('p', {}, text);
    this.toasts.append(el);
    if (this.toasts.children.length > 3) this.toasts.firstChild.remove();
    setTimeout(() => el.remove(), 3200);
  }

  // --- Chat -----------------------------------------------------------------------

  log(msg) {
    if (msg.from && this.blocked.has(msg.from)) return;
    const me = this.game.sheet?.c.name;
    let who = msg.from;
    if (msg.ch === 'whisper') who = msg.from === me ? `To ${msg.to}` : `${msg.from} whispers`;
    const atEnd = this.logBox.scrollHeight - this.logBox.scrollTop - this.logBox.clientHeight < 30;
    this.logBox.append(h('p', { class: `ch-${msg.ch}` }, who && h('b', {}, `${who}: `), msg.text));
    while (this.logBox.children.length > LOG_MAX) this.logBox.firstChild.remove();
    if (atEnd) this.logBox.scrollTop = this.logBox.scrollHeight;
    // Phones have little room, so there the messages fade until the next one or the chat opens.
    this.logBox.classList.remove('quiet');
    clearTimeout(this.logTimer);
    this.logTimer = setTimeout(() => this.logBox.classList.add('quiet'), 8000);
  }

  openChat() {
    if (!this.game.link.online) return this.toast('Chat works in the online world.');
    this.chatForm.hidden = false;
    this.chatInput.focus();
  }

  sendChat() {
    const text = this.chatInput.value.trim();
    this.chatInput.value = '';
    this.chatInput.blur();
    this.chatForm.hidden = true;
    if (!text) return;
    const whisper = /^\/w\s+(\S+)\s+(.+)$/.exec(text);
    if (whisper) this.game.send({ t: 'chat', ch: 'whisper', to: whisper[1], text: whisper[2] });
    else if (text.startsWith('/')) this.toast('To whisper, type /w name message.');
    else this.game.send({ t: 'chat', ch: this.channel, text });
  }

  ask(msg) {
    if (this.blocked.has(msg.from)) return this.game.send({ t: 'answer', yes: false });
    const text = { party: `${msg.from} invites you to a party.`, guild: `${msg.from} invites you to the guild ${msg.guild}.`, trade: `${msg.from} wants to trade.` }[msg.kind];
    const answer = (yes) => {
      this.askBox.hidden = true;
      this.game.send({ t: 'answer', yes });
    };
    this.askBox.replaceChildren(h('p', {}, text), h('div', { class: 'row' }, button('Accept', () => answer(true), { class: 'small gold' }), button('Decline', () => answer(false), { class: 'small' })));
    this.askBox.hidden = false;
    this.askUntil = this.game.time + 28;
    this.game.audio.play('select');
  }

  // --- Windows --------------------------------------------------------------------

  toggle(name) {
    if (this.open === name) this.close();
    else this.show(name);
  }

  show(name) {
    this.game.audio.play('open');
    this.open = name;
    this.windowKey = '';
    this.windowBox.hidden = false;
    for (const [id, el] of Object.entries(this.dockButtons)) el.setAttribute('aria-pressed', String(id === name));
    this.refresh();
    this.windowBox.scrollTop = 0;
  }

  close() {
    this.open = null;
    this.windowBox.hidden = true;
    for (const el of Object.values(this.dockButtons)) el.setAttribute('aria-pressed', 'false');
  }

  talk(npc) {
    this.npc = npc;
    this.show('talk');
  }

  social() {
    this.partyBox.replaceChildren(...this.game.party.filter((m) => m.name !== this.game.sheet?.c.name).map((m) => {
      const fill = h('i');
      fill.style.width = `${m.hp}%`;
      return h('div', { class: 'card' }, h('span', {}, `${m.name} ${m.level}`), h('div', { class: 'bar hp thin' }, fill), m.zone !== this.game.view.map.id && h('small', {}, ZONES[m.zone].name));
    }));
    if (this.open === 'social' || this.open === 'talk') this.refresh();
  }

  /** Redraws the open window, but only when what it shows has changed. */
  refresh() {
    if (!this.open || !this.game.sheet) return;
    const [title, key, body] = this[`${this.open}Window`]();
    const text = JSON.stringify(key);
    if (text === this.windowKey) return;
    this.windowKey = text;
    const scroll = this.windowBox.scrollTop;
    const focus = document.activeElement?.closest?.('.window') === this.windowBox ? [...this.windowBox.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    this.windowBox.setAttribute('aria-label', title);
    this.windowBox.replaceChildren(h('header', {}, h('h2', {}, title), button('Close', () => this.close(), { class: 'small' })), ...body().filter(Boolean));
    this.windowBox.scrollTop = scroll;
    if (focus >= 0) this.windowBox.querySelectorAll('button')[focus]?.focus();
  }

  row(left, note, ...actions) {
    return h('li', {}, h('div', {}, left, note && h('small', {}, note)), h('div', { class: 'row' }, actions));
  }

  /** A row with the item's picture. */
  itemRow(id, n, note, ...actions) {
    const row = this.row([itemName(id), n > 1 && ` x${n}`], note, ...actions);
    row.prepend(h('img', { class: `px pic ${RARITIES[ITEMS[id].rarity]}`, alt: '', src: itemPicture(id) }));
    return row;
  }

  bagWindow() {
    const { game } = this;
    const { c } = game.sheet;
    const trading = Boolean(game.trade);
    return ['Bag', [c.bag, c.level, trading], () => [
      h('p', { class: 'note' }, `${c.bag.length} of ${BAG_SIZE} places used. Any shopkeeper buys what you do not need.`),
      h('ul', { class: 'list' }, c.bag.map(({ id, n }) => this.itemRow(id, n, itemStats(id),
        !trading && ITEMS[id].slot === 'use' && button('Use', () => game.send({ t: 'use', id }), { class: 'small' }),
        !trading && canEquip(c, id) && button('Equip', () => game.send({ t: 'equip', id }), { class: 'small' })))),
    ]];
  }

  heroWindow() {
    const { game } = this;
    const { c, st, guild } = game.sheet;
    return [c.name, [c.gear, c.level, c.kills, st, guild], () => [
      h('p', { class: 'note' }, `Level ${c.level} ${CLASSES[c.cls].name.toLowerCase()}${guild ? `, ${guild}` : ''}. ${c.kills} monsters defeated.`),
      h('dl', { class: 'tally' }, [['Health', st.hp], ['Mana', st.mp], ['Attack', st.atk], ['Defense', st.def]].map(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))])),
      h('h3', {}, 'Gear'),
      h('ul', { class: 'list' }, ['weapon', 'armor', 'charm'].map((slot) => (c.gear[slot]
        ? this.itemRow(c.gear[slot], 1, itemStats(c.gear[slot]), button('Remove', () => game.send({ t: 'unequip', slot }), { class: 'small' }))
        : this.row(`No ${slot}`, null)))),
      h('h3', {}, 'Skills'),
      h('ul', { class: 'list' }, CLASSES[c.cls].skills.map((s) => this.row(s.name, c.level < s.level ? `Unlocks at level ${s.level}` : `${s.mp} mana, ${s.cd} s`))),
    ]];
  }

  questsWindow() {
    const { c } = this.game.sheet;
    const next = nextQuest(c);
    return ['Quests', [c.quests], () => [
      ...Object.entries(c.quests.active).map(([id, n]) => {
        const q = QUEST[id];
        return h('article', {}, h('h3', {}, q.name), h('p', {}, q.text), h('p', { class: 'goal' }, questReady(c, id) ? `Return to ${NPCS[q.turnIn ?? q.giver].name}` : goalText(q, n)));
      }),
      next && h('p', {}, `${NPCS[next.giver].name} has work for you.`),
      !next && !Object.keys(c.quests.active).length && h('p', {}, 'You have finished every quest. The bosses still return, and cursed hoards still roam.'),
      c.quests.done.length > 0 && h('p', { class: 'note' }, `Finished: ${c.quests.done.map((id) => QUEST[id].name).join(', ')}`),
    ]];
  }

  mapWindow() {
    const { game } = this;
    const { c } = game.sheet;
    const here = game.view.map.id;
    return ['Map', [here, c.level], () => [
      h('ol', { class: 'list' }, Object.entries(ZONES).map(([id, z]) => this.row(z.name, z.safe ? 'Safe town' : `Level ${z.minLevel} and up${c.level < z.minLevel ? ', locked' : ''}`, id === here && h('span', { class: 'goal' }, 'You are here')))),
      h('p', { class: 'note' }, 'Portals join each place to the next.'),
      here !== 'town' && button('Return to town', () => { game.send({ t: 'home' }); this.close(); }, { class: 'wide' }),
    ]];
  }

  socialWindow() {
    const { game } = this;
    const me = game.sheet.c.name;
    if (!game.link.online) return ['Social', [0], () => [h('p', {}, 'Parties, guilds, trading and chat are part of the online world. This character plays solo.')]];
    const near = [...game.view.players.keys()].sort();
    const { party, guild } = game;
    const invite = (kind, name) => button({ party: 'Party', guild: 'Guild', trade: 'Trade' }[kind], () => game.send({ t: 'invite', kind, name }), { class: 'small', 'aria-label': `Invite ${name}: ${kind}` });
    return ['Social', [near, party.map((m) => [m.name, m.level, m.zone]), guild, [...this.blocked]], () => [
      h('h3', {}, 'Players here'),
      near.length ? h('ul', { class: 'list' }, near.map((name) => this.row(name, null, invite('party', name), invite('trade', name), guild && invite('guild', name),
        button('Block', () => this.block(name, true), { class: 'small', 'aria-label': `Block ${name}` })))) : h('p', { class: 'note' }, 'Nobody else is in this area right now.'),
      h('h3', {}, 'Party'),
      party.length ? h('ul', { class: 'list' }, party.map((m) => this.row(`${m.name} ${m.level}`, ZONES[m.zone].name))) : h('p', { class: 'note' }, 'Up to four players share rewards from nearby fights.'),
      party.length > 0 && button('Leave party', () => game.send({ t: 'leaveparty' }), { class: 'small' }),
      h('h3', {}, guild ? `Guild: ${guild.name}` : 'Guild'),
      guild ? h('ul', { class: 'list' }, guild.members.map((m, i) => this.row(m.name, `${i ? '' : 'Leader, '}${m.online ? 'online' : 'offline'}`,
        guild.members[0].name === me && i > 0 && button('Remove', () => game.send({ t: 'guild', a: 'kick', name: m.name }), { class: 'small', 'aria-label': `Remove ${m.name}` })))) : h('p', { class: 'note' }, 'Found one with Clerk Odette in Hollowbrook, or ask to be invited.'),
      guild && button('Leave guild', (e) => this.confirm(e.target, () => game.send({ t: 'guild', a: 'leave' })), { class: 'small' }),
      this.blocked.size > 0 && h('h3', {}, 'Blocked'),
      this.blocked.size > 0 && h('ul', { class: 'list' }, [...this.blocked].map((name) => this.row(name, null, button('Unblock', () => this.block(name, false), { class: 'small' })))),
    ]];
  }

  block(name, on) {
    if (on) this.blocked.add(name);
    else this.blocked.delete(name);
    this.game.view.players.delete(name);
    try { localStorage.setItem(BLOCK_KEY, JSON.stringify([...this.blocked])); } catch { /* storage is blocked */ }
    this.refresh();
  }

  /** A second click within three seconds does it. */
  confirm(el, action) {
    if (el.dataset.sure) return action();
    const text = el.textContent;
    el.dataset.sure = '1';
    el.textContent = 'Really?';
    setTimeout(() => {
      delete el.dataset.sure;
      el.textContent = text;
    }, 3000);
  }

  talkWindow() {
    const { game, npc } = this;
    const { c } = game.sheet;
    const who = NPCS[npc];
    const ready = Object.keys(c.quests.active).filter((id) => (QUEST[id].turnIn ?? QUEST[id].giver) === npc && questReady(c, id));
    const next = nextQuest(c);
    const offer = next?.giver === npc ? next : null;
    const reward = (q) => h('p', { class: 'note' }, `Reward: ${q.xp} XP, ${q.gold} gold, `, q.items.map(([id, n], i) => [i > 0 && ', ', itemName(forClass(id, c.cls)), n > 1 && ` x${n}`]));
    const shop = SHOPS[npc];
    return [who.name, [npc, c.quests, shop && [c.gold, c.bag, c.level], npc === 'odette' && game.sheet.guild], () => [
      h('div', { class: 'talker' }, h('img', { class: 'px', alt: '', src: (this.faces[npc] ??= townPortrait(npc).toDataURL()) }), h('p', {}, who.hello)),
      ...ready.map((id) => h('article', {}, h('h3', {}, QUEST[id].name), h('p', {}, 'You did it. Thank you.'), reward(QUEST[id]), button('Finish quest', () => game.send({ t: 'quest', a: 'turn', id }), { class: 'wide gold' }))),
      offer && h('article', {}, h('h3', {}, offer.name), h('p', {}, offer.text), h('p', { class: 'goal' }, goalText(offer, 0)), reward(offer), button('Accept quest', () => game.send({ t: 'quest', a: 'take', id: offer.id }), { class: 'wide gold' })),
      shop && h('h3', {}, 'Buy'),
      shop && h('ul', { class: 'list' }, shop.map((raw) => {
        const id = forClass(raw, c.cls);
        const buy = (n) => button(n > 1 ? `${n} for ${ITEMS[id].price * n}` : `${ITEMS[id].price} gold`, () => game.send({ t: 'buy', shop: npc, id, n }), { class: `small${c.gold < ITEMS[id].price * n ? ' poor' : ''}`, 'aria-label': `Buy ${n} ${ITEMS[id].name}` });
        return this.itemRow(id, 1, itemStats(id), buy(1), isStack(id) && buy(5));
      })),
      shop && c.bag.length > 0 && h('h3', {}, 'Sell'),
      shop && h('ul', { class: 'list' }, c.bag.map(({ id, n }) => this.itemRow(id, n, itemStats(id),
        button(`${sellPrice(id)} gold`, () => game.send({ t: 'sell', id, n: 1 }), { class: 'small', 'aria-label': `Sell ${ITEMS[id].name}` }),
        n > 1 && button(`All for ${sellPrice(id) * n}`, () => game.send({ t: 'sell', id, n }), { class: 'small' })))),
      npc === 'odette' && this.guildForm(),
    ]];
  }

  guildForm() {
    const { game } = this;
    if (!game.link.online) return h('p', { class: 'note' }, 'Guilds are part of the online world.');
    if (game.sheet.guild) return h('p', {}, `You belong to ${game.sheet.guild}.`);
    const input = h('input', { type: 'text', maxlength: '12', 'aria-label': 'Guild name', placeholder: 'Guild name', autocomplete: 'off' });
    return h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); game.send({ t: 'guild', a: 'create', name: input.value.trim() }); input.blur(); } }, input, h('button', { type: 'submit', class: 'small gold' }, `Found for ${GUILD_COST} gold`));
  }

  trade() {
    const { game } = this;
    const { trade } = game;
    this.tradeBox.hidden = !trade;
    if (!trade) { this.refresh(); return; }
    this.close();
    const { mine, other, rev } = trade;
    const offer = (items, gold) => game.send({ t: 'trade', a: 'offer', items, gold });
    const change = (id, by) => {
      const items = mine.items.map((s) => ({ ...s }));
      const slot = items.find((s) => s.id === id);
      if (slot) slot.n += by;
      else items.push({ id, n: by });
      offer(items.filter((s) => s.n > 0), mine.gold);
    };
    const gold = h('input', { type: 'number', min: '0', max: String(game.sheet.c.gold), 'aria-label': 'Gold to give', value: String(mine.gold) });
    const setGold = () => offer(mine.items, Math.max(0, Math.min(game.sheet.c.gold, Math.floor(Number(gold.value) || 0))));
    const left = new Map();
    for (const { id, n } of game.sheet.c.bag) left.set(id, (left.get(id) ?? 0) + n);
    for (const { id, n } of mine.items) left.set(id, left.get(id) - n);
    this.tradeBox.replaceChildren(
      h('header', {}, h('h2', {}, `Trade with ${other.name}`), button('Cancel', () => game.send({ t: 'trade', a: 'cancel' }), { class: 'small' })),
      h('div', { class: 'sides' },
        h('div', { class: mine.ok ? 'agreed' : '' }, h('h3', {}, 'You give'), h('ul', { class: 'list' }, mine.items.map(({ id, n }) => this.itemRow(id, n, null, button('Take back', () => change(id, -1), { class: 'small' })))),
          h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); setGold(); } }, gold, h('button', { type: 'submit', class: 'small' }, 'Set gold'))),
        h('div', { class: other.ok ? 'agreed' : '' }, h('h3', {}, 'You get'), h('ul', { class: 'list' }, other.items.map(({ id, n }) => this.itemRow(id, n, itemStats(id)))), h('p', { class: 'goal' }, `${other.gold} gold`), other.ok && h('p', {}, `${other.name} agrees.`))),
      button(mine.ok ? 'Waiting for them' : 'Agree to this trade', () => game.send({ t: 'trade', a: 'ok', rev }), { class: 'wide gold' }),
      h('h3', {}, 'Your bag'),
      h('ul', { class: 'list' }, [...left].filter(([, n]) => n > 0).map(([id, n]) => this.itemRow(id, n, itemStats(id), button('Offer', () => change(id, 1), { class: 'small' })))),
    );
  }

  // --- Full-screen pages ------------------------------------------------------------

  screen(name, data) {
    this.current = name;
    if (name) this.close();
    if (this.game.link && !this.game.link.online) this.game.link.paused = name === 'pause' || name === 'settings' || name === 'help';
    this.menus.replaceChildren();
    if (!name) return;
    this.menus.append(this[`${name}Page`](data));
    this.menus.querySelector('[autofocus], button')?.focus({ preventScroll: true });
  }

  escape() {
    if (document.activeElement === this.chatInput) {
      this.chatInput.blur();
      this.chatForm.hidden = true;
    } else if (this.open) this.close();
    else if (this.current === 'pause') this.screen(null);
    else if (this.current === 'settings' || this.current === 'help') this.screen(this.game.playing ? 'pause' : 'title');
    else if (this.current === 'create' || this.current === 'online') this.screen('title');
    else if (!this.current && this.game.playing) this.screen('pause');
  }

  arrows(e) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.code];
    if (!step || /^(INPUT|SELECT)$/.test(e.target.tagName)) return;
    const list = [...this.menus.querySelectorAll('button, input, a')];
    list[(list.indexOf(document.activeElement) + step + list.length) % list.length]?.focus();
    e.preventDefault();
  }

  menu(...items) {
    return h('ul', { class: 'menu' }, items.filter(Boolean).map((el) => h('li', {}, el)));
  }
  pick(text, action) {
    return button(text, (e) => { this.game.audio.play('select'); action(e); });
  }
  panel(title, ...body) {
    return h('section', { class: 'panel', 'aria-label': title }, h('div', { class: 'board' }, h('h2', {}, title), ...body));
  }

  /** Hides the browser's own bars. Left out where the browser cannot, as on iPhones. */
  fullScreen() {
    if (!document.fullscreenEnabled) return null;
    const el = this.pick('', async () => {
      try {
        if (document.fullscreenElement) return await document.exitFullscreen();
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      } catch { el.lastChild.textContent = 'Full screen is blocked here'; return; }
      // Phones can also be kept sideways now; other devices refuse, which is fine.
      if (this.game.usesTouch) screen.orientation?.lock?.('landscape').catch(() => {});
    });
    const label = () => { el.lastChild.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; };
    label();
    document.onfullscreenchange = label; // only one menu is open at a time
    return el;
  }

  titlePage() {
    const solo = loadSolo();
    return h('section', { 'data-screen': 'main', 'aria-label': 'Shadow Quest' },
      h('h1', {}, h('span', {}, 'Shadow'), ' ', h('span', {}, 'Quest')),
      this.menu(
        solo && this.pick(`Continue as ${solo.name}, level ${solo.level}`, () => this.game.playSolo(loadSolo())),
        this.pick('Online world', () => this.screen('online')),
        this.pick('New solo hero', () => this.screen('create', { replace: solo })),
        this.fullScreen(),
        this.pick('Classic levels', () => { location.href = './classic.html'; }),
        this.pick('Settings', () => this.screen('settings')),
        this.pick('How to play', () => this.screen('help'))));
  }

  createPage({ realm, replace } = {}) {
    let cls = 'warrior';
    const error = h('p', { class: 'error', role: 'alert' });
    const name = h('input', { type: 'text', id: 'hero-name', maxlength: '12', autocomplete: 'off', spellcheck: 'false', autofocus: '' });
    const cards = Object.entries(CLASSES).map(([id, c]) => button([h('img', { class: 'px', alt: '', src: heroPicture(id).toDataURL() }), h('b', {}, c.name), h('small', {}, c.blurb)], () => {
      cls = id;
      cards.forEach((el, i) => el.setAttribute('aria-pressed', String(Object.keys(CLASSES)[i] === id)));
    }, { 'aria-pressed': String(id === cls) }));
    const go = h('button', { type: 'submit', class: 'wide gold' }, 'Begin');
    const submit = async (e) => {
      e.preventDefault();
      error.textContent = '';
      go.disabled = true;
      try {
        if (realm) this.game.playOnline(await createOnline(realm.id, name.value.trim(), cls));
        else this.game.playSolo(newSolo(name.value.trim(), cls));
      } catch (err) {
        error.textContent = err.message;
        go.disabled = false;
      }
    };
    return this.panel(realm ? `New hero in ${realm.name}` : 'New solo hero',
      replace && h('p', { class: 'error' }, `This replaces ${replace.name}, level ${replace.level}, for good.`),
      h('form', { class: 'create', onsubmit: submit }, h('div', { class: 'classes', role: 'group', 'aria-label': 'Class' }, cards), h('label', { for: 'hero-name' }, 'Name'), name, error, go),
      this.menu(this.pick('Back', () => this.screen(realm ? 'online' : 'title'))));
  }

  onlinePage() {
    const list = h('div', { class: 'worlds' }, h('p', {}, 'Looking for worlds...'));
    const fill = async () => {
      const realms = await findRealms();
      if (!realms.length) {
        list.replaceChildren(h('p', {}, 'The online world cannot be reached from this copy of the game. Solo play works without it.'));
        return;
      }
      const keys = savedKeys();
      const error = h('p', { class: 'error', role: 'alert' });
      const paste = h('input', { type: 'text', 'aria-label': 'Character key', placeholder: 'Paste a character key', autocomplete: 'off', spellcheck: 'false' });
      list.replaceChildren(...realms.map((realm) => h('div', {},
        h('h3', {}, realm.name), h('p', { class: 'note' }, `${realm.online} of ${realm.capacity} players online`),
        this.menu(...keys.filter((k) => k.realm === realm.id).map((k) => this.pick(`Play ${k.name}`, () => this.game.playOnline(k))), this.pick('New hero', () => this.screen('create', { realm }))))),
      h('details', {}, h('summary', {}, 'Move or delete a hero'),
        h('p', { class: 'note' }, 'A character key is the only way back to a hero. Anyone who has it can play that hero, so keep it private.'),
        h('ul', { class: 'list' }, keys.map((k) => this.row(k.name, null,
          button('Copy key', async (e) => {
            const el = e.target;
            try { await navigator.clipboard.writeText(exportKey(k)); el.textContent = 'Copied'; } catch { error.textContent = 'The browser did not allow copying.'; }
          }, { class: 'small', 'aria-label': `Copy the key of ${k.name}` }),
          button('Delete', (e) => this.confirm(e.target, async () => {
            try { await deleteOnline(k); } catch (err) {
              // A hero that no longer exists only needs its key removed here.
              if (err.message !== 'Wrong character key.') { error.textContent = err.message; return; }
              forgetKey(k);
            }
            this.screen('online');
          }), { class: 'small', 'aria-label': `Delete ${k.name}` })))),
        h('form', { class: 'row', onsubmit: (e) => {
          e.preventDefault();
          const entry = importKey(paste.value);
          if (!entry) { error.textContent = 'That is not a character key.'; return; }
          keepKey(entry);
          this.screen('online');
        } }, paste, h('button', { type: 'submit', class: 'small' }, 'Add')), error));
    };
    fill();
    return this.panel('Online world', list, this.menu(this.pick('Back', () => this.screen('title'))));
  }

  settingsPage() {
    const toggle = (key, label) => {
      const el = button([label, h('span', { class: 'state' }, this.game.save[key] ? 'On' : 'Off')], () => {
        this.game.setOption(key, !this.game.save[key]);
        el.setAttribute('aria-checked', String(this.game.save[key]));
        el.querySelector('.state').textContent = this.game.save[key] ? 'On' : 'Off';
        this.game.audio.play('select');
      }, { role: 'switch', 'aria-checked': String(this.game.save[key]) });
      return el;
    };
    /** A button that steps through a few choices. */
    const choice = (key, label, options) => {
      const text = () => options.find(([value]) => value === this.game.save[key])?.[1] ?? options[0][1];
      const state = h('span', { class: 'state' }, text());
      return button([label, state], () => {
        const at = options.findIndex(([value]) => value === this.game.save[key]);
        this.game.setOption(key, options[(at + 1) % options.length][0]);
        state.textContent = text();
        this.game.audio.play('select');
      });
    };
    return this.panel('Settings', this.menu(toggle('music', 'Music'), toggle('sfx', 'Sound effects'),
      choice('fps', 'Frames per second', [[60, '60'], [0, 'Full'], [30, '30']]),
      choice('power', 'Low power', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']]),
      this.pick('Back', () => this.screen(this.game.playing ? 'pause' : 'title'))));
  }

  helpPage() {
    const keys = [['A D', 'Move'], ['Space', 'Jump. Land on monsters to stomp them'], ['J or 1', 'Attack. Hold to keep attacking, or hold the left mouse button'], ['2 3 4', 'Skills. Hold to repeat'], ['R F', 'Health and mana potion'], ['E', 'Talk, or use a portal'], ['B C Q P M', 'Bag, hero, quests, social, map'], ['Enter', 'Chat'], ['Esc', 'Menu']];
    return this.panel('How to play', h('dl', { class: 'keys' }, keys.map(([k, v]) => [h('dt', {}, k.split(' ').map((s) => (s === 'or' ? ' or ' : h('kbd', {}, s)))), h('dd', {}, v)])),
      h('p', {}, 'A gold ! or ? marks who has work or a reward for you. When a boss flashes, jump: its slam only hits what stands on the ground.'),
      this.menu(this.pick('Back', () => this.screen(this.game.playing ? 'pause' : 'title'))));
  }

  pausePage() {
    const solo = !this.game.link.online;
    return this.panel(solo ? 'Paused' : 'Menu', !solo && h('p', { class: 'note' }, 'The world keeps moving while this is open.'), this.menu(
      this.pick('Resume', () => this.screen(null)), this.fullScreen(), this.pick('Settings', () => this.screen('settings')), this.pick('How to play', () => this.screen('help')), this.pick('Save and leave', () => this.game.showTitle())));
  }

  deadPage() {
    return this.panel('You fell', h('p', {}, 'You keep your gold, items and experience.'), this.menu(this.pick('Wake up in Hollowbrook', () => { this.screen(null); this.game.send({ t: 'respawn' }); })));
  }

  waitPage() {
    return this.panel('Entering the world', h('p', {}, 'One moment...'), this.menu(this.pick('Cancel', () => this.game.showTitle())));
  }

  lostPage(reason) {
    return this.panel('Disconnected', h('p', {}, reason), h('p', { class: 'note' }, 'Your hero is saved.'), this.menu(this.pick('Join again', () => this.game.playOnline(this.game.entry)), this.pick('Main menu', () => this.screen('title'))));
  }
}
