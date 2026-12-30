// Draws sound into arrays of samples. No browser parts here, so it runs in a worker and in the tests.
export const RATE = 24000;

/** Repeatable random numbers from 0 to 1. */
export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value that changes over time: a number, or points [share of the length, value], read from left to right. */
function curve(points, length) {
  if (typeof points === 'number') return () => points;
  let i = 0;
  return (t) => {
    const x = t / length;
    while (i < points.length - 2 && x > points[i + 1][0]) i++;
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const k = x <= x0 ? 0 : x >= x1 ? 1 : (x - x0) / (x1 - x0);
    return y0 + (y1 - y0) * k;
  };
}

/** A quick start and a natural fade, for curves of volume. */
export const hit = (peak = 1, attack = 0.01) => [[0, 0], [attack, peak], [0.15, peak * 0.5], [0.4, peak * 0.16], [1, 0]];
export const swell = (peak = 1, top = 0.4) => [[0, 0], [top * 0.5, peak * 0.6], [top, peak], [(1 + top) / 2, peak * 0.5], [1, 0]];

/** Lets one band of frequencies through. */
class Filter {
  constructor(type) {
    this.type = type;
    this.a = 0;
    this.b = 0;
  }

  set(freq, q) {
    const g = Math.tan((Math.PI * Math.min(freq, RATE * 0.46)) / RATE);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }

  run(x) {
    const v3 = x - this.b;
    const v1 = this.a1 * this.a + this.a2 * v3;
    const v2 = this.b + this.a2 * this.a + this.a3 * v3;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    return this.type === 'low' ? v2 : this.type === 'band' ? v1 * this.k : x - this.k * v1 - v2;
  }
}

export class Clip {
  constructor(seconds, seed) {
    this.data = new Float32Array(Math.ceil(seconds * RATE));
    this.rnd = dice(seed);
  }

  /** Calls draw(time, i) for each sample of a layer and adds what it returns. */
  layer(at, length, draw) {
    const start = Math.round(at * RATE);
    const end = Math.min(this.data.length, start + Math.round(length * RATE));
    for (let i = start; i < end; i++) this.data[i] += draw((i - start) / RATE, i - start);
    return this;
  }

  /** Filtered noise: air, cloth, gravel, fire. grain makes it crackle: the chance of a pop at each sample. */
  noise({ at = 0, len, gain, type = 'band', f, q = 0.8, grain = 0 }) {
    const { rnd } = this;
    const filter = new Filter(type);
    const [vol, freq] = [curve(gain, len), curve(f, len)];
    return this.layer(at, len, (t, i) => {
      if (i % 16 === 0) filter.set(freq(t), q);
      const x = grain ? (rnd() < grain ? (rnd() * 2 - 1) * 9 : 0) : rnd() * 2 - 1;
      return filter.run(x) * vol(t);
    });
  }

  /** A plain tone. bend is [speed, depth] of a wobble, fm [ratio, amount] makes it metallic. */
  tone({ at = 0, len, gain, f, wave = 'sine', bend, fm }) {
    const [vol, freq] = [curve(gain, len), curve(f, len)];
    let phase = 0;
    let other = 0;
    return this.layer(at, len, (t) => {
      const hz = freq(t) * (bend ? 1 + Math.sin(t * bend[0] * 6.2832) * bend[1] : 1);
      phase += hz / RATE;
      phase -= Math.floor(phase);
      let p = phase;
      if (fm) {
        other += (hz * fm[0]) / RATE;
        p += Math.sin(other * 6.2832) * fm[1];
      }
      const y = wave === 'sine' ? Math.sin(p * 6.2832) : wave === 'saw' ? p * 2 - 1 : 1 - 4 * Math.abs(p - 0.5);
      return y * vol(t);
    });
  }

  /** Something struck: steel, bone, stone or a bell. ring is how long the lowest part sounds. */
  struck({ at = 0, f, parts, ring, gain = 1, dull = 1 }) {
    parts.forEach((ratio, n) => {
      const hz = f * ratio * (1 + (this.rnd() - 0.5) * 0.02);
      if (hz > RATE * 0.45) return;
      const length = ring / (1 + n * dull);
      const w = (hz * 6.2832) / RATE;
      const fade = Math.exp(-5.5 / (length * RATE));
      const turn = 2 * Math.cos(w) * fade;
      let y1 = 0;
      let y2 = -Math.sin(w) * gain * (0.6 + this.rnd() * 0.4) / (1 + n * 0.45) / fade;
      this.layer(at, length * 1.15, () => {
        const y = turn * y1 - fade * fade * y2;
        y2 = y1;
        y1 = y;
        return y;
      });
    });
    return this;
  }

  /**
   * A throat. f is the pitch, mouth a list of [frequency, sharpness, volume], where the frequency may move.
   * rough is [speed, depth] of the rattle in a growl, breath the share of air, split adds a second, lower throat.
   */
  throat({ at = 0, len, gain, f, mouth, rough = [30, 0.5], breath = 0.2, split = 0, drive = 2, shake = 0.03 }) {
    const { rnd } = this;
    const [vol, freq] = [curve(gain, len), curve(f, len)];
    const forms = mouth.map(([hz, q, v]) => ({ at: curve(hz, len), q, v, filter: new Filter('band') }));
    let phase = 0;
    let low = 0;
    let drift = 0;
    let beat = 0;
    return this.layer(at, len, (t, i) => {
      if (i % 16 === 0) {
        drift += (rnd() - 0.5) * shake - drift * 0.06;
        for (const m of forms) m.filter.set(m.at(t), m.q);
      }
      const hz = freq(t) * (1 + drift);
      phase += hz / RATE;
      if (phase >= 1) phase -= 1;
      low += (hz * 0.502) / RATE;
      if (low >= 1) low -= 1;
      beat += (rough[0] * (1 + drift * 3)) / RATE;
      const rattle = 1 - rough[1] * (0.5 + 0.5 * Math.sin(beat * 6.2832));
      // A pulse that opens slowly and shuts at once, like vocal cords.
      const cords = phase * phase * 3 - 1 + (split ? (low * low * 3 - 1) * split : 0);
      const x = (cords * (1 - breath) + (rnd() * 2 - 1) * breath * 2) * rattle;
      let y = x * 0.08;
      for (const m of forms) y += m.filter.run(x) * m.v;
      return Math.tanh(y * drive) * vol(t);
    });
  }

  /** A plucked string. */
  pluck({ at = 0, f, len, gain = 1, dark = 0.5 }) {
    const size = Math.round(RATE / f);
    const string = Float32Array.from({ length: size }, () => this.rnd() * 2 - 1);
    for (let k = 0; k < 3; k++) for (let i = 1; i < size; i++) string[i] = string[i] * (1 - dark) + string[i - 1] * dark;
    let i = 0;
    return this.layer(at, len, (t) => {
      const y = string[i];
      const next = i + 1 === size ? 0 : i + 1;
      string[i] = (y * 0.5 + string[next] * 0.5) * 0.9975;
      i = next;
      return y * gain * Math.min(1, (len - t) * 8);
    });
  }

  /** The room around the sound, mixed in once so the game needs no echo while it plays. */
  room({ wet = 0.3, time = 1, dark = 0.4 }) {
    const { data } = this;
    const out = new Float32Array(data.length);
    for (const ms of [29.7, 37.1, 41.1, 43.7]) {
      const size = Math.round((ms / 1000) * RATE);
      const line = new Float32Array(size);
      const keep = 0.001 ** (ms / 1000 / time);
      let low = 0;
      for (let i = 0, p = 0; i < data.length; i++) {
        const y = line[p];
        low = y * (1 - dark) + low * dark;
        line[p] = data[i] + low * keep;
        out[i] += y * 0.3;
        if (++p === size) p = 0;
      }
    }
    for (const ms of [5, 1.7]) {
      const size = Math.round((ms / 1000) * RATE);
      const line = new Float32Array(size);
      for (let i = 0, p = 0; i < out.length; i++) {
        const y = line[p] - out[i] * 0.7;
        line[p] = out[i] + y * 0.7;
        out[i] = y;
        if (++p === size) p = 0;
      }
    }
    for (let i = 0; i < data.length; i++) data[i] += out[i] * wet;
    return this;
  }

  /** Overlaps the end with the start, so a loop has no seam. */
  loop(seconds) {
    const n = Math.round(seconds * RATE);
    const size = this.data.length - n;
    const out = this.data.slice(0, size);
    for (let i = 0; i < n; i++) {
      const k = i / n;
      out[i] = this.data[i] * Math.sqrt(k) + this.data[size + i] * Math.sqrt(1 - k);
    }
    this.data = out;
    this.looped = true;
    return this;
  }

  /** Sets how loud the sound is (level, in decibels), and takes out rumble no speaker can play. */
  done(level) {
    const { data } = this;
    let x1 = 0;
    let y1 = 0;
    for (let i = 0; i < data.length; i++) {
      const x = data[i];
      y1 = x - x1 + 0.992 * y1;
      x1 = x;
      data[i] = y1;
    }
    let peak = 0;
    for (const y of data) peak = Math.max(peak, Math.abs(y));
    const scale = Math.min(10 ** ((level - loudness(data)) / 20), 0.9 / (peak || 1));
    for (let i = 0; i < data.length; i++) data[i] *= scale;
    if (this.looped) return data;
    let end = data.length;
    while (end > RATE * 0.03 && Math.abs(data[end - 1]) < 0.0004) end--;
    const out = data.slice(0, end);
    const fade = Math.min(end, Math.round(RATE * 0.012));
    for (let i = 0; i < fade; i++) out[end - 1 - i] *= i / fade;
    return out;
  }
}

/** Decibels of the loudest tenth of a second. Deep tones count less, as they do for the ear. */
export function loudness(data) {
  const size = Math.round(RATE * 0.05);
  let top = 1e-12;
  let sum = 0;
  let low = 0;
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    low += (data[i] - low) * 0.05;
    sum += (data[i] - low * 0.75) ** 2;
    if ((i + 1) % size === 0 || i === data.length - 1) {
      top = Math.max(top, (sum + last) / (size * 2));
      last = sum;
      sum = 0;
    }
  }
  return 10 * Math.log10(top);
}
