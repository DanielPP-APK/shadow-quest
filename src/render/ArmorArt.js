// How each armor looks when worn. `cloth` replaces parts of the hero's palette (t T tunic, g G belt, b o trousers
// and boots); the helmet is in HatArt.js, the scarf keeps the class colour. Marks are [x, y, colour] in the hero's
// 18 by 23 art: `body` on the chest and legs, `pads` on the shoulders behind and in front.
const K = '#0a090e';
const pads = (hi, mid, low, trim) => ({
  back: [[3, 11, K], [4, 11, hi], [5, 11, mid], [6, 11, K], [2, 12, K], [3, 12, hi], [4, 12, hi], [5, 12, mid], [6, 12, low], [1, 13, K], [2, 13, hi], [3, 13, mid], [4, 13, mid], [5, 13, low], [6, 13, low], [2, 14, low], [3, 14, low], [4, 14, K], ...(trim ? [[2, 14, trim], [3, 14, trim], [4, 14, trim], [5, 14, trim]] : [])],
  front: [[11, 11, K], [12, 11, K], [10, 12, hi], [11, 12, hi], [12, 12, mid], [13, 12, K], [11, 13, mid], [12, 13, mid], [13, 13, low], [14, 13, K], [12, 14, low], [13, 14, low], ...(trim ? [[11, 14, trim], [12, 14, trim], [13, 14, trim]] : [])],
});
const chest = (light, dark) => [[8, 14, light], [9, 14, light], [8, 15, dark], [9, 15, dark]];
const skirt = (color) => [[5, 17, color], [7, 17, color], [9, 17, color], [11, 17, color]];
const greaves = (hi, low) => [[6, 19, hi], [7, 19, low], [10, 19, hi], [11, 19, low]];
const skull = (bone, eye) => [[7, 13, bone], [8, 13, bone], [9, 13, bone], [7, 14, eye], [8, 14, bone], [9, 14, eye], [8, 15, bone]];
/** Spikes on both shoulders, `tall` pixels high. */
const spikes = (tip, base, tall = 4) => {
  const spike = (x, lean) => Array.from({ length: tall }, (_, i) => {
    const at = x + Math.round(i * lean);
    return [[at - 1, 10 - i, K], [at + 1, 10 - i, K], [at, 10 - i, i < tall / 2 ? base : tip]];
  }).flat().concat([[x + Math.round(tall * lean), 10 - tall, K]]);
  return { back: spike(3, -0.5), front: spike(14, 0.5) };
};
const join = (...parts) => ({ back: parts.flatMap((p) => p.back ?? []), front: parts.flatMap((p) => p.front ?? []) });

export const ARMOR_ART = {
  a1: { // rags and rope
    cloth: { t: '#5e5040', T: '#3b3125', g: '#6b5d48', G: '#2f271d', b: '#352a22', o: '#1d1612' },
    body: [[7, 14, '#2f271d'], [9, 15, '#2f271d'], [7, 17, '#2f271d'], [10, 17, '#5c1210'], [5, 14, '#7a6a50']] },
  a2: { // boiled leather and iron studs
    cloth: { t: '#5e3a28', T: '#38221a', g: '#5b5c68', G: '#25232a', b: '#33241c', o: '#1c1310' }, glove: ['#4a2e20', '#2c1a13'],
    body: [[7, 14, '#1c1310'], [8, 14, '#8a8c96'], [8, 15, '#1c1310'], [9, 15, '#8a8c96'], ...skirt('#8a5a3c')], pads: pads('#80502f', '#5c3424', '#38221a') },
  a3: { // hide with ribs laced to it
    cloth: { t: '#302d4c', T: '#1c1a30', g: '#6b5d48', G: '#3a3128', b: '#25233a', o: '#141322' }, glove: ['#3c395c', '#22203a'],
    body: [[6, 14, '#9a8b6e'], [8, 14, '#c9c1a8'], [10, 14, '#9a8b6e'], [6, 15, '#9a8b6e'], [8, 15, '#c9c1a8'], [10, 15, '#9a8b6e'], ...skirt('#6b5d48')], pads: join(pads('#5a5478', '#36324c', '#1a1826'), spikes('#c9c1a8', '#6b5d48', 3)) },
  a4: { // black plate, burning inside
    cloth: { t: '#2f2b34', T: '#1a181f', g: '#8a2008', G: '#3a0a06', b: '#26232c', o: '#131117' }, glove: ['#3c3845', '#1d1b23'],
    body: [...chest('#ff8a1e', '#c23a12'), [7, 15, '#c23a12'], [10, 14, '#c23a12'], ...skirt('#e0601a'), ...greaves('#5c5768', '#26232c')], pads: join(pads('#5c5768', '#36323e', '#18161c', '#8a2008'), spikes('#a8946e', '#3a2c22', 4)) },
  a5: { // the black knight: gold and a skull
    cloth: { t: '#29262f', T: '#16141a', g: '#b08f45', G: '#4f3a18', b: '#221f27', o: '#110f14' }, glove: ['#80652d', '#3e2e14'],
    body: [...skull('#b08f45', '#ff2a2a'), ...skirt('#80652d'), ...greaves('#80652d', '#3e2e14')], pads: pads('#5c5768', '#36323e', '#18161c', '#b08f45') },
  a6: { // mail with crystals growing out of it
    cloth: { t: '#345766', T: '#1c3340', g: '#5a2c90', G: '#28104a', b: '#22404e', o: '#0f1e26' }, glove: ['#5f8898', '#264654'],
    body: [...chest('#c4f6ff', '#56b4cc'), ...skirt('#56b4cc'), ...greaves('#5f8898', '#22404e')], pads: join(pads('#5f8898', '#345766', '#152a34', '#256a86'), spikes('#c4f6ff', '#56b4cc', 5)) },
  a7: { // frozen plate under fur
    cloth: { t: '#40586e', T: '#24364a', g: '#a0d8ec', G: '#4a90b8', b: '#2c4052', o: '#152230' }, glove: ['#7890a2', '#34495c'],
    body: [...chest('#ffffff', '#5af0ff'), ...skirt('#a0d8ec'), ...greaves('#7890a2', '#2c4052')], pads: join(pads('#dce6ea', '#a8b8c0', '#6a7c88', '#7890a2'), spikes('#ffffff', '#4a90b8', 4)) },
  a8: { // a robe with an eye that never shuts
    cloth: { t: '#301a45', T: '#1b0e2b', g: '#7a34b8', G: '#2a1240', b: '#22122f', o: '#110818' }, glove: ['#4b2a68', '#241233'],
    body: [[7, 14, '#c9c1a8'], [8, 14, '#c01426'], [9, 14, '#c9c1a8'], [6, 17, '#c46bff'], [8, 17, '#7a34b8'], [10, 17, '#c46bff'], [5, 16, '#7a34b8']], pads: join(pads('#6d4392', '#40225a', '#1b0e2b', '#7a34b8'), spikes('#c46bff', '#301a45', 4)) },
  a9: { // the emperor's own: ribs, horns and a burning heart
    cloth: { t: '#28232f', T: '#131017', g: '#b08f45', G: '#4f3a18', b: '#1f1a25', o: '#0d0a11' }, glove: ['#8b0000', '#3a0406'],
    body: [[6, 13, '#c9c1a8'], [10, 13, '#c9c1a8'], [6, 15, '#c9c1a8'], [10, 15, '#c9c1a8'], [8, 13, '#ff8a90'], [8, 14, '#ff2a48'], [7, 14, '#8b0000'], [9, 14, '#8b0000'], [8, 15, '#8b0000'], ...skirt('#b81a14'), ...greaves('#b08f45', '#4f3a18')], pads: join(pads('#5c5768', '#302a38', '#131017', '#8b0000'), spikes('#e6dfc8', '#6d5a42', 6)) },
};
