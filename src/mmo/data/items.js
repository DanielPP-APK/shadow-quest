/** slot: weapon | armor | charm | use | junk. Prices are what the shop asks; it pays a quarter. */
export const ITEMS = {
  hp1: { name: 'Health potion', slot: 'use', hp: 70, price: 12, rarity: 0 },
  hp2: { name: 'Large health potion', slot: 'use', hp: 220, price: 45, rarity: 0, level: 7 },
  mp1: { name: 'Mana potion', slot: 'use', mp: 50, price: 14, rarity: 0 },
  mp2: { name: 'Large mana potion', slot: 'use', mp: 140, price: 48, rarity: 0, level: 7 },
  hp3: { name: 'Grand health potion', slot: 'use', hp: 500, price: 130, rarity: 1, level: 17 },
  mp3: { name: 'Grand mana potion', slot: 'use', mp: 300, price: 135, rarity: 1, level: 17 },
  gel: { name: 'Slime gel', slot: 'junk', price: 12, rarity: 0 },
  dust: { name: 'Shade dust', slot: 'junk', price: 32, rarity: 0 },
  cinder: { name: 'Living cinder', slot: 'junk', price: 64, rarity: 0 },
  shard: { name: 'Crystal shard', slot: 'junk', price: 110, rarity: 0 },
  icecore: { name: 'Frozen core', slot: 'junk', price: 150, rarity: 0 },
  voidash: { name: 'Void ash', slot: 'junk', price: 200, rarity: 0 },
};

const LEVELS = [1, 4, 8, 12, 15, 18, 22, 26, 30];
const PRICES = [30, 140, 420, 1100, 3200, 6000, 10000, 16000, 26000];
const RARITY = [0, 0, 1, 1, 2, 1, 2, 2, 3];
const ATK = [3, 9, 17, 26, 38, 50, 64, 80, 100];
const WEAPONS = {
  warrior: ['Worn sword', 'Iron sword', 'Dusk blade', 'Ember greatsword', 'Kingslayer', 'Crystal saber', 'Frostfang', 'Voidcleaver', "Emperor's bane"],
  mage: ['Twig staff', 'Oak staff', 'Dusk staff', 'Ember staff', 'Crownfire staff', 'Prism staff', 'Glacier staff', 'Void staff', 'Eclipse staff'],
  healer: ['Chipped scepter', 'Silver scepter', 'Moon scepter', 'Dawn scepter', 'Crownlight scepter', 'Quartz scepter', 'Winter scepter', 'Starlit scepter', 'Sunrise scepter'],
};
for (const [cls, names] of Object.entries(WEAPONS)) {
  names.forEach((name, i) => {
    ITEMS[`${cls}_w${i + 1}`] = { name, slot: 'weapon', cls, atk: ATK[i], level: LEVELS[i], price: PRICES[i], rarity: RARITY[i] };
  });
}
['Padded tunic', 'Leather armor', 'Duskhide armor', 'Ember plate', 'Royal plate', 'Crystal mail', 'Frost plate', 'Voidweave armor', "Emperor's plate"].forEach((name, i) => {
  ITEMS[`a${i + 1}`] = { name, slot: 'armor', def: [3, 8, 14, 21, 30, 40, 51, 63, 78][i], hp: [10, 30, 60, 100, 160, 220, 290, 370, 470][i], level: LEVELS[i], price: PRICES[i], rarity: RARITY[i] };
});
['Lucky pebble', 'Firefly charm', 'Wraith eye', 'Royal gem', 'Prism heart', 'Frozen tear', 'Void pearl', 'Shadow crown'].forEach((name, i) => {
  const tier = i < 3 ? i : i + 1; // there is no level 12 charm
  ITEMS[`c${i + 1}`] = { name, slot: 'charm', atk: [1, 3, 6, 11, 15, 20, 26, 34][i], mp: [10, 25, 45, 80, 110, 140, 175, 220][i], level: LEVELS[tier], price: PRICES[tier], rarity: [0, 1, 1, 2, 1, 2, 2, 3][i] };
});

export const RARITIES = ['common', 'rare', 'epic', 'legendary'];
export const STACK = 20;
export const isStack = (id) => ITEMS[id].slot === 'use' || ITEMS[id].slot === 'junk';
export const sellPrice = (id) => Math.max(1, Math.floor(ITEMS[id].price / 4));

/** 'w3' in rewards and drops means the class's own tier 3 weapon. */
export const forClass = (id, cls) => (/^w\d$/.test(id) ? `${cls}_${id}` : id);

export const SHOPS = {
  bram: ['w1', 'w2', 'w3', 'a1', 'a2', 'a3', 'c1'],
  ivy: ['hp1', 'mp1', 'hp2', 'mp2'],
  pella: ['hp3', 'mp3', 'w6', 'a6'],
  tor: ['hp3', 'mp3', 'w7', 'a7'],
};
