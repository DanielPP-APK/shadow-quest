// How each armor looks when worn. `cloth` replaces parts of the hero's palette (t T tunic, g G belt, b o trousers
// and boots); the hood gives way to a hat (HatArt.js), the scarf keeps the class colour. Marks are [x, y, colour] in the hero's 18 by 23 art.
const K = '#1a1423';
const pads = (hi, mid, low, trim) => ({
  back: [[4, 12, hi], [5, 12, mid], [6, 12, low], [3, 13, hi], [4, 13, mid], [5, 13, mid], [6, 13, low], [2, 13, K], [3, 12, K], ...(trim ? [[4, 14, trim], [5, 14, trim]] : [])],
  front: [[11, 12, hi], [12, 12, mid], [13, 12, K], [11, 13, mid], [12, 13, mid], [13, 13, low], [14, 13, K], ...(trim ? [[12, 14, trim]] : [])],
});
const chest = (light, dark) => [[8, 14, light], [9, 14, dark], [8, 15, dark], [9, 15, dark]];
const skirt = (color) => [[5, 17, color], [7, 17, color], [9, 17, color], [11, 17, color]];
const horns = (tip, base) => ({
  back: [[3, 11, base], [2, 10, tip], [2, 11, K], [1, 10, K], [2, 9, K], [1, 9, K]],
  front: [[13, 11, base], [14, 11, base], [15, 10, tip], [15, 11, K], [16, 10, K], [16, 9, K], [15, 9, K], [14, 10, K]],
});
const join = (...parts) => ({ back: parts.flatMap((p) => p.back ?? []), front: parts.flatMap((p) => p.front ?? []) });

export const ARMOR_ART = {
  a1: { cloth: { t: '#d2bd8c', T: '#a48c5e', g: '#9a6a3c', G: '#5a3c20' }, body: [[7, 14, '#8a764f'], [9, 15, '#8a764f'], [7, 17, '#8a764f'], [10, 17, '#8a764f']] },
  a2: { cloth: { t: '#a86c40', T: '#74452a', g: '#ffcf3f', G: '#8a5a20', b: '#5a3a28', o: '#36221a' }, body: [[7, 14, '#3c2014'], [8, 14, '#3c2014'], [8, 15, '#3c2014'], [9, 15, '#3c2014'], ...skirt('#d8a068')], pads: pads('#d8a068', '#8a5434', '#5c3620') },
  a3: { cloth: { t: '#5450b0', T: '#2c2a70', g: '#c8d2ea', G: '#5a6488', b: '#35345e', o: '#201f3e' }, body: [[8, 14, '#e0e4ff'], [7, 15, '#e0e4ff'], [8, 16, '#e0e4ff']], pads: pads('#9a98f0', '#5450b0', '#2c2a70', '#c8d2ea') },
  a4: { cloth: { t: '#a83424', T: '#6a1c18', g: '#ffb030', G: '#c84a10', b: '#6a2a20', o: '#3a1412' }, glove: ['#c84a30', '#7a2018'], body: [...chest('#ffe070', '#ff8a20'), ...skirt('#ff9a30')], pads: pads('#ff9a5a', '#c03c24', '#7a1c18', '#ffb030') },
  a5: { cloth: { t: '#f0c040', T: '#b07818', g: '#e0405a', G: '#8a1838', b: '#b07818', o: '#6a4210' }, glove: ['#ffe080', '#b07818'], body: [...chest('#e8c8ff', '#a040ff'), ...skirt('#e0405a')], pads: pads('#fff4b0', '#f0c040', '#b07818', '#e0405a') },
  a6: { cloth: { t: '#6ad8e8', T: '#2488a8', g: '#dca8ff', G: '#8a58c0', b: '#2f7f98', o: '#184a5c' }, glove: ['#a8f0f8', '#2f9ab8'], body: [...chest('#ffffff', '#dca8ff'), ...skirt('#dca8ff')], pads: join(pads('#e8ffff', '#7ae0ee', '#2f9ab8', '#dca8ff'), horns('#e8ffff', '#7ae0ee')) },
  a7: { cloth: { t: '#a8d8f8', T: '#5a98d0', g: '#ffffff', G: '#a8c8e0', b: '#4f86b8', o: '#2c5684' }, glove: ['#e8f8ff', '#7ab0dc'], body: [...chest('#c8f0ff', '#2f8cf8'), ...skirt('#ffffff')], pads: pads('#ffffff', '#ffffff', '#c0dcf0', '#ffffff') },
  a8: { cloth: { t: '#54289a', T: '#2a1450', g: '#ff8ae8', G: '#7a1c9a', b: '#33195c', o: '#1a0c30' }, glove: ['#8a50d0', '#43207a'], body: [[8, 14, '#ff8ae8'], [7, 15, '#ff8ae8'], [9, 15, '#ff8ae8'], [8, 15, '#0c0618'], [6, 17, '#c87aff'], [10, 17, '#c87aff']], pads: pads('#c87aff', '#6a34b8', '#2a1450', '#ff8ae8') },
  a9: { cloth: { t: '#54347c', T: '#2c1a44', g: '#ffd84a', G: '#b07010', b: '#3a2458', o: '#1e1230' }, glove: ['#ffd84a', '#b07010'], body: [...chest('#ffc0c8', '#ff2a48'), ...skirt('#ffd84a')], pads: join(pads('#ffe890', '#7a50b0', '#3a2458', '#ffd84a'), horns('#fff0a0', '#ffcf3f')) },
};
