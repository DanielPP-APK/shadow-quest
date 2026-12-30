import { TILE } from '../core/Physics.js';

export const ROWS = 18;
export const EMPTY = 0;
export const GROUND = 1;
export const BLOCK = 2;
export const ONE_WAY = 3;
export const SPIKE = 4;
export const TRAP = 5;

const TILE_CHARS = { '#': GROUND, B: BLOCK, '=': ONE_WAY, '^': SPIKE, T: TRAP };
const TRAP_PERIOD = 2.4;

/**
 * Levels are written as a row of ASCII chunks, aligned to the bottom.
 * The last line of a chunk sets its width; shorter lines are padded.
 *
 *   #  ground        =  one-way platform   ^  spikes        T  timed spikes
 *   B  stone block   %  crumbling platform o  coin          C  checkpoint
 *   P  player start  E  exit portal        s  slime         h  shade
 *
 * Moving platforms are listed per chunk, in tiles relative to that chunk.
 */
export class Level {
  constructor(data) {
    this.name = data.name;
    this.theme = data.theme;
    this.rows = ROWS;
    this.start = null;
    this.exit = null;
    this.coins = [];
    this.enemies = [];
    this.checkpoints = [];
    this.movers = [];
    this.crumbles = [];
    this.houses = data.houses ?? []; // [column, roof colour]
    this.throne = data.throne; // its column, in a castle

    const chunks = data.chunks.map((chunk) => {
      const lines = chunk.map.split('\n').map((l) => l.trim()).filter(Boolean);
      return { lines, width: lines[lines.length - 1].length, movers: chunk.movers ?? [] };
    });
    this.cols = chunks.reduce((sum, c) => sum + c.width, 0);
    this.width = this.cols * TILE;
    this.height = ROWS * TILE;
    this.tiles = new Uint8Array(this.cols * ROWS);
    this.trapPhase = new Float32Array(this.cols);

    let offset = 0;
    for (const chunk of chunks) {
      const top = ROWS - chunk.lines.length;
      if (top < 0) throw new Error(`${this.name}: chunk is taller than ${ROWS} rows`);
      chunk.lines.forEach((line, i) => {
        if (line.length > chunk.width) throw new Error(`${this.name}: line wider than chunk: ${line}`);
        for (let c = 0; c < line.length; c++) this.readChar(line[c], offset + c, top + i, line[c - 1]);
      });
      for (const m of chunk.movers) {
        this.movers.push({
          x: (offset + m.x) * TILE,
          y: (top + m.y) * TILE,
          w: m.w * TILE,
          rangeX: (m.dx ?? 0) * TILE,
          rangeY: (m.dy ?? 0) * TILE,
          period: m.period,
        });
      }
      offset += chunk.width;
    }
    if (!this.start || !this.exit) throw new Error(`${this.name}: needs both P and E`);

    // Neighbouring trap tiles fire together; separate groups are staggered.
    let phase = 0;
    for (let col = 0; col < this.cols; col++) {
      const here = this.columnHasTrap(col);
      if (here && !this.columnHasTrap(col - 1)) phase = (phase + 0.85) % TRAP_PERIOD;
      this.trapPhase[col] = phase;
    }
  }

  readChar(char, col, row, prev) {
    const x = col * TILE;
    const y = row * TILE;
    if (TILE_CHARS[char]) this.tiles[row * this.cols + col] = TILE_CHARS[char];
    else if (char === 'o') this.coins.push({ x: x + 3, y: y + 3 });
    else if (char === 's') this.enemies.push({ kind: 'slime', x: x + 2, y: y + 6 });
    else if (char === 'h') this.enemies.push({ kind: 'shade', x: x + 2, y: y + 6 });
    else if (char === 'C') this.checkpoints.push({ x, y, w: TILE, h: TILE });
    else if (char === 'P') this.start = { x: x + 3, y };
    else if (char === 'E') this.exit = { x: x + 3, y: y - 12, w: 10, h: 28 };
    else if (char === '%') {
      if (prev === '%') this.crumbles[this.crumbles.length - 1].w += TILE;
      else this.crumbles.push({ x, y, w: TILE });
    } else if (char !== '.') throw new Error(`${this.name}: unknown tile "${char}"`);
  }

  columnHasTrap(col) {
    if (col < 0) return false;
    for (let row = 0; row < ROWS; row++) if (this.at(col, row) === TRAP) return true;
    return false;
  }

  at(col, row) {
    if (col < 0 || col >= this.cols || row < 0 || row >= ROWS) return EMPTY;
    return this.tiles[row * this.cols + col];
  }

  isSolid(col, row) {
    if (col < 0 || col >= this.cols) return true; // level edges are walls
    const t = this.at(col, row);
    return t === GROUND || t === BLOCK;
  }

  isOneWay(col, row) {
    return this.at(col, row) === ONE_WAY;
  }

  /** How far a timed spike sticks out, 0 to 1. A small peek warns the player first. */
  trapExtension(col, time) {
    const t = (time + this.trapPhase[col]) % TRAP_PERIOD;
    if (t < 1.1) return 0;
    if (t < 1.5) return 0.25;
    if (t < 1.58) return 0.25 + ((t - 1.5) / 0.08) * 0.75;
    if (t < 2.28) return 1;
    return 1 - (t - 2.28) / 0.12;
  }
}
