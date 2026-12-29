import { makeCanvas } from '../../render/Pixels.js';

const COLORS = { w: '#ffffff', s: '#c3cddb', d: '#79819a', g: '#ffcf3f', o: '#e0702e', r: '#ee4055', b: '#4a90e8', c: '#9be8ff', p: '#bf94ff', v: '#7a3fd6', n: '#8a5f3c', e: '#8ff0a8' };
const ART = {
  sword: ['........ww', '.......wsw', '......wsw.', '.....wsw..', 'g...wsw...', 'gg.wsw....', '.ggsw.....', '..gg......', '.n.gg.....', 'n.........'],
  spin: ['...gggg...', '.gg....gg.', '.g......g.', 'g...ww...g', '...wssw..g', 'g..wssw...', 'g...ww...g', '.g......g.', '.gg....gg.', '...gggg...'],
  shield: ['.ssssssss.', 'sbbbwwbbbs', 'sbbbwwbbbs', 'sbwwwwwwbs', 'sbwwwwwwbs', 'sbbbwwbbbs', '.sbbwwbbs.', '.sbbbbbbs.', '..sbbbbs..', '...ssss...'],
  quake: ['....oo....', '....oo....', '..o.oo.o..', '..oo..oo..', '...oooo...', 'g...oo...g', 'gg......gg', 'ngg.nn.ggn', 'nnnndnnnnn', 'nndnnnndnn'],
  spark: ['.....p....', '.....p....', '..p..p..p.', '...ppwpp..', '....www...', '.ppwwwwwpp', '....www...', '...ppwpp..', '..p..p..p.', '.....p....'],
  fire: ['....r.....', '....rr....', '..r.orr...', '..rrooor..', '.rroogor.r', '.roogggorr', 'rrogggggor', 'rroggwggor', '.rrogwgor.', '..rrrrrr..'],
  frost: ['....c.....', '.c..c..c..', '..c.c.c...', '...cwc....', 'ccccwcccc.', '...cwc....', '..c.c.c...', '.c..c..c..', '....c.....', '..........'],
  meteor: ['........oo', '......ooo.', '....oogo..', '...oggo...', '..rrrgo...', '.rnnnro...', 'rnndnnr...', 'rnnnnnr...', 'rndnnr....', '.rrrr.....'],
  heal: ['...eeee...', '...ewwe...', '...ewwe...', 'eeeewweeee', 'ewwwwwwwwe', 'ewwwwwwwwe', 'eeeewweeee', '...ewwe...', '...ewwe...', '...eeee...'],
  hp: ['....nn....', '...snns...', '....ss....', '....ss....', '...s..s...', '..srrrrs..', '.srrwrrrs.', '.srwrrrrs.', '.srrrrrrs.', '..ssssss..'],
  mp: ['....nn....', '...snns...', '....ss....', '....ss....', '...s..s...', '..sbbbbs..', '.sbbwbbbs.', '.sbwbbbbs.', '.sbbbbbbs.', '..ssssss..'],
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
