import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/mmo/data/items.js';
import { MONSTERS } from '../src/mmo/data/monsters.js';
import { ARMOR_ART } from '../src/render/ArmorArt.js';
import { HAT_ART } from '../src/render/HatArt.js';
import { HELD_ART, ITEM_ART } from '../src/render/ItemArt.js';
import { GROUND_ART, HOUSE_ART, TREE_ART } from '../src/render/SceneryArt.js';
import { THEMES } from '../src/render/Themes.js';
import { MONSTER_ART } from '../src/render/MonsterArt.js';

test('every item and monster has its own picture', () => {
  for (const [id, item] of Object.entries(ITEMS)) {
    assert.ok(ITEM_ART[id], id);
    if (item.slot === 'weapon') assert.equal(HELD_ART[id]?.length, 2 + 5, `${id} at rest and in a swing`);
  }
  for (const [id, item] of Object.entries(ITEMS)) if (item.slot === 'armor') {
    assert.ok(ARMOR_ART[id], `${id} on the hero`);
    assert.ok(HAT_ART[id].rows.every((r) => r.length <= 18), `${id} hat`);
  }
  assert.equal(new Set(Object.values(ITEM_ART).map(String)).size, Object.keys(ITEMS).length);
  for (const id of Object.keys(MONSTERS)) assert.ok(MONSTER_ART[id], id);
});

test('every map colour has a tree and ground, with all letters in the palette', () => {
  const complete = (rows, colors) => rows.every((r) => r.length === rows[0].length && [...r].every((c) => c === '.' || colors[c]));
  for (const id of Object.keys(THEMES)) {
    assert.ok(complete(TREE_ART[id].rows, TREE_ART[id].colors), `${id} tree`);
    assert.ok(complete(GROUND_ART[id].rows, GROUND_ART[id].colors), `${id} ground`);
    assert.ok(GROUND_ART[id].rows.length >= 48, `${id} ground is three blocks deep`);
  }
  for (const roof of HOUSE_ART.roofs) assert.ok(complete(HOUSE_ART.rows, { ...HOUSE_ART.colors, ...roof }));
  assert.deepEqual([HOUSE_ART.rows[0].length, HOUSE_ART.rows.length], [90, 67]);
});
