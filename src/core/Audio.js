// Every sound is synthesised with Web Audio, so there are no files to license
// or load. Both tunes are original. One melody step is an eighth note; "." rests.
const TRACKS = {
  day: {
    bpm: 132,
    lead: `A4 . C5 . E5 . D5 C5   A4 . C5 . F5 . E5 C5   G4 . C5 . E5 . G5 E5   D5 . . B4 . G4 . .
           A4 . C5 . E5 . A5 G5   F5 . E5 . C5 . A4 .   B4 . D5 . G5 . F5 D5   E5 . C5 . A4 . . .
           . . E5 . . . D5 .   . . C5 . . . A4 .   . . G4 . C5 . D5 E5   D5 . . . . . . .
           . . E5 . . . G5 .   . . F5 . E5 . C5 .   B4 . C5 . D5 . B4 .   A4 . . . . . . .`,
    chords: 'A2m F2 C3 G2 A2m F2 G2 A2m A2m F2 C3 G2 A2m F2 G2 A2m',
  },
  dusk: {
    bpm: 112,
    lead: `E4 . . G4 B4 . A4 G4   E4 . . G4 C5 . B4 .   A4 . F#4 . D4 . F#4 A4   B4 . . . F#4 . . .
           E4 . . G4 B4 . D5 B4   C5 . . B4 G4 . E4 .   F#4 . A4 . D5 . C5 A4   B4 . . . . . . .
           E5 . D5 . B4 . G4 .   C5 . B4 . G4 . E4 .   D4 . F#4 . A4 . D5 .   B4 . . A4 F#4 . D4 .
           E4 . G4 . B4 . E5 .   C5 . . . A4 . . .   B4 . A4 . G4 . F#4 .   E4 . . . . . . .`,
    chords: 'E2m C3 D3 B2m E2m C3 D3 B2m E2m C3 D3 B2m E2m A2m B2m E2m',
  },
};

const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (name) => {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)/.exec(name);
  return SEMITONE[letter] + (sharp ? 1 : 0) + (Number(octave) + 1) * 12;
};
const hz = (note) => 440 * 2 ** ((note - 69) / 12);

function compile(track) {
  return {
    step: 60 / track.bpm / 2,
    lead: track.lead.trim().split(/\s+/).map((n) => (n === '.' ? 0 : hz(midi(n)))),
    chords: track.chords.split(' ').map((c) => {
      const root = midi(c);
      const third = c.endsWith('m') ? 3 : 4;
      return { bass: hz(root), arp: [12, 12 + third, 19, 12 + third].map((s) => hz(root + s)) };
    }),
  };
}

export class Audio {
  constructor({ music, sfx }) {
    this.musicOn = music;
    this.sfxOn = sfx;
    this.ctx = null;
    this.wanted = null; // track that should be playing
    this.track = null;
    this.timer = 0;
    this.compiled = {};
  }

  /** Browsers only allow sound after a user gesture; call this from one. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.32;
      this.musicBus.connect(limiter);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxOn ? 0.5 : 0;
      this.sfxBus.connect(limiter);
      const length = this.ctx.sampleRate / 2;
      this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      if (this.wanted) this.playMusic(this.wanted);
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume();
  }

  suspend() {
    this.ctx?.suspend();
  }

  resume() {
    this.ctx?.resume();
  }

  setSfx(on) {
    this.sfxOn = on;
    if (this.ctx) this.sfxBus.gain.value = on ? 0.5 : 0;
  }

  setMusic(on) {
    this.musicOn = on;
    if (on && this.wanted) this.playMusic(this.wanted);
    if (!on) this.haltSequencer();
  }

  duck(on) {
    if (this.ctx) this.musicBus.gain.setTargetAtTime(on ? 0.1 : 0.32, this.ctx.currentTime, 0.08);
  }

  playMusic(name) {
    const same = this.wanted === name && this.timer;
    this.wanted = name;
    if (!this.ctx || !this.musicOn || same) return;
    this.haltSequencer();
    this.track = this.compiled[name] ??= compile(TRACKS[name]);
    this.stepIndex = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.voices = this.ctx.createGain(); // lets us silence queued notes at once
    this.voices.connect(this.musicBus);
    this.timer = setInterval(() => this.schedule(), 60);
  }

  stopMusic() {
    this.wanted = null;
    this.haltSequencer();
  }

  haltSequencer() {
    clearInterval(this.timer);
    this.timer = 0;
    this.voices?.disconnect();
    this.voices = null;
  }

  /** Queue notes slightly ahead of time, so timing does not depend on frame rate. */
  schedule() {
    const { ctx, track } = this;
    if (ctx.state !== 'running') return;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.02;
    while (this.nextTime < ctx.currentTime + 0.2) {
      const i = this.stepIndex;
      const t = this.nextTime;
      const d = track.step;
      const beat = i % 8;
      const chord = track.chords[Math.floor(i / 8) % track.chords.length];
      const note = track.lead[i % track.lead.length];
      if (note) this.tone(this.voices, 'square', note, note, t, d * 1.7, 0.16);
      if (beat % 4 === 0 || beat === 3) this.tone(this.voices, 'triangle', chord.bass, chord.bass, t, d * 1.4, 0.5);
      this.tone(this.voices, 'triangle', chord.arp[beat % 4], chord.arp[beat % 4], t, d * 0.9, 0.17);
      if (beat % 2 === 0) this.hiss(this.voices, t, beat === 4 ? 0.09 : 0.03, beat === 4 ? 0.16 : 0.07, beat === 4 ? 1800 : 7000);
      this.stepIndex = (i + 1) % track.lead.length;
      this.nextTime += d;
    }
  }

  tone(bus, type, from, to, at, length, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }

  hiss(bus, at, length, volume, cutoff) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(filter).connect(gain).connect(bus);
    src.start(at, Math.random() * 0.2, length + 0.02);
  }

  /** Play a sound effect by event name; unknown names are silent. */
  play(name) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const bus = this.sfxBus;
    const tone = (type, from, to, delay, length, volume) =>
      this.tone(bus, type, from, to, t + delay, length, volume);
    const melody = (notes, gap, length, type = 'square') =>
      notes.forEach((n, i) => tone(type, hz(midi(n)), hz(midi(n)), i * gap, length, 0.3));
    switch (name) {
      case 'jump': tone('square', 210, 520, 0, 0.16, 0.22); break;
      case 'land': this.hiss(bus, t, 0.05, 0.12, 900); break;
      case 'coin':
        tone('square', 988, 988, 0, 0.07, 0.22);
        tone('square', 1319, 1319, 0.06, 0.24, 0.22);
        break;
      case 'stomp':
        tone('square', 420, 70, 0, 0.2, 0.35);
        this.hiss(bus, t, 0.09, 0.3, 700);
        break;
      case 'hurt':
        tone('sawtooth', 340, 90, 0, 0.3, 0.35);
        this.hiss(bus, t, 0.12, 0.25, 500);
        break;
      case 'swing': this.hiss(bus, t, 0.09, 0.16, 2600); break;
      case 'cast': tone('triangle', 720, 240, 0, 0.18, 0.28); break;
      case 'hit':
        tone('square', 260, 110, 0, 0.09, 0.2);
        this.hiss(bus, t, 0.05, 0.14, 1200);
        break;
      case 'heal': melody(['C5', 'G5'], 0.07, 0.25, 'triangle'); break;
      case 'level': melody(['C5', 'E5', 'G5', 'C6', 'E6'], 0.08, 0.35); break;
      case 'slam':
        tone('sawtooth', 120, 40, 0, 0.4, 0.4);
        this.hiss(bus, t, 0.3, 0.35, 200);
        break;
      case 'crumble': this.hiss(bus, t, 0.3, 0.22, 350); break;
      case 'checkpoint': melody(['E5', 'A5', 'C6'], 0.08, 0.25, 'triangle'); break;
      case 'respawn': tone('triangle', 260, 780, 0, 0.25, 0.3); break;
      case 'portal':
        tone('triangle', 200, 1400, 0, 0.85, 0.4);
        tone('square', 300, 2100, 0.1, 0.7, 0.1);
        break;
      case 'select': tone('square', 520, 780, 0, 0.08, 0.16); break;
      case 'clear': melody(['C5', 'E5', 'G5', 'C6'], 0.1, 0.3); break;
      case 'victory': melody(['G4', 'C5', 'E5', 'G5', 'E5', 'G5', 'C6'], 0.14, 0.4); break;
      case 'die':
      case 'gameover': melody(['E5', 'C5', 'A4', 'F4', 'E4'], 0.17, 0.35); break;
    }
  }
}
