import { makeCanvas } from '../../render/Pixels.js';

const COLORS = { k: '#0a090e', w: '#e6dfc8', s: '#8a8c96', d: '#3b3a44', g: '#b08f45', o: '#e0601a', r: '#c01426', m: '#5c0408', b: '#46507a', c: '#8ad4e8', p: '#c46bff', v: '#5a2c90', n: '#4c3a2c', e: '#7ad06a', y: '#ffc050' };
const ART = {
  sword: ['........sw', '.......swr', '......swr.', '.....swd..', 'g...swd...', 'gg.swd....', '.ggsd.r...', '..gg......', '.n.gg...r.', 'r.........'],
  spin: ['..rrrrr...', '.rr...rrw.', 'rr..m...rw', 'r..mm....r', 'r.wwssd..r', 'r..dsswwm.', 'r....mm..r', 'wr...m..rr', '.wrr...rr.', '...rrrrr..'],
  shield: ['.sssssssd.', 'sddddddddk', 'sdwwwwwwdk', 'sdwkwwkwdk', 'sdwkwwkwdk', 'sddwkkwddk', '.sdwwwwdk.', '.sdkwkwdk.', '..sddddk..', '...dkkk...'],
  quake: ['...o......', '..oo...o..', '..oy..oo..', '.ooy.oyo..', '.oyyooyoo.', 'ooywyyywoo', 'nnmoyyomnn', 'nkkmoomkkn', 'nnkkmmkknn', 'dnnkkkknnd'],
  spark: ['.....p....', '.p...p..p.', '..p.vpv...', '...vppvp..', '.pvpwwpv..', 'pppwwwwppp', '..vpwwpvp.', '..pvppv...', '.p..vp.p..', '....p.....'],
  fire: ['....r.....', '...rr..r..', '.r.ror.rr.', '.rrroorrr.', '.roowwoor.', 'rrowkkwoor', 'roowwwwoor', 'rrowkkwyor', '.rrowwoyr.', '..mrrrrm..'],
  frost: ['....c.....', '.c..w..c..', '..c.c.c...', '..bcwcb...', 'cwcwkwcwc.', '..bcwcb...', '..c.c.c...', '.c..w..c..', '....c.....', '....b.....'],
  meteor: ['.......r.o', '.....rroo.', '....rooyo.', '...royyo..', '.nnnooor..', 'nwwnnor...', 'nkwknnr...', 'nwwwnn....', 'nkwknn....', '.nnnn.....'],
  heal: ['....e.....', '...eee....', '...ewe....', '.e.ewe.e..', 'eeewwwee..', 'ewwwwwwwe.', 'eeewwweee.', '.e.ewe.e..', '...ewe....', '...eee....'],
};
const urls = {};
export function iconImage(name) {
  if (urls[name]) return urls[name];
  const c = makeCanvas(10, 10);
  const ctx = c.getContext('2d');
  ART[name].forEach((row, y) => [...row].forEach((ch, x) => {
    if (!COLORS[ch]) return;
    ctx.fillStyle = COLORS[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
  return (urls[name] = c.toDataURL());
}
