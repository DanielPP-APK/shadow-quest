import { heroPicture } from '../../render/Sprites.js';
import { disc, makeCanvas } from '../../render/Pixels.js';

/** Phones held upright. Tablets have room for the game either way. */
const UPRIGHT = '(pointer: coarse) and (orientation: portrait) and (max-width: 640px)';

function phone(ctx, x, y, w, h) {
  const box = (color, inset, corner) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + inset + corner, y + inset, w - 2 * (inset + corner), h - 2 * inset);
    ctx.fillRect(x + inset, y + inset + corner, w - 2 * inset, h - 2 * (inset + corner));
  };
  box('#8f8ab8', 0, 2);
  box('#4a4768', 1, 1);
}

/** An upright phone, an arrow, and the same phone on its side with the game on it. */
function picture() {
  const c = makeCanvas(100, 62);
  const ctx = c.getContext('2d');
  phone(ctx, 1, 14, 27, 47);
  ctx.fillStyle = '#14122b';
  ctx.fillRect(4, 19, 21, 36);
  ctx.fillStyle = '#8f8ab8';
  ctx.fillRect(13, 57, 3, 2);

  ctx.fillStyle = '#ffcf3f';
  for (let a = Math.PI; a < 2 * Math.PI; a += 0.03) ctx.fillRect(Math.round(40 + 25 * Math.cos(a)), Math.round(14 + 12 * Math.sin(a)), 3, 3);
  for (let i = 0; i < 6; i++) ctx.fillRect(61 + i, 14 + i, 11 - 2 * i, 1);

  phone(ctx, 33, 24, 66, 37);
  ctx.save();
  ctx.beginPath();
  ctx.rect(39, 27, 53, 31);
  ctx.clip();
  ctx.fillStyle = '#6fbdf2';
  ctx.fillRect(39, 27, 53, 31);
  for (const [x, y, r] of [[47, 34, 3], [51, 32, 4], [55, 34, 3]]) disc(ctx, x, y, r, '#ffffff');
  for (const [x, y, r] of [[82, 41, 6], [87, 45, 6], [78, 46, 5]]) disc(ctx, x, y, r, '#3f9a4a');
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(82, 46, 3, 8);
  ctx.fillStyle = '#7a4f30';
  ctx.fillRect(39, 53, 53, 5);
  ctx.fillStyle = '#6cc04a';
  ctx.fillRect(39, 52, 53, 2);
  ctx.drawImage(heroPicture('warrior'), 50, 25);
  ctx.restore();
  ctx.fillStyle = '#8f8ab8';
  ctx.fillRect(95, 41, 2, 3);
  return c.toDataURL();
}

/** Covers everything while a phone is held upright, and says when that changes. */
export function turnPhone(root, onChange) {
  const query = window.matchMedia(UPRIGHT);
  let screen = null;
  const update = () => {
    if (query.matches && !screen) {
      screen = document.createElement('section');
      screen.className = 'turn';
      screen.setAttribute('role', 'alert');
      screen.innerHTML = '<img class="px" alt=""><b>Turn your phone sideways</b><p>Shadow Quest is played in landscape.</p><small>If nothing happens, turn on auto-rotate, or turn off the rotation lock.</small>';
      screen.firstChild.src = picture();
      root.append(screen);
    }
    if (screen) screen.hidden = !query.matches;
    onChange(query.matches);
  };
  query.addEventListener('change', update);
  update();
}
