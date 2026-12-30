import { clipsOf, score } from '../audio/Music.js';
import { PLACES } from '../audio/Places.js';
import { render, versions } from '../audio/Sounds.js';
import { RATE } from '../audio/Synth.js';

// Every sound is made by the game itself (see src/audio), so there are no files to license or download. A worker
// draws each one once; playing it is then only a copy, which is as light as sound gets in a browser.

const LEVEL = { music: 0.75, sfx: 1, bed: 0.9 };
const VOICES = 18; // sounds at the same time; half as many in low power
const REACH = 330; // how far away something can still be heard, in pixels
/** Seconds before the same sound may start again, so that a crowd does not turn into noise. */
const GAP = { hit: 0.05, swing: 0.06, step: 0.09, move: 0.24, coin: 0.05, hurt: 0.15, slam: 0.2, far: 1 };
const LOUD = new Set(['slam', 'bossdead', 'bossnear', 'die', 'level']); // the music makes room for these
/** Always at hand. All else is drawn when a place needs it. */
const ALWAYS = ['select', 'open', 'jump', 'land', 'swing.blade', 'hurt', 'coin', 'hit.flesh', 'stomp', 'portal', 'clink', 'drink', 'equip', 'crit', 'quest', 'level', 'die', 'respawn', 'heart', 'buff'];

export class Audio {
  constructor({ music, sfx }) {
    this.musicOn = music;
    this.sfxOn = sfx;
    this.low = false;
    this.ctx = null;
    this.wanted = null; // the track that should be playing
    this.where = null; // the place whose air should be heard
    this.ear = null; // { x } of the listener, for sounds that come from somewhere
    this.clips = new Map(); // name -> its versions, as AudioBuffers
    this.asked = new Set();
    this.queue = [];
    this.last = new Map(); // name -> [time, version] of the latest one
    this.playing = 0;
    this.away = false;
    this.need(ALWAYS);
  }

  // --- Drawing the sounds ---------------------------------------------------------

  /** Asks for sounds ahead of time. first: before the others that are waiting. */
  need(names, first = false) {
    const music = (name) => name.startsWith('i.');
    const jobs = [];
    for (const name of names) {
      if (this.asked.has(name) || !(music(name) ? this.musicOn : this.sfxOn)) continue;
      this.asked.add(name);
      for (let v = 0; v < (music(name) ? 1 : versions(name)); v++) jobs.push([name, v]);
    }
    if (first) this.queue.unshift(...jobs);
    else this.queue.push(...jobs);
    this.drawNext();
  }

  drawNext() {
    if (this.drawing || !this.queue.length) return;
    this.drawing = this.queue.shift();
    if (this.worker === undefined) {
      try {
        this.worker = new Worker(new URL('../audio/worker.js', import.meta.url), { type: 'module' });
        this.worker.onmessage = ({ data }) => this.drawn(...data);
        this.worker.onerror = () => this.withoutWorker();
      } catch {
        this.worker = null;
      }
    }
    if (this.worker) this.worker.postMessage(this.drawing);
    else this.withoutWorker();
  }

  /** Some browsers block workers: then draw here, one sound at a time with pauses between. */
  withoutWorker() {
    this.worker = null;
    const [name, version] = this.drawing;
    setTimeout(() => this.drawn(name, version, render(name, version)), 60);
  }

  drawn(name, version, samples) {
    this.drawing = null;
    // A place that was left in the meantime no longer needs it.
    if (this.asked.has(name)) {
      const clip = new AudioBuffer({ length: samples.length, numberOfChannels: 1, sampleRate: RATE });
      clip.copyToChannel(samples, 0);
      if (!this.clips.has(name)) this.clips.set(name, []);
      this.clips.get(name)[version] = clip;
      if (name === this.where?.bed) this.playBed();
    }
    this.drawNext();
  }

  /** Forgets everything but these, to save memory. */
  keepOnly(names) {
    const keep = new Set([...ALWAYS, ...names]);
    for (const name of this.asked) {
      if (keep.has(name)) continue;
      this.asked.delete(name);
      this.clips.delete(name);
    }
    this.queue = this.queue.filter(([name]) => keep.has(name));
  }

  // --- The mixer --------------------------------------------------------------------

  /** Browsers only allow sound after a user gesture; call this from one. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      // Catches the peaks when much happens at once, so nothing is ever harsh.
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.18;
      const out = this.ctx.createGain();
      out.gain.value = 0.85;
      limiter.connect(out).connect(this.ctx.destination);
      const bus = (level, into = limiter) => {
        const gain = this.ctx.createGain();
        gain.gain.value = level;
        gain.connect(into);
        return gain;
      };
      this.musicBus = bus(this.ducked ? LEVEL.music * 0.4 : LEVEL.music);
      this.dipBus = bus(1, this.musicBus);
      this.sfxBus = bus(this.sfxOn ? LEVEL.sfx : 0);
      this.bedBus = bus(LEVEL.bed, this.sfxBus);
      if (this.wanted) this.playMusic(this.wanted);
      this.playBed();
    }
    this.wake();
  }

  /** Runs the sound card only while there is something to hear. */
  wake() {
    if (!this.ctx) return;
    const run = !this.away && !document.hidden && (this.musicOn || this.sfxOn);
    if (run && this.ctx.state !== 'running') this.ctx.resume();
    else if (!run && this.ctx.state === 'running') this.ctx.suspend();
  }

  suspend() {
    this.away = true;
    this.wake();
  }

  resume() {
    this.away = false;
    this.wake();
  }

  setSfx(on) {
    this.sfxOn = on;
    if (this.ctx) this.sfxBus.gain.setTargetAtTime(on ? LEVEL.sfx : 0, this.ctx.currentTime, 0.02);
    if (on) {
      this.need(ALWAYS);
      if (this.where) this.need(this.around);
    }
    this.playBed();
    this.wake();
  }

  setMusic(on) {
    this.musicOn = on;
    if (on && this.wanted) this.playMusic(this.wanted);
    if (!on) this.haltSequencer();
    this.wake();
  }

  duck(on) {
    this.ducked = on;
    if (this.ctx) this.musicBus.gain.setTargetAtTime(on ? LEVEL.music * 0.4 : LEVEL.music, this.ctx.currentTime, 0.12);
  }

  // --- Places -----------------------------------------------------------------------

  /** Moves to a place of Places.js: its air and its music. extra: other sounds to have ready there. */
  place(id, extra = []) {
    const place = PLACES[id];
    this.where = place;
    this.around = [`step.${place.ground}`, ...extra, place.bed, ...place.far];
    const songs = [place.music, ...(extra.includes('bossnear') ? ['boss'] : [])];
    this.keepOnly([...this.around, ...songs.flatMap(clipsOf)]);
    this.need(clipsOf(place.music));
    this.need(this.around);
    if (songs[1]) this.need(clipsOf('boss'));
    this.playBed();
    this.playMusic(place.music);
  }

  playBed() {
    if (!this.ctx) return;
    const name = this.sfxOn ? this.where?.bed : null;
    if (this.bed?.name === name) return;
    const clip = this.clips.get(name)?.[0];
    if (name && !clip) return; // comes back here once it is drawn
    const t = this.ctx.currentTime;
    if (this.bed) {
      this.bed.gain.gain.setTargetAtTime(0, t, 0.7);
      this.bed.source.stop(t + 4);
      this.bed = null;
    }
    if (!clip) return;
    const source = this.ctx.createBufferSource();
    source.buffer = clip;
    source.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, t, 0.9);
    source.connect(gain).connect(this.bedBus);
    source.start(t, Math.random() * clip.duration);
    this.bed = { name, source, gain };
  }

  // --- Sounds -----------------------------------------------------------------------

  /**
   * Plays a sound; unknown names are silent. x: where it comes from, else it is close by. gain: how loud, up to 1.
   * No two in a row are quite the same: another version, a slightly different pitch and strength.
   */
  play(name, { x, gain = 1 } = {}) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running' || !versions(name)) return false;
    const t = this.ctx.currentTime;
    const group = name.split('.')[0];
    const [before, used] = this.last.get(name) ?? [-9, -1];
    if (t - before < (GAP[group] ?? 0.04)) return false;
    let pan = 0;
    if (x !== undefined && this.ear) {
      const away = (x - this.ear.x) / REACH;
      if (Math.abs(away) >= 1) return false;
      gain *= (1 - Math.abs(away)) ** 1.5;
      pan = away * 0.8;
    }
    const most = this.low ? VOICES / 2 : VOICES;
    // Quiet things give way first when much is going on.
    if (gain < 0.02 || this.playing >= (gain < 0.4 ? most * 0.6 : most)) return false;
    const list = (this.clips.get(name) ?? []).filter(Boolean);
    if (!list.length) {
      this.need([name], true); // too late for this time, there for the next
      return false;
    }
    let version = Math.floor(Math.random() * list.length);
    if (version === used && list.length > 1) version = (version + 1) % list.length;
    this.last.set(name, [t, version]);
    const source = this.ctx.createBufferSource();
    source.buffer = list[version];
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    const volume = this.ctx.createGain();
    volume.gain.value = gain * (0.86 + Math.random() * 0.14);
    source.connect(volume);
    let end = volume;
    if (Math.abs(pan) > 0.05 && !this.low && this.ctx.createStereoPanner) {
      end = this.ctx.createStereoPanner();
      end.pan.value = pan;
      volume.connect(end);
    }
    end.connect(this.sfxBus);
    this.playing++;
    source.onended = () => {
      this.playing--;
      end.disconnect();
    };
    source.start();
    if (LOUD.has(name)) {
      const dip = this.dipBus.gain;
      dip.cancelScheduledValues(t);
      dip.setTargetAtTime(0.45, t, 0.05);
      dip.setTargetAtTime(1, t + Math.min(2, list[version].duration * 0.6), 0.5);
    }
    return true;
  }

  // --- Music ------------------------------------------------------------------------

  playMusic(name) {
    const same = this.wanted === name && this.timer;
    this.wanted = name;
    if (this.musicOn) this.need(clipsOf(name));
    if (!this.ctx || !this.musicOn || same) return;
    this.haltSequencer(1.2);
    this.track = score(name);
    this.at = 0;
    this.round = 0;
    this.nextTime = 0;
    this.voices = this.ctx.createGain(); // lets one piece fade out under the next
    this.voices.connect(this.dipBus);
    this.timer = setInterval(() => this.schedule(), 120);
  }

  stopMusic() {
    this.wanted = null;
    this.haltSequencer(0.5);
  }

  haltSequencer(fade = 0.1) {
    clearInterval(this.timer);
    this.timer = 0;
    const { voices } = this;
    this.voices = null;
    if (!voices) return;
    voices.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
    setTimeout(() => voices.disconnect(), fade * 1000 + 200);
  }

  /** Queues notes a little ahead of time, so the beat does not depend on the frame rate. */
  schedule() {
    const { ctx, track } = this;
    if (ctx.state !== 'running') return;
    if (!this.nextTime) {
      if (!clipsOf(this.wanted).every((clip) => this.clips.has(clip))) return; // still being drawn
      this.nextTime = ctx.currentTime + 0.4;
    }
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.4) {
      for (const note of track.rounds[this.round][this.at]) this.note(note, this.nextTime);
      this.nextTime += track.step;
      if (++this.at < track.length) continue;
      this.at = 0;
      this.round = (this.round + 1) % track.rounds.length;
    }
  }

  note([clip, rate, volume, length], at) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.clips.get(clip)[0];
    source.playbackRate.value = rate;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(this.voices);
    source.start(at);
    if (length) {
      gain.gain.setValueAtTime(volume, at + length);
      gain.gain.setTargetAtTime(0, at + length, 0.18);
      source.stop(at + length + 1.2);
    }
  }
}
