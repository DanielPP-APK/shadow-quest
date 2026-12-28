export const TILE = 16;
const EPS = 0.001;

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Move a body horizontally against solid tiles. Returns the side hit: -1, 0 or 1. */
export function moveX(body, dx, level) {
  if (dx === 0) return 0;
  body.x += dx;
  const top = Math.floor(body.y / TILE);
  const bottom = Math.floor((body.y + body.h - EPS) / TILE);
  const col = dx > 0
    ? Math.floor((body.x + body.w - EPS) / TILE)
    : Math.floor(body.x / TILE);
  for (let row = top; row <= bottom; row++) {
    if (level.isSolid(col, row)) {
      body.x = dx > 0 ? col * TILE - body.w : (col + 1) * TILE;
      return dx > 0 ? 1 : -1;
    }
  }
  return 0;
}

/**
 * Move a body vertically. Only the tiles in the one row the body is entering
 * are examined, so the cost does not depend on level size.
 * Sets body.grounded and body.platform (index into `platforms`, or -1).
 * Returns true when a ceiling was hit.
 */
export function moveY(body, dy, level, platforms) {
  const prevBottom = body.y + body.h;
  body.y += dy;
  body.grounded = false;
  body.platform = -1;
  const left = Math.floor(body.x / TILE);
  const right = Math.floor((body.x + body.w - EPS) / TILE);

  if (dy < 0) {
    const row = Math.floor(body.y / TILE);
    for (let col = left; col <= right; col++) {
      if (level.isSolid(col, row)) {
        body.y = (row + 1) * TILE;
        return true;
      }
    }
    return false;
  }

  if (platforms) {
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (!p.active || body.x >= p.x + p.w || body.x + body.w <= p.x) continue;
      // Compare with where the platform was, so a rising one cannot be tunnelled.
      const surface = Math.max(p.y, p.y - p.dy);
      if (prevBottom <= surface + 0.01 && body.y + body.h >= p.y) {
        body.y = p.y - body.h;
        body.grounded = true;
        body.platform = i;
        return false;
      }
    }
  }

  const row = Math.floor((body.y + body.h - EPS) / TILE);
  for (let col = left; col <= right; col++) {
    if (level.isSolid(col, row) || (level.isOneWay(col, row) && prevBottom <= row * TILE + EPS)) {
      body.y = row * TILE - body.h;
      body.grounded = true;
      return false;
    }
  }
  return false;
}
