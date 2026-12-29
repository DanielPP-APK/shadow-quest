/**
 * Classes and their skills. Skill kinds:
 *   melee  hits in front        bolt  hits the first enemy ahead (splash: radius around it)
 *   nova   hits all around      heal  restores the caster and nearby party members
 *   buff   raises a stat for the caster (party: true shares it)
 */
export const CLASSES = {
  warrior: {
    name: 'Warrior', blurb: 'Tough front-line fighter with a sword.', weapon: 'sword',
    base: { hp: 120, mp: 40, atk: 12, def: 6 }, grow: { hp: 18, mp: 4, atk: 2.6, def: 1.4 },
    colors: { r: '#d8394c', R: '#97263f' },
    skills: [
      { id: 'slash', name: 'Slash', icon: 'sword', level: 1, kind: 'melee', range: 36, power: 1, mp: 0, cd: 0.45, color: '#f4f7ff' },
      { id: 'cleave', name: 'Cleave', icon: 'spin', level: 3, kind: 'nova', range: 48, power: 1.7, mp: 12, cd: 4, color: '#ffcf3f' },
      { id: 'wall', name: 'Shield wall', icon: 'shield', level: 6, kind: 'buff', stat: 'def', amount: 1, time: 8, mp: 18, cd: 16, color: '#8fc4ff' },
      { id: 'quake', name: 'Earthbreaker', icon: 'quake', level: 10, kind: 'nova', range: 84, power: 3, mp: 32, cd: 12, color: '#e08e1f' },
    ],
  },
  mage: {
    name: 'Mage', blurb: 'Fragile, with powerful spells from range.', weapon: 'staff',
    base: { hp: 80, mp: 80, atk: 15, def: 2 }, grow: { hp: 11, mp: 9, atk: 3.1, def: 0.8 },
    colors: { r: '#7a5be0', R: '#4b2f9c' },
    skills: [
      { id: 'spark', name: 'Spark', icon: 'spark', level: 1, kind: 'bolt', range: 120, power: 0.9, mp: 0, cd: 0.55, color: '#bf94ff' },
      { id: 'fire', name: 'Fire strike', icon: 'fire', level: 3, kind: 'bolt', range: 170, splash: 38, power: 2.2, mp: 16, cd: 3.5, color: '#ff8a3c' },
      { id: 'frost', name: 'Frost ring', icon: 'frost', level: 6, kind: 'nova', range: 66, power: 1.5, slow: 3, mp: 24, cd: 9, color: '#9be8ff' },
      { id: 'meteor', name: 'Meteor', icon: 'meteor', level: 10, kind: 'bolt', range: 190, splash: 74, power: 3.6, mp: 44, cd: 13, color: '#ff5a4a' },
    ],
  },
  healer: {
    name: 'Healer', blurb: 'Keeps a party alive and fights with light.', weapon: 'staff',
    base: { hp: 95, mp: 70, atk: 12, def: 4 }, grow: { hp: 14, mp: 8, atk: 2.5, def: 1 },
    colors: { r: '#3fa66b', R: '#23704a' },
    skills: [
      { id: 'light', name: 'Holy light', icon: 'spark', level: 1, kind: 'bolt', range: 95, power: 0.9, mp: 0, cd: 0.5, color: '#fff0a0' },
      { id: 'mend', name: 'Mend', icon: 'heal', level: 2, kind: 'heal', range: 110, power: 2.4, mp: 16, cd: 5, color: '#8ff0a8' },
      { id: 'sanctify', name: 'Sanctify', icon: 'spin', level: 6, kind: 'nova', range: 62, power: 1.8, heal: 1, mp: 24, cd: 9, color: '#ffe27a' },
      { id: 'bless', name: 'Blessing', icon: 'shield', level: 10, kind: 'buff', stat: 'atk', amount: 0.3, time: 15, party: true, range: 160, mp: 34, cd: 24, color: '#ffd84a' },
    ],
  },
};
