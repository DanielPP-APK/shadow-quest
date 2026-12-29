// The hat or helmet that comes with each armor. `top` is the row of the first line, counted from the top of the
// hero's art. 1 to 4 run from light to dark, g G trim, x jewel, w W fur, c C the class colour, k outline.
const flap = ['...k233kkkkkkkkk..', '...k233k', '...k233k', '....k33k', '.....kk'];
export const HAT_ART = {
  a1: { // straw hat
    top: -3, colors: { 1: '#fff0b0', 2: '#ecc868', 3: '#c4943c', 4: '#8a6426' },
    rows: ['......kkkkkk', '.....k122223k', '....k12222233k', '....k12222233k', '....kccccccCCk', '.kkkkccccccCCkkkk', 'k1122222222233334k', '.kkkkkkkkkkkkkkkk'],
  },
  a2: { // leather cap with a feather
    top: -4, colors: { 1: '#d8a068', 2: '#a86c40', 3: '#74452a', 4: '#4c2c1c', g: '#ffcf3f', G: '#8a5a20' },
    rows: ['..kk', '.kcck', '.kccCk.kkkkkk', '..kcCkk112222kk', '...kCk112222233k', '...k11222222233k', '...k12222222233k', '...kgGgGgGgGgGgk', ...flap],
  },
  a3: { // ranger hat
    top: -4, colors: { 1: '#9a98f0', 2: '#5450b0', 3: '#3a3788', 4: '#242260', g: '#e0e4ff', G: '#8a94c0' },
    rows: ['.kkk', 'k1cckkkkk', '.k1cck1122kkk', '..kk1cc2222233kk', '...k12cc22222333k', '...k122222222333k', '..kgggggggggggGGk', '.k112222222223334k', '..kkkkkkkkkkkkkkk'],
  },
  a4: { // horned helmet
    top: -4, colors: { 1: '#ff9a5a', 2: '#c03c24', 3: '#7a1c18', 4: '#4a1010', g: '#ffe0a0', G: '#c88a40', x: '#ffb030' },
    rows: ['.kk............kk', 'kggk..........kggk', 'kgGk..kkkkkk..kGgk', 'kgGGkk112223kkGGgk', '.kGGk12222333kGGk', '..kk1222222333kk', '...k12222222333k', '...kx3x3x3x3x3xk', ...flap],
  },
  a5: { // knight's helmet with a plume
    top: -6, colors: { 1: '#fffbe0', 2: '#f0c040', 3: '#b07818', 4: '#6a4210', g: '#e0405a', G: '#8a1838', x: '#c87aff' },
    rows: ['.....kkkkk', '...kkccccckk', '..kccCCCCccck', '.kccCkkkkkkCck', '.kcCkk122223kkk', '.kcCk12222233k', '.kcCk112222233k', '..kkk1222222333k', '...k1222xx22333k', '...kggggxxggggGk', ...flap],
  },
  a6: { // crystal crown helmet
    top: -5, colors: { 1: '#ffffff', 2: '#7ae0ee', 3: '#2f9ab8', 4: '#184a5c', g: '#dca8ff', G: '#8a58c0', x: '#ff8af0' },
    rows: ['.........k', '.....k..k1k..k', '....k1kk12kkk1k', '....k12k12k212k', '....k1221222233k', '...k12122122333k', '...k12222222333k', '...kggggxxggggGk', '...kGGGGxxGGGGGk', ...flap.slice(1)],
  },
  a7: { // fur hat
    top: -4, colors: { 1: '#d8f0ff', 2: '#7ab8ec', 3: '#4a88c8', 4: '#2c5684', w: '#ffffff', W: '#c4d8ea' },
    rows: ['.......kkk', '......kwwWk', '.....kkwWWkkk', '....k112222233k', '...k11222222333k', '...k12222222333k', '..kwwwwwwwwwwwwWk', '..kwwWwwwWwwwWwWk', '...kwwWkkkkkkkkk', '...kwwWk', '...kwwWk', '...kwWWk', '....kkk'],
  },
  a8: { // wizard hat
    top: -8, colors: { 1: '#a868e8', 2: '#54289a', 3: '#371a6c', 4: '#1e0e3c', g: '#ff8ae8', G: '#a83ab0', x: '#ffc8f8' },
    rows: ['..kkk', '.k122kk', '.kk1222kk', '...k12222k', '....k12223k', '....k122233k', '...k1222x333k', '...k122xxx33k', '...k1222x2333k', '...k12222223333k', '...kgggggggggGGk', 'k1122222222233334k', '.kkkkkkkkkkkkkkkk'],
  },
  a9: { // the emperor's horned crown
    top: -7, colors: { 1: '#b890e0', 2: '#54347c', 3: '#352050', 4: '#1c1030', g: '#ffd84a', G: '#b07010', x: '#ff2a48' },
    rows: ['.k..............k', 'kgk............kgk', 'kggk...k..k...kggk', 'kgGkk.kgkkgk.kkGgk', '.kgGGkkggggkkGGgk', '..kGGkgxggxgkGGk', '...kk12222233kk', '...k12222222333k', '...k1222cc22333k', '...kggggxxgggGGk', '...kGGGgxxgGGGGk', '...k2gk', '...k2gk', '...k2gk', '....kkk'],
  },
};
