import { makeCanvas } from '../../render/Pixels.js';

// A 5-pixel-high alphabet for names and numbers inside the game view.
const rows = (s) => s.split(' ');
const GLYPHS = {
  A: '.x. x.x xxx x.x x.x', B: 'xx. x.x xx. x.x xx.', C: '.xx x.. x.. x.. .xx', D: 'xx. x.x x.x x.x xx.', E: 'xxx x.. xx. x.. xxx',
  F: 'xxx x.. xx. x.. x..', G: '.xx x.. x.x x.x .xx', H: 'x.x x.x xxx x.x x.x', I: 'xxx .x. .x. .x. xxx', J: '..x ..x ..x x.x .x.',
  K: 'x.x x.x xx. x.x x.x', L: 'x.. x.. x.. x.. xxx', M: 'x...x xx.xx x.x.x x...x x...x', N: 'x..x xx.x x.xx x..x x..x', O: '.x. x.x x.x x.x .x.',
  P: 'xx. x.x xx. x.. x..', Q: '.xx. x..x x..x x.x. .x.x', R: 'xx. x.x xx. x.x x.x', S: '.xx x.. .x. ..x xx.', T: 'xxx .x. .x. .x. .x.',
  U: 'x.x x.x x.x x.x xxx', V: 'x.x x.x x.x x.x .x.', W: 'x...x x...x x.x.x xx.xx x...x', X: 'x.x x.x .x. x.x x.x', Y: 'x.x x.x .x. .x. .x.', Z: 'xxx ..x .x. x.. xxx',
  0: 'xxx x.x x.x x.x xxx', 1: '.x. xx. .x. .x. xxx', 2: 'xxx ..x xxx x.. xxx', 3: 'xxx ..x .xx ..x xxx', 4: 'x.x x.x xxx ..x ..x',
  5: 'xxx x.. xxx ..x xxx', 6: 'xxx x.. xxx x.x xxx', 7: 'xxx ..x ..x .x. .x.', 8: 'xxx x.x xxx x.x xxx', 9: 'xxx x.x xxx ..x xxx',
  '+': '... .x. xxx .x. ...', '-': '... ... xxx ... ...', '!': 'x x x . x', "'": 'x x . . .', ' ': '.. .. .. .. ..', '<': '..x .x. x.. .x. ..x', '>': 'x.. .x. ..x .x. x..', '?': 'xx. ..x .x. ... .x.',
};

const cache = new Map();
/** An outlined image of the text. Recent ones are kept. */
export function pixelText(text, color) {
  const key = `${color}|${text}`;
  let img = cache.get(key);
  if (img) return img;
  const glyphs = [...text.toUpperCase()].map((ch) => rows(GLYPHS[ch] ?? GLYPHS['?']));
  img = makeCanvas(glyphs.reduce((w, g) => w + g[0].length + 1, 1), 7);
  const ctx = img.getContext('2d');
  const stamp = (dx, dy, fill) => {
    ctx.fillStyle = fill;
    let x = 1;
    for (const g of glyphs) {
      g.forEach((row, y) => [...row].forEach((c, i) => { if (c === 'x') ctx.fillRect(x + i + dx, 1 + y + dy, 1, 1); }));
      x += g[0].length + 1;
    }
  };
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) stamp(dx, dy, '#1a1423');
  stamp(0, 0, color);
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  cache.set(key, img);
  return img;
}
