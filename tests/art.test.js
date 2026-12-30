import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/mmo/data/items.js';
import { MONSTERS } from '../src/mmo/data/monsters.js';
import { CLASSES } from '../src/mmo/data/classes.js';
import { NPCS } from '../src/mmo/data/zones.js';
import { FOLK_ART } from '../src/render/FolkArt.js';
import { HERO_ART } from '../src/render/HeroArt.js';
import { HELD_ART, ITEM_ART } from '../src/render/ItemArt.js';
import { BUSH_ART, GROUND_ART, HOUSE_ART, PROP_ART, THRONE_ART, TREE_ART } from '../src/render/SceneryArt.js';
import { THEMES } from '../src/render/Themes.js';
import { MONSTER_ART } from '../src/render/MonsterArt.js';

const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** [width, colours, ...frames]: no row is too long, and every letter has a colour. */
const complete = ([width, colors, ...frames]) => {
  const known = new Set(LETTERS.slice(0, colors.split(' ').length));
  return frames.length > 0 && colors.split(' ').every((c) => /^[0-9a-f]{6}$/.test(c)) &&
    frames.every((rows) => rows.split('/').every((r) => r.length <= width && [...r].every((c) => c === '.' || known.has(c))));
};
const height = (art) => art[2].split('/').length;

test('every item and monster has its own picture', () => {
  for (const [id, item] of Object.entries(ITEMS)) {
    assert.ok(complete(ITEM_ART[id]), id);
    assert.equal(ITEM_ART[id][0], item.slot === 'weapon' ? 40 : 20, id);
    if (item.slot === 'weapon') assert.equal(HELD_ART[id]?.length, 2 + 5, `${id} at rest and in a swing`);
  }
  const armors = Object.keys(ITEMS).filter((id) => ITEMS[id].slot === 'armor');
  for (const id of [...Object.keys(CLASSES), ...armors]) {
    const { art, legs, hem } = HERO_ART[id];
    assert.ok(complete(art), `${id} on the hero`);
    assert.ok((hem ?? legs[0]) < height(art), `${id} has feet or a robe that move`);
  }
  for (const id of Object.keys(NPCS)) for (const art of [FOLK_ART[id].talk, FOLK_ART[id].map]) assert.ok(complete(art), id);
  assert.equal(new Set(Object.values(ITEM_ART).map(String)).size, Object.keys(ITEMS).length);
  for (const id of Object.keys(MONSTERS)) assert.ok(MONSTER_ART[id], id);
});

test('monster pictures are complete, and both frames are the same size', () => {
  for (const [id, art] of Object.entries(MONSTER_ART)) {
    assert.ok(complete(art), id);
    assert.equal(art.length, 4, id);
    assert.equal(art[2].split('/').length, art[3].split('/').length, id);
  }
});

test('every kind of map has its tree, bush, ground and objects', () => {
  for (const id of Object.keys(THEMES)) {
    for (const art of [TREE_ART[id], BUSH_ART[id], GROUND_ART[id], ...PROP_ART[id]]) assert.ok(complete(art), id);
    assert.deepEqual([TREE_ART[id][0], height(TREE_ART[id])], [64, 80]);
    assert.ok(height(GROUND_ART[id]) >= 48, `${id} ground is three blocks deep`);
    assert.ok(PROP_ART[id].length >= 4, `${id} objects`);
  }
  assert.ok(complete(THRONE_ART));
  for (const roof of Object.values(HOUSE_ART.roofs)) assert.ok(complete([90, `${roof} ${HOUSE_ART.colors}`, HOUSE_ART.rows]));
  assert.equal(HOUSE_ART.rows.split('/').length, 67);
});
