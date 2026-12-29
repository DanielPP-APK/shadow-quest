import { TILE } from '../core/Physics.js';
import { BLOCK, GROUND, ONE_WAY, ROWS, SPIKE } from '../levels/Level.js';
import { disc, makeCanvas, paint, seeded } from './Pixels.js';
import { GROUND_ART, HOUSE_ART, TREE_ART } from './SceneryArt.js';

// Extra ground drawn under the level, for tall portrait screens.
const EXTRA_ROWS = 10;

const ROOFS = ['red', 'blue', 'green', 'purple'];
const houses = {};
/** A house of 90 by 67 pixels. */
const housePicture = (roof) => (houses[roof] ??= paint(HOUSE_ART.rows, { ...HOUSE_ART.colors, ...HOUSE_ART.roofs[ROOFS.indexOf(roof)] }));

const painted = (art) => paint(art.rows, art.colors);

/** Draws all static tiles and scenery of a level into one image, in short steps. */
export function* renderLevel(level, theme) {
  const canvas = makeCanvas(level.width, (ROWS + EXTRA_ROWS) * TILE);
  const ctx = canvas.getContext('2d');
  const rnd = seeded(level.cols * 7 + 1);
  const soil = painted(GROUND_ART[level.theme]);
  yield;
  yield* drawScenery(ctx, level, theme, rnd);
  if (theme.platform) drawLegs(ctx, level, theme);
  for (let row = 0; row < ROWS + EXTRA_ROWS; row++) {
    for (let col = 0; col < level.cols; col++) {
      const type = level.at(col, Math.min(row, ROWS - 1));
      if (type === GROUND) ground(ctx, level, theme, col, row, soil);
      else if (type === BLOCK) block(ctx, theme, col, row);
      else if (type === ONE_WAY) plank(ctx, level, theme, col, row);
      else if (type === SPIKE) spikes(ctx, col * TILE, row * TILE, 1, theme);
      if (type && col % 40 === 39) yield;
    }
  }
  drawGrass(ctx, level, theme, rnd);
  for (const [col, roof] of level.houses) ctx.drawImage(housePicture(roof), col * TILE - 9, 15 * TILE - 67);
  return canvas;
}

const groundAt = (level, col, row) => {
  if (col < 0 || col >= level.cols) return true;
  return level.at(col, Math.min(row, ROWS - 1)) === GROUND;
};

function ground(ctx, level, theme, col, row, soil) {
  const x = col * TILE;
  const y = row * TILE;
  let depth = 0;
  while (depth < 3 && row > depth && groundAt(level, col, row - depth - 1)) depth++;
  // The picture is three blocks deep; below that its darkest part goes on, moved sideways each row.
  const from = (x + (depth > 2 ? row * 37 : 0)) % soil.width;
  const band = depth > 2 ? 11 : TILE;
  for (let done = 0; done < TILE; done += band) {
    const h = Math.min(band, TILE - done);
    const top = depth > 2 ? 37 : depth * TILE;
    const first = Math.min(TILE, soil.width - from);
    ctx.drawImage(soil, from, top, first, h, x, y + done, first, h);
    if (first < TILE) ctx.drawImage(soil, 0, top, TILE - first, h, x + first, y + done, TILE - first, h);
  }
  // Shaded cliff faces, under the grass.
  ctx.fillStyle = 'rgba(20, 10, 30, 0.45)';
  const skip = depth ? 0 : 8;
  if (!groundAt(level, col - 1, row)) ctx.fillRect(x, y + skip, 2, TILE - skip);
  if (!groundAt(level, col + 1, row)) ctx.fillRect(x + TILE - 2, y + skip, 2, TILE - skip);
}

function drawGrass(ctx, level, theme, rnd) {
  for (let row = 1; row < ROWS; row++) {
    for (let col = 0; col < level.cols; col++) {
      if (level.at(col, row) !== GROUND || level.at(col, row - 1) !== 0) continue;
      const x = col * TILE;
      const y = row * TILE;
      if (rnd() < 0.45) {
        // A tuft of leaning blades.
        const gx = x + 3 + Math.floor(rnd() * 9);
        const h = 3 + Math.floor(rnd() * 3);
        ctx.fillStyle = theme.grass;
        ctx.fillRect(gx, y - h, 1, h);
        ctx.fillRect(gx - 2, y - h + 2, 1, 2);
        ctx.fillRect(gx - 1, y - h + 3, 1, h - 3);
        ctx.fillStyle = theme.grassLight;
        ctx.fillRect(gx + 2, y - h + 1, 1, 2);
        ctx.fillRect(gx + 1, y - 2, 1, 2);
      }
      if (rnd() < 0.16) flower(ctx, x + 6, y, theme, rnd);
    }
  }
}

function flower(ctx, x, y, theme, rnd) {
  const color = theme.flowers[Math.floor(rnd() * theme.flowers.length)];
  ctx.fillStyle = theme.grassDark;
  ctx.fillRect(x, y - 5, 1, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - 1, y - 7, 3, 1);
  ctx.fillRect(x, y - 8, 1, 3);
  ctx.fillStyle = '#ffd84a';
  ctx.fillRect(x, y - 7, 1, 1);
}

function block(ctx, theme, col, row) {
  const x = col * TILE;
  const y = row * TILE;
  ctx.fillStyle = theme.stoneDark;
  ctx.fillRect(x, y, TILE, TILE);
  const shift = (col + row) % 2 ? 5 : 0;
  for (let r = 0; r < 2; r++) {
    const yy = y + r * 8;
    const cut = r ? 5 + shift : 10 - shift;
    ctx.fillStyle = theme.stone;
    ctx.fillRect(x, yy, cut - 1, 7);
    ctx.fillRect(x + cut, yy, TILE - cut, 7);
    ctx.fillStyle = theme.stoneLight;
    ctx.fillRect(x, yy, cut - 1, 1);
    ctx.fillRect(x + cut, yy, TILE - cut, 1);
  }
  ctx.fillStyle = theme.grassDark;
  ctx.fillRect(x + 2 + shift, y + 6, 3, 2);
}

function plank(ctx, level, theme, col, row) {
  drawPlank(ctx, col * TILE, row * TILE, TILE, theme, level.at(col - 1, row) !== ONE_WAY, level.at(col + 1, row) !== ONE_WAY);
}

/** Posts under the platforms that stand low above flat ground. */
function drawLegs(ctx, level, theme) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < level.cols; col++) {
      if (level.at(col, row) !== ONE_WAY || level.at(col - 1, row) === ONE_WAY) continue;
      let last = col;
      while (level.at(last + 1, row) === ONE_WAY) last++;
      const floor = surfaceRow(level, col);
      if (floor < 0 || floor - row > 4 || surfaceRow(level, last) !== floor) continue;
      const top = row * TILE + 9;
      const height = floor * TILE - top;
      const left = col * TILE + 5;
      const right = last * TILE + 7;
      for (const x of last - col > 3 ? [left, Math.round((left + right) / 2), right] : [left, right]) {
        ctx.fillStyle = '#1a1423';
        ctx.fillRect(x - 1, top, 6, height);
        ctx.fillStyle = theme.woodDark;
        ctx.fillRect(x, top, 4, height);
        ctx.fillStyle = theme.wood;
        ctx.fillRect(x, top, 2, height);
        ctx.fillStyle = theme.woodDark;
        for (let i = 0; i < 5; i++) {
          ctx.fillRect(x - 6 + i, top + i, 2, 1);
          ctx.fillRect(x + 8 - i, top + i, 2, 1);
        }
      }
    }
  }
}

/** A beam with wood grain and nailed ends. */
export function drawPlank(ctx, x, y, w, theme, first = true, last = true) {
  ctx.fillStyle = '#1a1423';
  ctx.fillRect(x, y, w, 9);
  const left = first ? x + 1 : x;
  const width = w - (first ? 1 : 0) - (last ? 1 : 0);
  ctx.fillStyle = theme.wood;
  ctx.fillRect(left, y + 1, width, 7);
  ctx.fillStyle = theme.woodLight;
  ctx.fillRect(left, y + 1, width, 2);
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(left, y + 7, width, 1);
  for (let i = 2; i < w - 6; i += 9) {
    ctx.fillRect(x + i, y + 4, 5, 1);
    ctx.fillRect(x + i + 4, y + 2, 3, 1);
  }
  for (const nail of [first && x + 3, last && x + w - 4]) if (nail) ctx.fillRect(nail, y + 4, 1, 2);
  if (theme.snow) {
    ctx.fillStyle = theme.snow;
    ctx.fillRect(x, y, w, 2);
  }
}

/** extension: 0 = hidden, 1 = fully out. */
export function spikes(ctx, x, y, extension, theme) {
  const [dark, mid, light] = theme.spike;
  const h = Math.round(10 * extension);
  for (let i = 0; i < 3; i++) {
    const sx = x + i * 5 + 1;
    for (let r = 0; r < h; r++) {
      const half = Math.min(2, Math.floor((r + 1) / 3));
      const yy = y + TILE - h + r;
      ctx.fillStyle = dark;
      ctx.fillRect(sx + 1 - half, yy, half * 2 + 2, 1);
      ctx.fillStyle = mid;
      ctx.fillRect(sx + 1 - half, yy, half + 2, 1);
      ctx.fillStyle = light;
      ctx.fillRect(sx + 1 - half, yy, r < 3 ? 2 : Math.max(1, half), 1);
    }
  }
}

export function trapBase(ctx, x, y) {
  ctx.fillStyle = '#1a1423';
  ctx.fillRect(x, y + 14, TILE, 4);
  ctx.fillStyle = '#79819a';
  ctx.fillRect(x, y + 14, TILE, 1);
  ctx.fillStyle = '#d8394c';
  for (let i = 2; i < TILE; i += 5) ctx.fillRect(x + i, y + 16, 2, 1);
}

function* drawScenery(ctx, level, theme, rnd) {
  const trunk = painted(TREE_ART[level.theme]);
  const shrub = bushPicture(trunk, TREE_ART[level.theme]);
  // Trees, bushes and smaller things stand only on wide flat ground.
  let col = 1;
  while (col < level.cols - 3) {
    const row = surfaceRow(level, col);
    let flat = row > 0;
    for (let c = col - 1; c <= col + 3 && flat; c++) flat = surfaceRow(level, c) === row;
    if (flat && Math.abs(col * TILE - level.exit.x) > 70) {
      const x = col * TILE + 16;
      const y = row * TILE;
      const roll = rnd();
      if (roll < 0.45) {
        tree(ctx, x, y, trunk, rnd);
        col += 5 + Math.floor(rnd() * 4);
      } else if (roll < 0.7) {
        ctx.drawImage(shrub, x - 18, y - 18);
        col += 3 + Math.floor(rnd() * 3);
      } else {
        PROPS[theme.props](ctx, x, y, theme, rnd);
        col += 4 + Math.floor(rnd() * 2);
      }
      yield;
    } else col++;
  }
}

const PROPS = {
  fence(ctx, x, y, theme) {
    const box = (dx, dy, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x + dx, y - dy, w, h); };
    for (const dy of [10, 5]) {
      box(-25, dy + 1, 51, 4, '#1a1423');
      box(-24, dy, 49, 2, theme.wood);
      box(-24, dy, 49, 1, theme.woodLight);
    }
    for (let dx = -22; dx <= 20; dx += 8) {
      box(dx - 1, 14, 5, 14, '#1a1423');
      box(dx, 13, 3, 13, theme.wood);
      box(dx, 13, 1, 13, theme.woodLight);
      box(dx + 2, 12, 1, 12, theme.woodDark);
    }
  },
  rock(ctx, x, y, theme, rnd) {
    for (const [dx, r] of [[-7, 4 + Math.floor(rnd() * 3)], [4, 6 + Math.floor(rnd() * 3)]]) {
      const cy = y - (r >> 1) + 1; // half in the ground
      disc(ctx, x + dx, cy, r + 1, '#1a1423');
      disc(ctx, x + dx, cy, r, theme.stoneDark);
      disc(ctx, x + dx - 1, cy - 1, r - 1, theme.stone);
      disc(ctx, x + dx - 2, cy - 2, r - 3, theme.snow ?? theme.stoneLight);
      ctx.fillStyle = theme.stoneDark;
      ctx.fillRect(x + dx + 1, cy, 2, 1);
      ctx.fillRect(x + dx + 2, cy + 1, 1, 2);
    }
    ctx.clearRect(x - 20, y, 40, 14);
  },
  crystal(ctx, x, y, theme, rnd) {
    const colors = rnd() < 0.5 ? ['#2a6a94', '#4fc0dc', '#c8fbff'] : ['#5a2a94', '#a85ae0', '#f0c8ff'];
    for (const [dx, h, lean] of [[-8, 9, -0.35], [7, 11, 0.35], [-2, 17, -0.1], [3, 13, 0.15]]) {
      for (let i = 0; i < h; i++) {
        const half = Math.min(2, Math.floor((h - i) / 2));
        const cx = Math.round(x + dx + i * lean);
        ctx.fillStyle = '#1a1423';
        ctx.fillRect(cx - half - 1, y - i - 1, half * 2 + 3, 1);
        ctx.fillStyle = colors[1];
        ctx.fillRect(cx - half, y - i - 1, half * 2 + 1, 1);
        ctx.fillStyle = colors[0];
        ctx.fillRect(cx + 1, y - i - 1, half, 1);
        ctx.fillStyle = colors[2];
        ctx.fillRect(cx - (half > 1 ? 1 : 0), y - i - 1, 1, 1);
      }
    }
  },
};

function surfaceRow(level, col) {
  if (col < 0 || col >= level.cols) return -1;
  for (let row = 0; row < ROWS; row++) if (level.at(col, row) === GROUND) return row;
  return -1;
}

/** The traced tree, with some extra trunk so that no two stand alike. */
function tree(ctx, x, y, img, rnd) {
  const joint = 56;
  const piece = 11;
  let extra = Math.floor(rnd() * 20);
  const left = x - 30;
  ctx.drawImage(img, 0, 0, img.width, joint, left, y - img.height - extra + 1, img.width, joint);
  ctx.drawImage(img, 0, joint, img.width, img.height - joint, left, y - img.height + joint + 1, img.width, img.height - joint);
  for (; extra > 0; extra -= piece) {
    const h = Math.min(piece, extra);
    ctx.drawImage(img, 0, joint, img.width, h, left, y - img.height + joint - extra + 1, img.width, h);
  }
}

/** A bush cut out of the tree's own leaves. */
function bushPicture(img, art) {
  const c = makeCanvas(37, 18);
  const ctx = c.getContext('2d');
  const shape = (grow, color) => {
    for (const [x, y, r] of [[8, 14, 6], [28, 14, 6], [18, 10, 8]]) disc(ctx, x, y, r + grow, color);
  };
  const dark = Object.values(art.colors).sort((a, b) => brightness(a) - brightness(b))[1];
  shape(0, dark);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.drawImage(img, -12, -23);
  ctx.globalCompositeOperation = 'destination-over';
  shape(1, dark);
  return c;
}

const brightness = (hex) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
