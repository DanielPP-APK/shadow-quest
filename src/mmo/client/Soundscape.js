import { BODIES, soundsOf } from '../../audio/Places.js';
import { CLASSES } from '../data/classes.js';
import { MONSTERS } from '../data/monsters.js';

const STEP = 0.29; // seconds between two footsteps
const METAL = /a[4-79]$/; // armor that clinks
const some = (from, to) => from + Math.random() * (to - from);

/** Listens to the world and decides what is heard: steps, monsters on the prowl, a boss close by, the hero's heart. */
export class Soundscape {
  constructor(audio) {
    this.audio = audio;
  }

  enter(map, view, cls) {
    this.view = view;
    this.map = map;
    const kinds = [...(map.def.mobs ?? []), ...(map.def.bosses ?? [])].map(([kind]) => kind);
    for (const [kind] of map.def.bosses ?? []) if (MONSTERS[kind].summons) kinds.push(MONSTERS[kind].summons);
    const boss = map.def.bosses ? ['bossnear', 'windup', 'slam', 'bossdead'] : [];
    const skills = CLASSES[cls].skills.map(({ id }) => (id === 'slash' ? 'swing.heavy' : `skill.${id}`));
    this.boss = null;
    this.callAt = some(1.5, 4);
    this.farAt = some(5, 12);
    this.heartAt = 0;
    this.time = 0;
    this.audio.place(map.id, [...new Set([...skills, ...(map.def.mobs?.length ? ['blast'] : []), ...kinds.flatMap(soundsOf), ...boss])]);
  }

  /** A weapon or a spell being used. */
  skill(skill, e, weapon, mine) {
    const at = { x: mine ? undefined : e.x, gain: mine ? 1 : 0.6 };
    if (skill.kind === 'melee') this.audio.play(Number(weapon?.at(-1)) >= 4 ? 'swing.heavy' : 'swing.blade', at);
    else this.audio.play(`skill.${skill.id}`, at);
    if (skill.splash) setTimeout(() => this.audio.play('blast', { x: e.tx }), Math.abs(e.tx - e.x) / 0.62);
  }

  hit(m, crit) {
    const x = m.x + m.w / 2;
    this.audio.play(`hit.${BODIES[m.kind].body}`, { x });
    if (crit) this.audio.play('crit', { x, gain: 0.8 });
    // It does not cry out at every blow.
    if (this.time > (m.cryAt ?? 0)) {
      m.cryAt = this.time + some(0.7, 2);
      this.audio.play(`${m.kind}.hurt`, { x });
    }
  }

  update(dt) {
    const { audio, view } = this;
    const { me } = view;
    this.time += dt;
    audio.ear = { x: me.x + me.w / 2 };
    this.steps(me, dt, 1);
    if (!audio.low) for (const p of view.players.values()) this.steps(p, dt, 0.4);
    let nearest = null;
    let best = 260;
    let boss = null;
    for (const m of view.mobs.values()) {
      const x = m.x + m.w / 2;
      const away = Math.abs(x - audio.ear.x);
      const { move, stride } = BODIES[m.kind];
      if (away < 240) {
        m.trod = (m.trod ?? Math.random() * stride) + Math.min(6, Math.abs(m.x - (m.heardX ?? m.x)));
        if (m.trod > stride) {
          m.trod = 0;
          audio.play(`move.${move}`, { x, gain: MONSTERS[m.kind].boss ? 1 : 0.8 });
        }
      }
      m.heardX = m.x;
      if (MONSTERS[m.kind].boss && (away < 200 || (this.boss === m.id && away < 420))) boss = m;
      // A random one of those around, the closer the likelier.
      if (away * some(0.6, 1.6) < best) {
        best = away;
        nearest = m;
      }
    }
    this.callAt -= dt;
    if (this.callAt <= 0) {
      this.callAt = some(3.5, 8);
      if (nearest) audio.play(`${nearest.kind}.call`, { x: nearest.x + nearest.w / 2 });
    }
    this.farAt -= dt;
    if (this.farAt <= 0) {
      this.farAt = some(11, 26);
      const { far } = audio.where;
      audio.play(far[Math.floor(Math.random() * far.length)], { x: audio.ear.x + some(-140, 140) });
    }
    this.meet(boss, dt);
    this.heartAt -= dt;
    if (!me.dead && me.hp > 0 && me.hp <= 25 && this.heartAt <= 0) {
      this.heartAt = 0.75 + me.hp / 60;
      audio.play('heart');
    }
  }

  /** The music follows the fight with a boss. */
  meet(boss, dt) {
    const { audio } = this;
    if (boss) {
      this.calm = 3;
      if (this.boss === boss.id) return;
      this.boss = boss.id;
      audio.play('bossnear');
      audio.play(`${boss.kind}.call`, { x: boss.x + boss.w / 2 });
      audio.playMusic('boss');
    } else if (this.boss !== null) {
      this.calm -= dt;
      if (this.calm > 0) return;
      this.boss = null;
      audio.playMusic(audio.where.music);
    }
  }

  steps(p, dt, gain) {
    if (!(p.runTime > 0) || p.dead) {
      p.stepAt = 0.06;
      return;
    }
    p.stepAt -= dt;
    if (p.stepAt > 0) return;
    p.stepAt = STEP;
    const at = p === this.view.me ? { gain } : { x: p.x, gain };
    this.audio.play(`step.${this.audio.where.ground}`, at);
    if (METAL.test(p.armor ?? '')) this.audio.play('clink', { ...at, gain: gain * 0.7 });
  }
}
