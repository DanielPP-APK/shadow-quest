import { TILE } from '../core/Physics.js';
import { BLOCK, GROUND, ONE_WAY, ROWS, SPIKE } from '../levels/Level.js';
import { disc, makeCanvas, seeded } from './Pixels.js';

// Extra ground drawn under the level, for tall portrait screens.
const EXTRA_ROWS = 10;

/** Pre-renders all static tiles and scenery of a level into one image. */
export function renderLevel(level, theme) {
  const canvas = makeCanvas(level.width, (ROWS + EXTRA_ROWS) * TILE);
  const ctx = canvas.getContext('2d');
  const rnd = seeded(level.cols * 7 + 1);
  drawScenery(ctx, level, theme, rnd);
  for (let row = 0; row < ROWS + EXTRA_ROWS; row++) {
    for (let col = 0; col < level.cols; col++) {
      const type = level.at(col, Math.min(row, ROWS - 1));
      if (type === GROUND) ground(ctx, level, theme, col, row, rnd);
      else if (type === BLOCK) block(ctx, theme, col, row);
      else if (type === ONE_WAY) plank(ctx, level, theme, col, row);
      else if (type === SPIKE) spikes(ctx, col * TILE, row * TILE, 1);
    }
  }
  drawGrass(ctx, level, theme, rnd);
  return canvas;
}

const groundAt = (level, col, row) => {
  if (col < 0 || col >= level.cols) return true;
  return level.at(col, Math.min(row, ROWS - 1)) === GROUND;
};

function ground(ctx, level, theme, col, row, rnd) {
  const x = col * TILE;
  const y = row * TILE;
  let depth = 0;
  while (depth < 6 && groundAt(level, col, row - depth - 1) && row - depth - 1 >= 0) depth++;
  ctx.fillStyle = depth > 4 ? theme.deep : depth > 1 ? theme.dirtDark : theme.dirt;
  ctx.fillRect(x, y, TILE, TILE);
  if (depth === 2 || depth === 5) {
    // Ragged seam where the soil darkens.
    ctx.fillStyle = depth === 2 ? theme.dirt : theme.dirtDark;
    for (let i = 0; i < TILE; i += 2) ctx.fillRect(x + i, y, 2, Math.floor(rnd() * 5));
  }
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = depth > 1 ? (i ? theme.deep : theme.dirt) : (i ? theme.dirtLight : theme.dirtDark);
    if (depth > 4) ctx.fillStyle = theme.dirtDark;
    ctx.fillRect(x + 1 + Math.floor(rnd() * 12), y + 5 + Math.floor(rnd() * 9), 2 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2));
  }
  if (rnd() < 0.12) {
    const sx = x + 4 + Math.floor(rnd() * 6);
    ctx.fillStyle = theme.stoneDark;
    ctx.fillRect(sx, y + 8, 5, 4);
    ctx.fillStyle = theme.stone;
    ctx.fillRect(sx, y + 8, 4, 2);
  }
  // Shaded cliff faces.
  ctx.fillStyle = theme.deep;
  if (!groundAt(level, col - 1, row)) ctx.fillRect(x, y, 2, TILE);
  if (!groundAt(level, col + 1, row)) ctx.fillRect(x + TILE - 2, y, 2, TILE);
}

function drawGrass(ctx, level, theme, rnd) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < level.cols; col++) {
      if (level.at(col, row) !== GROUND || groundAt(level, col, row - 1)) continue;
      const x = col * TILE;
      const y = row * TILE;
      const openLeft = !groundAt(level, col - 1, row);
      const openRight = !groundAt(level, col + 1, row);
      const from = openLeft ? x - 1 : x;
      const width = TILE + (openLeft ? 1 : 0) + (openRight ? 1 : 0);
      ctx.fillStyle = theme.grassDark;
      for (let i = 0; i < width; i += 2) ctx.fillRect(from + i, y + 3, 2, 3 + Math.floor(rnd() * 4));
      ctx.fillStyle = theme.grass;
      ctx.fillRect(from, y, width, 4);
      for (let i = 0; i < width; i += 3) ctx.fillRect(from + i, y + 4, 1, 1 + Math.floor(rnd() * 2));
      ctx.fillStyle = theme.grassLight;
      ctx.fillRect(from, y, width, 1);
      if (level.at(col, row - 1) !== 0) continue;
      const tufts = Math.floor(rnd() * 3);
      for (let i = 0; i < tufts; i++) {
        const gx = x + 2 + Math.floor(rnd() * 11);
        const h = 2 + Math.floor(rnd() * 3);
        ctx.fillStyle = theme.grass;
        ctx.fillRect(gx, y - h, 1, h);
        ctx.fillRect(gx + 2, y - h + 1, 1, h - 1);
        ctx.fillStyle = theme.grassLight;
        ctx.fillRect(gx + 1, y - 1, 1, 1);
      }
      if (rnd() < 0.2) flower(ctx, x + 6, y, theme, rnd);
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
  const x = col * TILE;
  const y = row * TILE;
  const first = level.at(col - 1, row) !== ONE_WAY;
  const last = level.at(col + 1, row) !== ONE_WAY;
  drawPlank(ctx, x, y, TILE, theme, first, last);
  // Mossy top and hanging vines
  ctx.fillStyle = theme.grass;
  ctx.fillRect(x, y, TILE, 2);
  ctx.fillStyle = theme.grassLight;
  ctx.fillRect(x, y, TILE, 1);
  ctx.fillStyle = theme.grassDark;
  for (let i = 1; i < TILE; i += 4) ctx.fillRect(x + i, y + 2, 2, 1 + ((col * 5 + i * 3) % 3));
  if (first || last) ctx.fillRect(first ? x + 2 : x + 13, y + 8, 1, 5 + (col % 4));
}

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
  ctx.fillRect(left, y + 6, width, 2);
  for (let i = 7; i < w; i += 8) ctx.fillRect(x + i, y + 1, 1, 7);
}

/** extension: 0 = hidden, 1 = fully out. */
export function spikes(ctx, x, y, extension) {
  const h = Math.round(10 * extension);
  for (let i = 0; i < 3; i++) {
    const sx = x + i * 5 + 1;
    for (let r = 0; r < h; r++) {
      const half = Math.min(2, Math.floor((r + 1) / 3));
      const yy = y + TILE - h + r;
      ctx.fillStyle = '#2b3045';
      ctx.fillRect(sx + 1 - half, yy, half * 2 + 2, 1);
      ctx.fillStyle = r < 3 ? '#ffffff' : '#c3cddb';
      ctx.fillRect(sx + 1 - half, yy, Math.max(1, half + 1), 1);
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

function drawScenery(ctx, level, theme, rnd) {
  // Leafy trees and bushes stand only on wide flat ground.
  let col = 1;
  while (col < level.cols - 3) {
    const row = surfaceRow(level, col);
    let flat = row > 0;
    for (let c = col - 1; c <= col + 3 && flat; c++) flat = surfaceRow(level, c) === row;
    if (flat && Math.abs(col * TILE - level.exit.x) > 70) {
      const x = col * TILE + 16;
      const y = row * TILE + 2;
      if (rnd() < 0.5) {
        tree(ctx, x, y, theme, rnd);
        col += 6 + Math.floor(rnd() * 4);
      } else {
        bush(ctx, x, y, theme, rnd);
        col += 4 + Math.floor(rnd() * 3);
      }
    } else col++;
  }
}

function surfaceRow(level, col) {
  if (col < 0 || col >= level.cols) return -1;
  for (let row = 0; row < ROWS; row++) if (level.at(col, row) === GROUND) return row;
  return -1;
}

function foliage(ctx, blobs, colors, rnd) {
  // Paint each shade of every blob in turn, shifted towards the light.
  colors.forEach((color, i) => {
    for (const [x, y, r] of blobs) {
      if (r - i * 3 > 1) disc(ctx, x - i * 1.5, y - i * 2.2, r - i * 3, color);
    }
  });
  for (const [x, y, r] of blobs) {
    for (let k = 0; k < r; k++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * r * 0.85;
      ctx.fillStyle = colors[Math.floor(rnd() * 3)];
      ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 2, 1);
    }
  }
}

function tree(ctx, x, y, theme, rnd) {
  const h = 42 + Math.floor(rnd() * 26);
  ctx.fillStyle = theme.bark;
  ctx.fillRect(x - 4, y - h, 8, h);
  ctx.fillRect(x - 6, y - 4, 12, 4);
  ctx.fillRect(x - 12, y - h + 12, 9, 3);
  ctx.fillStyle = theme.barkLight;
  ctx.fillRect(x - 3, y - h, 2, h - 3);
  for (let i = 0; i < 5; i++) ctx.fillRect(x + 1, y - 8 - i * 9, 1, 4);
  const top = y - h;
  foliage(ctx, [
    [x - 17, top + 4, 12], [x + 17, top + 3, 13], [x, top + 3, 13],
    [x - 9, top - 10, 14], [x + 10, top - 11, 13], [x, top - 20, 11],
  ], theme.leaf, rnd);
}

function bush(ctx, x, y, theme, rnd) {
  foliage(ctx, [[x - 9, y - 3, 7], [x + 9, y - 3, 7], [x, y - 7, 10]], theme.leaf, rnd);
  ctx.clearRect(x - 24, y, 48, 14);
}
