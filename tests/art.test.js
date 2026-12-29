import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/mmo/data/items.js';
import { MONSTERS } from '../src/mmo/data/monsters.js';
import { ARMOR_ART } from '../src/render/ArmorArt.js';
import { HAT_ART } from '../src/render/HatArt.js';
import { HELD_ART, ITEM_ART } from '../src/render/ItemArt.js';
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
