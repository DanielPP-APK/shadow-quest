// The music, written as chords and layers and played on the instruments in Sounds.js. A piece is eight bars long
// and is played several times over with different layers, so it takes a few minutes to come round again.
//
// Layers: pad (the whole chord), bass (its root), arp (its notes in a pattern), tune (written out), beat (a drum).
// Patterns have one character for each eighth note; '.' rests. on: in which rounds the layer plays.
import { NOTES } from './Sounds.js';

const TRACKS = {
  title: {
    bpm: 66, rounds: 4, chords: 'Dm Bb Gm A Dm F Eb A',
    layers: [
      { i: 'organ', kind: 'bass', pat: 'x.......', v: 0.7 }, { i: 'choir', kind: 'pad', v: 0.5, on: [1, 2, 3] },
      { i: 'bell', kind: 'arp', pat: '2...1...', v: 0.5, on: [0, 2] },
      { i: 'strings', kind: 'tune', v: 0.6, on: [2, 3], notes: 'D4 . . . F4 . E4 .  D4 . . . . . . .  Bb3 . . . D4 . C#4 .  A3 . . . . . . .  D4 . . . A4 . G4 .  F4 . . . C4 . . .  Eb4 . . . D4 . C4 .  C#4 . . . . . . .' },
      { i: 'drum', kind: 'beat', pat: 'x.......', v: 0.45, on: [2, 3] },
    ],
  },
  town: {
    bpm: 76, rounds: 4, chords: 'Am F C G Am Dm E Am',
    layers: [
      { i: 'lute', kind: 'arp', pat: '0.1.2.1.', v: 0.7 }, { i: 'strings', kind: 'bass', pat: 'x.......', v: 0.45, on: [1, 2, 3] },
      { i: 'lute', kind: 'tune', v: 0.9, on: [1, 3], notes: 'A4 . . C5 B4 . A4 .  C5 . . A4 F4 . . .  G4 . . E4 G4 . C5 .  B4 . . . G4 . . .  A4 . . C5 E5 . D5 .  F5 . D5 . A4 . . .  G#4 . . B4 E4 . . .  A4 . . . . . . .' },
      { i: 'choir', kind: 'pad', v: 0.28, on: [2, 3] },
    ],
  },
  forest: {
    bpm: 72, rounds: 4, chords: 'Em C Am B Em G Am B',
    layers: [
      { i: 'strings', kind: 'bass', pat: 'x.......', v: 0.6 }, { i: 'lute', kind: 'arp', pat: '0..2..1.', v: 0.55, on: [0, 1, 3] },
      { i: 'strings', kind: 'pad', v: 0.26, on: [1, 2] }, { i: 'bell', kind: 'arp', pat: '....2...', v: 0.35, on: [2] },
      { i: 'lute', kind: 'tune', v: 0.7, on: [1, 3], notes: 'E4 . . . G4 . F#4 .  E4 . . . C4 . . .  A4 . . G4 E4 . . .  D#4 . . . B3 . . .  E4 . . . B4 . A4 .  G4 . . . D4 . . .  C5 . B4 . A4 . F#4 .  B4 . . . . . . .' },
      { i: 'tom', kind: 'beat', pat: 'x..x....', v: 0.45, on: [3] },
    ],
  },
  dusk: {
    bpm: 62, rounds: 4, chords: 'Bm G Em F# Bm C G F#',
    layers: [
      { i: 'strings', kind: 'bass', pat: 'x.......', v: 0.65 }, { i: 'bell', kind: 'arp', pat: '2..1....', v: 0.45, on: [0, 2, 3] },
      { i: 'choir', kind: 'pad', v: 0.42, on: [1, 3] },
      { i: 'strings', kind: 'tune', v: 0.5, on: [2, 3], notes: 'F#4 . . . D4 . . .  B3 . . . D4 . . .  E4 . . . G4 . F#4 .  C#4 . . . . . . .  D4 . . . F#4 . . .  G4 . . . E4 . . .  D4 . . . B3 . . .  A#3 . . . . . . .' },
    ],
  },
  ember: {
    bpm: 84, rounds: 4, chords: 'Cm Db Cm Ab Fm Cm Db G',
    layers: [
      { i: 'bow', kind: 'bass', pat: 'x.xx..x.', v: 0.7 }, { i: 'drum', kind: 'beat', pat: 'x.....x.', v: 0.5, on: [1, 2, 3] },
      { i: 'strings', kind: 'pad', v: 0.3, on: [0, 2, 3] }, { i: 'horn', kind: 'bass', pat: 'x.......', v: 0.45, on: [2] },
      { i: 'strings', kind: 'tune', v: 0.5, on: [1, 3], notes: 'C4 . . . Eb4 . . .  F4 . . . Db4 . . .  Eb4 . . . G4 . . .  Ab4 . . . Eb4 . . .  F4 . . . Ab4 . G4 .  Eb4 . . . C4 . . .  Db4 . . . F4 . . .  B3 . . . . . . .' },
      { i: 'tom', kind: 'beat', pat: '..x.x..x', v: 0.4, on: [3] },
    ],
  },
  hall: {
    bpm: 58, rounds: 4, chords: 'Gm Eb Cm D Gm Bb Ab D',
    layers: [
      { i: 'organ', kind: 'pad', v: 0.5 }, { i: 'organ', kind: 'bass', pat: 'x.......', v: 0.65 },
      { i: 'choir', kind: 'pad', v: 0.36, on: [1, 3] }, { i: 'drum', kind: 'beat', pat: 'x...x...', v: 0.4, on: [2, 3] },
      { i: 'bell', kind: 'tune', v: 0.5, on: [0, 2, 3], notes: 'G4 . . . Bb4 . A4 .  G4 . . . Eb4 . . .  C5 . . . Bb4 . G4 .  F#4 . . . . . . .  D5 . . . C5 . Bb4 .  F4 . . . Bb4 . . .  C5 . . . Ab4 . . .  A4 . F#4 . D4 . . .' },
    ],
  },
  crystal: {
    bpm: 68, rounds: 4, chords: 'F#m D A E F#m Bm D C#',
    layers: [
      { i: 'bell', kind: 'arp', pat: '0.2.1..2', v: 0.42 }, { i: 'strings', kind: 'bass', pat: 'x.......', v: 0.5 },
      { i: 'choir', kind: 'pad', v: 0.36, on: [1, 2, 3] },
      { i: 'lute', kind: 'tune', v: 0.7, on: [2, 3], notes: 'C#5 . . . A4 . . .  F#4 . . . A4 . B4 .  C#5 . . . E5 . . .  B4 . . . . . . .  A4 . . . C#5 . . .  D5 . . . B4 . F#4 .  A4 . . . F#4 . . .  F4 . . . G#4 . . .' },
    ],
  },
  frost: {
    bpm: 60, rounds: 4, chords: 'Am Em F Dm Am C Bb E',
    layers: [
      { i: 'choir', kind: 'pad', v: 0.45 }, { i: 'strings', kind: 'bass', pat: 'x.......', v: 0.5, on: [1, 2, 3] },
      { i: 'bell', kind: 'tune', v: 0.5, on: [0, 2, 3], notes: 'E5 . . . C5 . . .  B4 . . . G4 . . .  A4 . . . C5 . . .  D5 . . . A4 . . .  E5 . . . . . D5 .  C5 . . . G4 . . .  F4 . . . Bb4 . . .  G#4 . . . . . . .' },
      { i: 'drum', kind: 'beat', pat: 'x.......', v: 0.4, on: [3] },
    ],
  },
  rift: {
    bpm: 54, rounds: 4, chords: 'Dm Eb Dm Ab Gm Eb Dm C#m',
    layers: [
      { i: 'organ', kind: 'bass', pat: 'x.......', v: 0.65 }, { i: 'choir', kind: 'pad', v: 0.5 },
      { i: 'drum', kind: 'beat', pat: 'x.x.....', v: 0.5, on: [1, 2, 3] }, { i: 'horn', kind: 'bass', pat: '....x...', v: 0.42, on: [2, 3] },
      { i: 'bell', kind: 'arp', pat: '..2....1', v: 0.38, on: [1, 3] },
      { i: 'strings', kind: 'tune', v: 0.5, on: [2], notes: 'D4 . . . . . Eb4 .  G4 . . . . . . .  F4 . . . D4 . . .  C4 . . . Eb4 . . .  D4 . . . Bb3 . . .  G3 . . . . . Bb3 .  A3 . . . D4 . . .  E4 . . . C#4 . . .' },
    ],
  },
  boss: {
    bpm: 126, rounds: 4, chords: 'Dm Dm Bb A Dm Eb Gm A',
    layers: [
      { i: 'bow', kind: 'bass', pat: 'x.xxx.xx', v: 0.85 }, { i: 'drum', kind: 'beat', pat: 'x..x..x.', v: 0.7 },
      { i: 'tom', kind: 'beat', pat: '..x..x.x', v: 0.55, on: [1, 2, 3] }, { i: 'choir', kind: 'pad', v: 0.5, on: [1, 3] },
      { i: 'horn', kind: 'tune', v: 0.7, on: [0, 2], notes: 'D3 . . . . . . .  F3 . . . . . . .  Bb3 . . . . . . .  A3 . . . . . . .  D3 . . . . . F3 .  G3 . . . . . . .  Bb3 . . . . . . .  C#4 . . . . . . .' },
      { i: 'strings', kind: 'tune', v: 0.5, on: [1, 2, 3], notes: 'D4 . F4 . A4 . F4 .  D4 . F4 . A4 . . .  D5 . . . Bb4 . F4 .  E4 . . . C#4 . . .  D4 . F4 . A4 . D5 .  Eb5 . . . Bb4 . G4 .  D5 . . . Bb4 . . .  A4 . . . C#5 . . .' },
    ],
  },
};
export const TRACK_NAMES = Object.keys(TRACKS);

const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitch = (letter, sign) => SEMITONE[letter] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);
const HOLD = { choir: 1.15, strings: 1.05, organ: 1.02, horn: 1 }; // the rest ring until they fade by themselves
/** Moves a note by octaves until it is at or just above the lowest one wanted. */
const above = (n, low) => low + ((((n - low) % 12) + 12) % 12);

const ready = {};

/**
 * A piece as { step, length, rounds }: step is an eighth note in seconds, length the number of steps in a round, and
 * rounds[r][s] the notes that start at a step, each [clip, playback rate, volume, seconds or 0 to ring out].
 */
export function score(name) {
  if (ready[name]) return ready[name];
  const { bpm, rounds, chords, layers } = TRACKS[name];
  const step = 30 / bpm;
  const bars = chords.split(' ').map((c) => {
    const [, letter, sign, minor] = /^([A-G])([#b]?)(m?)$/.exec(c);
    const root = pitch(letter, sign);
    return [root, root + (minor ? 3 : 4), root + 7];
  });
  const length = bars.length * 8;
  const out = Array.from({ length: rounds }, () => Array.from({ length }, () => []));
  for (const { i, kind, pat, v, notes, on } of layers) {
    const roots = NOTES[i];
    const put = (at, midi, volume, steps) => {
      const root = kind === 'beat' ? roots[0] : roots.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
      const note = [`i.${i}.${root}`, kind === 'beat' ? 1 : 2 ** ((midi - root) / 12), volume, HOLD[i] ? steps * step * HOLD[i] : 0];
      for (let r = 0; r < rounds; r++) if (!on || on.includes(r)) out[r][at].push(note);
    };
    if (kind === 'tune') {
      const list = notes.trim().split(/\s+/);
      list.forEach((n, at) => {
        if (n === '.') return;
        const [, letter, sign, octave] = /^([A-G])([#b]?)(\d)$/.exec(n);
        let end = at + 1;
        while (list[end] === '.' && end < at + 8) end++;
        put(at, pitch(letter, sign) + (Number(octave) + 1) * 12, v, end - at);
      });
      continue;
    }
    bars.forEach((chord, bar) => {
      if (kind === 'pad') for (const n of chord) put(bar * 8, above(n, 53), v * 0.6, 8);
      else [...pat].forEach((c, k) => {
        if (c === '.') return;
        if (kind === 'beat') put(bar * 8 + k, 0, v * (k ? 0.75 : 1), 1);
        else if (kind === 'bass') put(bar * 8 + k, above(chord[0], 33), v * (k ? 0.8 : 1), pat.indexOf('x', k + 1) < 0 ? 8 - k : 1);
        else put(bar * 8 + k, above(chord[Number(c)], i === 'bell' ? 65 : 55), v * (k ? 0.8 : 1), 2);
      });
    });
  }
  return (ready[name] = { step, length, rounds: out });
}

/** The instrument notes a piece needs. */
export const clipsOf = (name) => [...new Set(score(name).rounds.flat(2).map(([clip]) => clip))];
