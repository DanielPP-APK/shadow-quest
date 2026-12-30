const item = (action, label) => `<li><button type="button" data-action="${action}">${label}</button></li>`;
const toggle = (key, label) =>
  `<li><button type="button" role="switch" aria-checked="true" data-toggle="${key}">${label}<span class="state"></span></button></li>`;

const SCREENS = `
  <section data-screen="main" aria-labelledby="t-main">
    <h1 id="t-main"><span>Shadow</span> <span>Quest</span></h1>
    <ul class="menu">
      ${item('play', 'Play')}
      ${item('settings', 'Settings')}
      ${item('help', 'How to Play')}
      ${item('world', 'Online game')}
    </ul>
    <p class="best" data-best></p>
  </section>

  <section data-screen="settings" class="panel" aria-labelledby="t-settings"><div class="board">
    <h2 id="t-settings">Settings</h2>
    <ul class="menu">
      ${toggle('music', 'Music')}
      ${toggle('sfx', 'Sound effects')}
      ${item('back', 'Back')}
    </ul>
  </div></section>

  <section data-screen="help" class="panel" aria-labelledby="t-help"><div class="board">
    <h2 id="t-help">How to Play</h2>
    <dl class="keys">
      <dt><kbd>A</kbd><kbd>D</kbd> or <kbd>←</kbd><kbd>→</kbd></dt><dd>Move</dd>
      <dt><kbd>Space</kbd></dt><dd>Jump. Hold it to go higher</dd>
      <dt><kbd>Esc</kbd></dt><dd>Pause</dd>
    </dl>
    <p>On a touch screen, use the buttons at the bottom.</p>
    <p>Land on rotlings to defeat them. Keep off the spikes. Light lanterns to set your return point, then step into the portal.</p>
    <ul class="menu">${item('back', 'Back')}</ul>
  </div></section>

  <section data-screen="pause" class="panel" aria-labelledby="t-pause"><div class="board">
    <h2 id="t-pause">Paused</h2>
    <ul class="menu">
      ${item('resume', 'Resume')}
      ${item('restart', 'Restart level')}
      ${item('settings', 'Settings')}
      ${item('menu', 'Main Menu')}
    </ul>
  </div></section>

  <section data-screen="clear" class="panel" aria-labelledby="t-clear"><div class="board">
    <h2 id="t-clear">Level complete</h2>
    <dl class="tally">
      <dt>Coins</dt><dd data-coins></dd>
      <dt>Hearts left</dt><dd data-hearts></dd>
      <dt>Score</dt><dd data-score></dd>
    </dl>
    <ul class="menu">${item('next', 'Next level')}${item('menu', 'Main Menu')}</ul>
  </div></section>

  <section data-screen="gameover" class="panel" aria-labelledby="t-over"><div class="board">
    <h2 id="t-over">Game Over</h2>
    <dl class="tally"><dt>Final score</dt><dd data-score></dd></dl>
    <p class="best" data-best></p>
    <ul class="menu">${item('restart', 'Restart level')}${item('menu', 'Main Menu')}</ul>
  </div></section>

  <section data-screen="victory" class="panel" aria-labelledby="t-win"><div class="board">
    <h2 id="t-win">Victory!</h2>
    <p>You crossed the forest and reached the last portal.</p>
    <dl class="tally"><dt>Final score</dt><dd data-score></dd></dl>
    <p class="best" data-best></p>
    <ul class="menu">${item('play', 'Play Again')}${item('menu', 'Main Menu')}</ul>
  </div></section>`;

/** All full-screen menus. Reports choices through onAction(name) and onToggle(key, on). */
export class Menu {
  constructor(root, { onAction, onToggle }) {
    this.root = root;
    this.current = null;
    this.previous = null;
    root.innerHTML = SCREENS;
    this.screens = {};
    for (const el of root.children) {
      el.hidden = true;
      this.screens[el.dataset.screen] = el;
    }
    root.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.dataset.toggle) {
        const on = button.getAttribute('aria-checked') !== 'true';
        this.setToggle(button.dataset.toggle, on);
        onToggle(button.dataset.toggle, on);
      } else {
        onAction(button.dataset.action);
      }
    });
    window.addEventListener('keydown', (e) => this.navigate(e));
  }

  navigate(e) {
    const step = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
    if (!step || !this.current) return;
    const buttons = [...this.screens[this.current].querySelectorAll('button')];
    const at = buttons.indexOf(document.activeElement);
    buttons[at < 0 ? 0 : (at + step + buttons.length) % buttons.length].focus();
    e.preventDefault();
  }

  /** Show one screen, or none with null. `data` fills the matching [data-*] slots. */
  show(name, data = {}) {
    if (this.current) this.screens[this.current].hidden = true;
    this.previous = this.current;
    this.current = name;
    this.root.dataset.current = name ?? '';
    if (!name) {
      document.activeElement?.blur();
      return;
    }
    const el = this.screens[name];
    for (const [key, value] of Object.entries(data)) {
      const slot = el.querySelector(`[data-${key}]`);
      if (slot) slot.textContent = value;
    }
    el.hidden = false;
    el.scrollTop = 0;
    el.querySelector('button').focus({ preventScroll: true });
  }

  back() {
    this.show(this.previous ?? 'main');
  }

  setToggle(key, on) {
    const button = this.root.querySelector(`[data-toggle=${key}]`);
    button.setAttribute('aria-checked', String(on));
    button.querySelector('.state').textContent = on ? 'On' : 'Off';
  }
}
