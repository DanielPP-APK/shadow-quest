import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TRACK_NAMES, clipsOf, score } from '../src/audio/Music.js';
import { BODIES, PLACES, soundsOf } from '../src/audio/Places.js';
import { SOUND_NAMES, render, versions } from '../src/audio/Sounds.js';
import { RATE, loudness } from '../src/audio/Synth.js';
import { CLASSES } from '../src/mmo/data/classes.js';
import { Soundscape } from '../src/mmo/client/Soundscape.js';
import { MONSTERS } from '../src/mmo/data/monsters.js';
import { ZONES } from '../src/mmo/data/zones.js';

const level = (name, v = 0) => loudness(render(name, v));

test('every sound can be drawn, is clean and is never too loud', () => {
  for (const name of SOUND_NAMES) {
    for (let v = 0; v < versions(name); v++) {
      const data = render(name, v);
      let peak = 0;
      for (const y of data) peak = Math.max(peak, Math.abs(y));
      assert.ok(Number.isFinite(peak) && data.every(Number.isFinite), `${name} is broken`);
      assert.ok(peak > 0.005 && peak <= 0.91, `${name} peaks at ${peak}`);
      assert.ok(loudness(data) < -14, `${name} is too loud`);
      if (!name.startsWith('bed.')) assert.ok(Math.abs(data.at(-1)) < 0.001, `${name} ends with a click`);
    }
  }
});

test('sounds heard all the time have several versions, and they differ', () => {
  for (const name of SOUND_NAMES.filter((n) => /^(step|swing|hit|move)\./.test(n))) assert.ok(versions(name) >= 3, name);
  assert.notDeepEqual(render('step.earth', 0), render('step.earth', 1));
});

test('the mix is balanced: steps and air below blows, blows below bosses', () => {
  assert.ok(level('step.earth') < level('swing.blade') && level('swing.blade') < level('hit.flesh') && level('hit.flesh') < level('slam'));
  for (const { bed } of Object.values(PLACES)) assert.ok(level(bed) < -34, bed);
});

test('every place, monster and skill has its sounds', () => {
  for (const id of Object.keys(ZONES)) assert.ok(PLACES[id], id);
  for (const { ground, bed, far, music } of Object.values(PLACES)) {
    for (const name of [`step.${ground}`, bed, ...far]) assert.ok(versions(name), name);
    assert.ok(TRACK_NAMES.includes(music), music);
  }
  for (const kind of Object.keys(MONSTERS)) {
    assert.ok(BODIES[kind], kind);
    for (const name of soundsOf(kind)) assert.ok(versions(name), name);
  }
  for (const { skills } of Object.values(CLASSES)) for (const { id } of skills) assert.ok(id === 'slash' || versions(`skill.${id}`), id);
});

test('music is complete, in range and long before it repeats', () => {
  for (const name of TRACK_NAMES) {
    const { step, length, rounds } = score(name);
    assert.ok(step * length * rounds.length > 55, `${name} is short`);
    for (const [, rate, volume, seconds] of rounds.flat(2)) assert.ok(rate > 0.6 && rate < 1.7 && volume > 0 && seconds >= 0, `${name}: rate ${rate}`);
    for (const clip of clipsOf(name)) assert.ok(render(clip).length > RATE * 0.2, clip);
  }
});

test('listening to a monster never changes how it is drawn', () => {
  const played = [];
  const audio = { place(id) { this.where = PLACES[id]; }, play: (name) => played.push(name), playMusic() {} };
  const sounds = new Soundscape(audio);
  const mob = { id: 1, kind: 'slime', x: 0, y: 0, w: 12, h: 10, hp: 100, dir: 1, flash: 0 };
  const view = { me: { x: 0, w: 9, runTime: 0, hp: 100 }, players: new Map(), mobs: new Map([[1, mob]]) };
  sounds.enter({ id: 'greenwood', def: ZONES.greenwood }, view, 'warrior');
  for (let i = 0; i < 200; i++) {
    mob.x += 1;
    sounds.update(0.02);
  }
  assert.ok(played.includes('move.drag'));
  for (const key of ['gone', 'windup', 'slow']) assert.ok(!mob[key], key); // these make it dissolve, shake or freeze
  assert.equal(mob.flash, 0);
});
