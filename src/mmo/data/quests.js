/** goal: { kill, n } or { reach }. Each quest needs the one before it. */
export const QUESTS = [
  { id: 'q1', giver: 'rowan', name: 'Slime trouble', text: 'Slimes are eating our crops. Thin them out in the Greenwood, through the portal to the east.', goal: { kill: 'slime', n: 5 }, xp: 60, gold: 40, items: [['hp1', 3]] },
  { id: 'q2', giver: 'rowan', name: 'Deeper green', text: 'Bigger ones hide further in, covered in moss. Bring peace to the Greenwood.', goal: { kill: 'moss', n: 6 }, xp: 150, gold: 70, items: [['a1', 1]] },
  { id: 'q3', giver: 'rowan', name: 'Into the dusk', text: 'Scout Wren went to Duskfall Hollow and never came back. Cross the Greenwood and find Wren.', goal: { reach: 'duskfall' }, turnIn: 'wren', xp: 90, gold: 60, items: [['mp1', 3]] },
  { id: 'q4', giver: 'wren', name: 'Shades of night', text: 'You found me. I am not lost, I am surrounded. Clear the shades and I can get back to work.', goal: { kill: 'shade', n: 8 }, xp: 320, gold: 120, items: [['w2', 1]] },
  { id: 'q5', giver: 'wren', name: 'Darker still', text: 'The blue ones hit harder. Defeat the night shades before they reach the town.', goal: { kill: 'night', n: 8 }, xp: 480, gold: 160, items: [['c2', 1]] },
  { id: 'q6', giver: 'wren', name: 'Smoke on the wind', text: 'Something burns east of here. See what became of the Emberwood, then tell Elder Rowan.', goal: { reach: 'emberwood' }, turnIn: 'rowan', xp: 300, gold: 150, items: [['hp2', 3]] },
  { id: 'q7', giver: 'rowan', name: 'Fight the fire', text: 'The forest burns from within. Put out the ember slimes.', goal: { kill: 'ember', n: 10 }, xp: 800, gold: 300, items: [['a3', 1]] },
  { id: 'q8', giver: 'rowan', name: 'Ashes of the court', text: 'The wraiths serve a crown. Break them, and the way to their king lies open.', goal: { kill: 'wraith', n: 10 }, xp: 1200, gold: 400, items: [['w3', 1]] },
  { id: 'q9', giver: 'rowan', name: 'The Slime King', text: 'This ends in the King\'s Hall. Bring friends if you can, and jump when the ground shakes.', goal: { kill: 'king', n: 1 }, xp: 2000, gold: 1000, items: [['c4', 1]] },
];
export const QUEST = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
