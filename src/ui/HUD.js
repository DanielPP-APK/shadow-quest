import { MAX_HP } from '../entities/Player.js';
import { coinImage, heartImage } from '../render/Sprites.js';

/** Heads-up display. The DOM is only touched when a value changes. */
export class HUD {
  constructor(root, onPause) {
    this.root = root;
    root.innerHTML = `
      <div class="hud-left">
        <span class="hearts" role="img"></span>
        <span class="stat"><img alt="Coins" class="px coin-icon"><b data-coins></b></span>
      </div>
      <div class="hud-level" data-level></div>
      <div class="hud-right">
        <span class="stat"><small>Score</small><b data-score></b></span>
        <button type="button" class="pause" aria-label="Pause"><i></i></button>
      </div>`;
    this.full = heartImage(true).toDataURL();
    this.empty = heartImage(false).toDataURL();
    this.hearts = root.querySelector('.hearts');
    for (let i = 0; i < MAX_HP; i++) {
      const img = new Image();
      img.className = 'px heart';
      img.alt = '';
      this.hearts.append(img);
    }
    root.querySelector('.coin-icon').src = coinImage().toDataURL();
    this.coinText = root.querySelector('[data-coins]');
    this.scoreText = root.querySelector('[data-score]');
    this.levelText = root.querySelector('[data-level]');
    root.querySelector('.pause').addEventListener('click', onPause);
    this.hp = this.coins = this.score = -1;
  }

  show(visible) {
    this.root.hidden = !visible;
  }

  setLevel(number, name) {
    this.levelText.textContent = `Level ${number}: ${name}`;
  }

  update(world) {
    const hp = Math.max(0, world.player.hp);
    if (hp !== this.hp) {
      [...this.hearts.children].forEach((img, i) => {
        img.src = i < hp ? this.full : this.empty;
        img.classList.toggle('lost', i === hp && hp < this.hp);
      });
      this.hearts.setAttribute('aria-label', `${hp} of ${MAX_HP} hearts`);
      this.hp = hp;
    }
    if (world.coinCount !== this.coins) {
      this.coins = world.coinCount;
      this.coinText.textContent = `${this.coins}/${world.coins.length}`;
    }
    if (world.score !== this.score) {
      this.score = world.score;
      this.scoreText.textContent = String(this.score);
    }
  }
}
