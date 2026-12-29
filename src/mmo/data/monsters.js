/** drops: [item, chance]. Every fighter rolls their own loot. */
const green = { k: '#16301f', g: '#6fd14b', G: '#b4f070', d: '#3b9a45', w: '#f2ffd8', e: '#ffffff', m: '#1d5a33' };
const violet = { k: '#160d2b', g: '#8a5be0', G: '#bf94ff', d: '#5a35a6', w: '#f1e4ff', e: '#ffe27a', m: '#2d1761' };
export const MONSTERS = {
  slime: { name: 'Slime', level: 1, hp: 34, atk: 9, xp: 9, gold: [2, 5], speed: 26, colors: green, drops: [['gel', 0.5], ['hp1', 0.12]] },
  moss: { name: 'Moss slime', level: 3, hp: 75, atk: 15, xp: 18, gold: [4, 9], speed: 32, scale: 1.25,
    colors: { ...green, k: '#0f2a26', g: '#3f9f6a', G: '#7fe0a0', d: '#22694a' }, drops: [['gel', 0.6], ['hp1', 0.14], ['mp1', 0.1], ['a1', 0.06], ['c1', 0.05]] },
  shade: { name: 'Shade', level: 5, hp: 130, atk: 22, xp: 32, gold: [7, 15], speed: 42, hop: 1.5, colors: violet, drops: [['dust', 0.5], ['mp1', 0.14], ['w2', 0.05], ['a2', 0.05]] },
  night: { name: 'Night shade', level: 7, hp: 200, atk: 28, xp: 48, gold: [10, 20], speed: 48, hop: 1.2, scale: 1.25,
    colors: { ...violet, k: '#080a1c', g: '#3a4fa8', G: '#7f9cf0', d: '#232f70' }, drops: [['dust', 0.6], ['hp1', 0.15], ['w2', 0.07], ['c2', 0.05]] },
  ember: { name: 'Ember slime', level: 9, hp: 290, atk: 36, xp: 70, gold: [14, 28], speed: 40, scale: 1.25,
    colors: { k: '#3a0f12', g: '#f0703a', G: '#ffc05a', d: '#b03a2a', w: '#fff0c0', e: '#ffffff', m: '#5a1512' }, drops: [['cinder', 0.5], ['hp2', 0.12], ['a3', 0.05]] },
  wraith: { name: 'Cinder wraith', level: 11, hp: 400, atk: 44, xp: 95, gold: [20, 38], speed: 56, hop: 1.1, scale: 1.25,
    colors: { k: '#1c0a14', g: '#a83a5a', G: '#f07f90', d: '#6a1f42', w: '#ffe0e0', e: '#ffe27a', m: '#38101f' }, drops: [['cinder', 0.6], ['mp2', 0.12], ['w3', 0.05], ['c3', 0.05]] },
  guard: { name: 'Royal guard', level: 14, hp: 620, atk: 54, xp: 140, gold: [30, 55], speed: 46, hop: 1.8, scale: 1.75,
    colors: { k: '#1d1636', g: '#8b93c0', G: '#d3d9f5', d: '#5b6290', w: '#ffffff', e: '#ff7f9c', m: '#2a2550' }, drops: [['hp2', 0.2], ['w4', 0.06], ['a4', 0.06]] },
  king: { name: 'Slime King', level: 16, hp: 5200, atk: 70, xp: 1500, gold: [350, 500], speed: 38, scale: 5, boss: true, crown: true, respawn: 120, summons: 'guard',
    colors: violet, drops: [['w5', 0.3], ['a5', 0.3], ['c4', 0.2], ['w4', 0.5], ['hp2', 1]] },
  golden: { name: 'Golden slime', level: 8, hp: 1400, atk: 30, xp: 400, gold: [150, 260], speed: 36, scale: 3, boss: true, event: true,
    colors: { k: '#6b3a12', g: '#ffcf3f', G: '#fff6b8', d: '#e08e1f', w: '#ffffff', e: '#ffffff', m: '#8a4d14' }, drops: [['c2', 0.5], ['hp2', 1], ['mp2', 1]] },
};
