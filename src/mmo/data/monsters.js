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
  crystal: { name: 'Crystal slime', level: 17, hp: 820, atk: 62, xp: 180, gold: [40, 70], speed: 38, scale: 1.5, colors: { k: '#0c2438', g: '#4fc3dc', G: '#b8f4ff', d: '#2a7fa8', w: '#ffffff', e: '#ffffff', m: '#144660' }, drops: [['shard', 0.5], ['hp3', 0.08], ['w6', 0.03], ['a6', 0.03]] },
  gem: { name: 'Gem shade', level: 19, hp: 980, atk: 68, xp: 215, gold: [48, 80], speed: 52, hop: 1.2, scale: 1.5, colors: { k: '#2a0f38', g: '#d060c8', G: '#ffb0f0', d: '#8a3490', w: '#ffe8ff', e: '#c8fff4', m: '#4a1a5a' }, drops: [['shard', 0.6], ['mp3', 0.08], ['w6', 0.04], ['c5', 0.03]] },
  frost: { name: 'Frost slime', level: 21, hp: 1200, atk: 76, xp: 260, gold: [55, 95], speed: 40, scale: 1.5, colors: { k: '#16283f', g: '#a9d4ee', G: '#eefaff', d: '#6f9ec4', w: '#ffffff', e: '#2a5b8c', m: '#2e5073' }, drops: [['icecore', 0.5], ['hp3', 0.1], ['w7', 0.03], ['a7', 0.03]] },
  ice: { name: 'Ice wraith', level: 23, hp: 1420, atk: 84, xp: 300, gold: [65, 110], speed: 58, hop: 1.1, scale: 1.5, colors: { k: '#0d1c3a', g: '#5f8fe0', G: '#b8d8ff', d: '#355aa8', w: '#ffffff', e: '#e8fbff', m: '#1b3468' }, drops: [['icecore', 0.6], ['mp3', 0.1], ['w7', 0.04], ['c6', 0.03]] },
  void: { name: 'Void slime', level: 25, hp: 1700, atk: 92, xp: 350, gold: [80, 130], speed: 44, scale: 1.5, colors: { k: '#08060f', g: '#4a2a6a', G: '#9a5fd0', d: '#2a1640', w: '#e8c8ff', e: '#ff5a8a', m: '#160a24' }, drops: [['voidash', 0.5], ['hp3', 0.12], ['w8', 0.03], ['a8', 0.03]] },
  vshade: { name: 'Void shade', level: 28, hp: 2100, atk: 102, xp: 420, gold: [95, 160], speed: 60, hop: 1.1, scale: 1.75, colors: { k: '#050409', g: '#2e2440', G: '#7a5aa8', d: '#1a1228', w: '#d8c0ff', e: '#ff3a5a', m: '#0c0814' }, drops: [['voidash', 0.6], ['mp3', 0.12], ['w8', 0.04], ['c7', 0.03]] },

  // Bosses. Each guards one place, slams the ground and comes back after a while.
  mosshorn: { name: 'Mosshorn', level: 5, hp: 900, atk: 26, xp: 150, gold: [40, 70], speed: 30, scale: 2.5, boss: true, respawn: 90, colors: { k: '#0c2418', g: '#2f7d4a', G: '#8fd86a', d: '#1c5233', w: '#e8ffd0', e: '#ffe27a', m: '#123a24' }, drops: [['w2', 0.4], ['a2', 0.4], ['c1', 0.5], ['hp1', 1]] },
  duskmaw: { name: 'Duskmaw', level: 8, hp: 2100, atk: 36, xp: 380, gold: [90, 140], speed: 36, scale: 3, boss: true, respawn: 90, colors: { k: '#0a0820', g: '#4b3fb0', G: '#9a8cff', d: '#2a2370', w: '#e6e0ff', e: '#7cf0c0', m: '#151040' }, drops: [['w3', 0.35], ['c2', 0.35], ['hp2', 1]] },
  magma: { name: 'Magma Brute', level: 11, hp: 2600, atk: 50, xp: 700, gold: [160, 240], speed: 34, scale: 3.5, boss: true, respawn: 90, colors: { k: '#2a0a0a', g: '#d8402a', G: '#ffb04a', d: '#8a1f22', w: '#fff0c0', e: '#ffe27a', m: '#4a1012' }, drops: [['w3', 0.5], ['a3', 0.5], ['c3', 0.4], ['hp2', 1]] },
  champion: { name: 'Royal Champion', level: 14, hp: 4800, atk: 60, xp: 1000, gold: [240, 340], speed: 42, scale: 3, boss: true, respawn: 90, colors: { k: '#1d1636', g: '#b0a060', G: '#f5e6a0', d: '#726432', w: '#ffffff', e: '#ff5a6e', m: '#3a3018' }, drops: [['w4', 0.45], ['a4', 0.45], ['hp2', 1]] },
  shardback: { name: 'Shardback', level: 18, hp: 8000, atk: 74, xp: 1700, gold: [400, 560], speed: 34, scale: 3.5, boss: true, respawn: 90, colors: { k: '#0c2438', g: '#4fc3dc', G: '#b8f4ff', d: '#2a7fa8', w: '#ffffff', e: '#ffffff', m: '#144660' }, drops: [['w6', 0.3], ['a6', 0.3], ['hp3', 1]] },
  queen: { name: 'Crystal Queen', level: 20, hp: 13000, atk: 80, xp: 2600, gold: [550, 750], speed: 38, scale: 4.5, boss: true, crown: true, respawn: 120, summons: 'gem', colors: { k: '#2a0f38', g: '#d060c8', G: '#ffb0f0', d: '#8a3490', w: '#ffe8ff', e: '#c8fff4', m: '#4a1a5a' }, drops: [['w6', 0.5], ['a6', 0.5], ['c5', 0.4], ['hp3', 1]] },
  warden: { name: 'Frost Warden', level: 22, hp: 12500, atk: 88, xp: 2700, gold: [600, 820], speed: 36, scale: 3.5, boss: true, respawn: 90, colors: { k: '#0d1c3a', g: '#5f8fe0', G: '#b8d8ff', d: '#355aa8', w: '#ffffff', e: '#e8fbff', m: '#1b3468' }, drops: [['w7', 0.3], ['a7', 0.3], ['mp3', 1]] },
  blizzard: { name: 'Old Blizzard', level: 24, hp: 19000, atk: 95, xp: 3800, gold: [800, 1100], speed: 40, scale: 5, boss: true, respawn: 120, summons: 'frost', colors: { k: '#16283f', g: '#a9d4ee', G: '#eefaff', d: '#6f9ec4', w: '#ffffff', e: '#2a5b8c', m: '#2e5073' }, drops: [['w7', 0.5], ['a7', 0.5], ['c6', 0.4], ['hp3', 1]] },
  sentinel: { name: 'Void Sentinel', level: 26, hp: 18000, atk: 102, xp: 4000, gold: [900, 1250], speed: 42, scale: 3.5, boss: true, respawn: 90, colors: { k: '#08060f', g: '#4a2a6a', G: '#9a5fd0', d: '#2a1640', w: '#e8c8ff', e: '#ff5a8a', m: '#160a24' }, drops: [['w8', 0.35], ['a8', 0.35], ['c7', 0.3], ['hp3', 1]] },
  emperor: { name: 'Shadow Emperor', level: 30, hp: 48000, atk: 118, xp: 8000, gold: [2000, 3000], speed: 42, scale: 5, boss: true, crown: true, respawn: 180, summons: 'vshade', colors: { k: '#050409', g: '#2e2440', G: '#7a5aa8', d: '#1a1228', w: '#d8c0ff', e: '#ff3a5a', m: '#0c0814' }, drops: [['w9', 0.35], ['a9', 0.35], ['c8', 0.25], ['w8', 0.5], ['hp3', 1]] },
  golden: { name: 'Golden slime', level: 8, hp: 1400, atk: 30, xp: 400, gold: [150, 260], speed: 36, scale: 3, boss: true, event: true,
    colors: { k: '#6b3a12', g: '#ffcf3f', G: '#fff6b8', d: '#e08e1f', w: '#ffffff', e: '#ffffff', m: '#8a4d14' }, drops: [['c2', 0.5], ['hp2', 1], ['mp2', 1]] },
};
