const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
};

/** Merges keyboard and touch into one { left, right, jump } state. */
export class Input {
  constructor(touchRoot) {
    this.enabled = false; // true only while a level is being played
    this.keys = new Set();
    this.touch = { left: false, right: false, jump: false };
    this.tapped = false; // remembers a jump shorter than one frame
    this.state = { left: false, right: false, jump: false };

    window.addEventListener('keydown', (e) => {
      if (!this.enabled || !KEYS[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (KEYS[e.code] === 'jump' && !e.repeat) this.tapped = true;
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    this.buildTouch(touchRoot);
  }

  buildTouch(root) {
    this.touchRoot = root;
    root.innerHTML = `
      <div class="pad" data-pad>
        <button type="button" tabindex="-1" data-key="left" aria-label="Move left"><i class="arrow arrow-left"></i></button>
        <button type="button" tabindex="-1" data-key="right" aria-label="Move right"><i class="arrow arrow-right"></i></button>
      </div>
      <button type="button" tabindex="-1" class="jump" data-key="jump" aria-label="Jump"><i class="arrow arrow-up"></i></button>`;
    const pad = root.querySelector('[data-pad]');
    this.buttons = {
      left: root.querySelector('[data-key=left]'),
      right: root.querySelector('[data-key=right]'),
      jump: root.querySelector('[data-key=jump]'),
    };

    // One finger owns the pad, so a thumb can slide between left and right.
    let padFinger = null;
    const steer = (e) => {
      if (e.pointerId !== padFinger) return;
      const box = pad.getBoundingClientRect();
      const goRight = e.clientX > box.left + box.width / 2;
      this.setTouch('left', !goRight);
      this.setTouch('right', goRight);
    };
    const letGo = (e) => {
      if (e.pointerId !== padFinger) return;
      padFinger = null;
      this.setTouch('left', false);
      this.setTouch('right', false);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      padFinger = e.pointerId;
      pad.setPointerCapture(e.pointerId);
      steer(e);
    });
    pad.addEventListener('pointermove', steer);
    pad.addEventListener('pointerup', letGo);
    pad.addEventListener('pointercancel', letGo);

    const { jump } = this.buttons;
    jump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      jump.setPointerCapture(e.pointerId);
      this.tapped = true;
      this.setTouch('jump', true);
    });
    const release = () => this.setTouch('jump', false);
    jump.addEventListener('pointerup', release);
    jump.addEventListener('pointercancel', release);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setTouch(key, down) {
    if (this.touch[key] === down) return;
    this.touch[key] = down;
    this.buttons[key].classList.toggle('down', down);
  }

  clear() {
    this.keys.clear();
    this.tapped = false;
    for (const key of ['left', 'right', 'jump']) this.setTouch(key, false);
  }

  /** Call once per frame. Reuses the same object. */
  read() {
    const { state, keys, touch } = this;
    state.left = touch.left;
    state.right = touch.right;
    state.jump = touch.jump || this.tapped;
    for (const code of keys) state[KEYS[code]] = true;
    this.tapped = false;
    return state;
  }
}
