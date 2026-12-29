/** slot: weapon | armor | charm | use | junk. Prices are what the shop asks; it pays a quarter. */
export const ITEMS = {
  hp1: { name: 'Health potion', slot: 'use', hp: 70, price: 12, rarity: 0 },
  hp2: { name: 'Large health potion', slot: 'use', hp: 220, price: 45, rarity: 0, level: 7 },
  mp1: { name: 'Mana potion', slot: 'use', mp: 50, price: 14, rarity: 0 },
  mp2: { name: 'Large mana potion', slot: 'use', mp: 140, price: 48, rarity: 0, level: 7 },
  gel: { name: 'Slime gel', slot: 'junk', price: 12, rarity: 0 },
  dust: { name: 'Shade dust', slot: 'junk', price: 32, rarity: 0 },
  cinder: { name: 'Living cinder', slot: 'junk', price: 64, rarity: 0 },
};

const LEVELS = [1, 4, 8, 12, 15];
const PRICES = [30, 140, 420, 1100, 3200];
const RARITY = [0, 0, 1, 1, 2];
const ATK = [3, 9, 17, 26, 38];
const WEAPONS = {
  warrior: ['Worn sword', 'Iron sword', 'Dusk blade', 'Ember greatsword', 'Kingslayer'],
  mage: ['Twig staff', 'Oak staff', 'Dusk staff', 'Ember staff', 'Crownfire staff'],
  healer: ['Chipped scepter', 'Silver scepter', 'Moon scepter', 'Dawn scepter', 'Crownlight scepter'],
};
for (const [cls, names] of Object.entries(WEAPONS)) {
  names.forEach((name, i) => {
    ITEMS[`${cls}_w${i + 1}`] = { name, slot: 'weapon', cls, atk: ATK[i], level: LEVELS[i], price: PRICES[i], rarity: RARITY[i] };
  });
}
['Padded tunic', 'Leather armor', 'Duskhide armor', 'Ember plate', 'Royal plate'].forEach((name, i) => {
  ITEMS[`a${i + 1}`] = { name, slot: 'armor', def: [3, 8, 14, 21, 30][i], hp: [10, 30, 60, 100, 160][i], level: LEVELS[i], price: PRICES[i], rarity: RARITY[i] };
});
['Lucky pebble', 'Firefly charm', 'Wraith eye', 'Royal gem'].forEach((name, i) => {
  ITEMS[`c${i + 1}`] = { name, slot: 'charm', atk: [1, 3, 6, 11][i], mp: [10, 25, 45, 80][i], level: LEVELS[i + (i === 3 ? 1 : 0)], price: PRICES[i + (i === 3 ? 1 : 0)], rarity: [0, 1, 1, 2][i] };
});

export const RARITIES = ['common', 'rare', 'epic'];
export const STACK = 20;
export const isStack = (id) => ITEMS[id].slot === 'use' || ITEMS[id].slot === 'junk';
export const sellPrice = (id) => Math.max(1, Math.floor(ITEMS[id].price / 4));

/** 'w3' in rewards and drops means the class's own tier 3 weapon. */
export const forClass = (id, cls) => (/^w\d$/.test(id) ? `${cls}_${id}` : id);

export const SHOPS = {
  bram: ['w1', 'w2', 'w3', 'a1', 'a2', 'a3', 'c1'],
  ivy: ['hp1', 'mp1', 'hp2', 'mp2'],
};
