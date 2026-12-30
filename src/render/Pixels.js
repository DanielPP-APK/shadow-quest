/** Small helpers for drawing crisp pixel art (canvas paths are anti-aliased). */
export function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function disc(ctx, cx, cy, r, color) {
  r = Math.round(r);
  cy = Math.round(cy);
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y + r * 0.6));
    ctx.fillRect(Math.round(cx - half), cy + y, half * 2 + 1, 1);
  }
}

/** Repeatable random numbers, so scenery looks the same on every visit. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draws a pixel map: each letter is a colour of the palette. */
export function paint(rows, colors) {
  const c = makeCanvas(rows[0].length, rows.length);
  const ctx = c.getContext('2d');
  const image = ctx.createImageData(c.width, c.height);
  const dots = new DataView(image.data.buffer);
  // Writing the pixels in one go is far quicker than a fillRect for each.
  const values = {};
  for (const [letter, hex] of Object.entries(colors)) values[letter] = ((parseInt(hex.slice(1), 16) << 8) | 255) >>> 0;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (values[row[x]]) dots.setUint32((y * c.width + x) * 4, values[row[x]]);
  });
  ctx.putImageData(image, 0, 0);
  return c;
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** Draws a stored picture: [width, 'colours', rows, more frames]. Rows are joined with '/' and may stop early. */
export function picture([width, colors, ...frames], frame = 0) {
  return paint(frames[frame].split('/').map((r) => r.padEnd(width, '.')), Object.fromEntries(colors.split(' ').map((c, i) => [LETTERS[i], `#${c}`])));
}

/** An object (or list) whose parts are made when first used. `plain` holds parts that are ready. */
export function lazy(makers, plain = {}) {
  const made = { ...plain };
  for (const [key, make] of Object.entries(makers)) {
    Object.defineProperty(made, key, {
      configurable: true,
      get() {
        const value = make();
        Object.defineProperty(made, key, { value });
        return value;
      },
    });
  }
  return made;
}

/** A colour between two others; share 0 gives the first one. */
export function mix(from, to, share) {
  const part = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(from, i) + (part(to, i) - part(from, i)) * share).toString(16).padStart(2, '0')).join('')}`;
}
