// Which sounds belong to which map and monster.
/** ground: footsteps. bed: the wind of the place. far: heard now and then in the distance. */
export const PLACES = {
  title: { ground: 'earth', bed: 'bed.dusk', far: ['far.crow', 'far.wolf', 'far.bell'], music: 'title' },
  town: { ground: 'earth', bed: 'bed.forest', far: ['far.crow', 'far.bell', 'far.creak'], music: 'town' },
  greenwood: { ground: 'earth', bed: 'bed.forest', far: ['far.crow', 'far.wolf', 'far.creak'], music: 'forest' },
  duskfall: { ground: 'earth', bed: 'bed.dusk', far: ['far.wolf', 'far.whisper', 'far.creak', 'far.moan'], music: 'dusk' },
  emberwood: { ground: 'ash', bed: 'bed.ember', far: ['far.thunder', 'far.fall', 'far.creak'], music: 'ember' },
  keep: { ground: 'stone', bed: 'bed.hall', far: ['far.chain', 'far.bell', 'far.moan'], music: 'hall' },
  crystal: { ground: 'stone', bed: 'bed.cave', far: ['far.drip', 'far.fall', 'far.crack'], music: 'crystal' },
  frostpeak: { ground: 'snow', bed: 'bed.frost', far: ['far.wolf', 'far.crack', 'far.moan'], music: 'frost' },
  rift: { ground: 'ash', bed: 'bed.rift', far: ['far.whisper', 'far.moan', 'far.thunder'], music: 'rift' },
};

/** body: what a weapon meets. move: how it gets about, with the pixels between two sounds. */
export const BODIES = {
  slime: { body: 'flesh', move: 'drag', stride: 26 }, moss: { body: 'flesh', move: 'foot', stride: 24 },
  shade: { body: 'spirit', move: 'ghost', stride: 60 }, night: { body: 'flesh', move: 'wing', stride: 26 },
  ember: { body: 'flesh', move: 'claw', stride: 15 }, wraith: { body: 'spirit', move: 'ghost', stride: 64 },
  guard: { body: 'armor', move: 'iron', stride: 26 }, crystal: { body: 'crystal', move: 'skitter', stride: 18 },
  gem: { body: 'flesh', move: 'ghost', stride: 60 }, frost: { body: 'flesh', move: 'foot', stride: 26 },
  ice: { body: 'spirit', move: 'ghost', stride: 64 }, void: { body: 'flesh', move: 'drag', stride: 30 },
  vshade: { body: 'flesh', move: 'wing', stride: 32 },
  mosshorn: { body: 'flesh', move: 'giant', stride: 34 }, duskmaw: { body: 'flesh', move: 'giant', stride: 36 },
  magma: { body: 'crystal', move: 'giant', stride: 36 }, champion: { body: 'armor', move: 'iron', stride: 30 },
  king: { body: 'bone', move: 'giant', stride: 38 }, shardback: { body: 'crystal', move: 'giant', stride: 36 },
  queen: { body: 'crystal', move: 'skitter', stride: 24 }, warden: { body: 'armor', move: 'giant', stride: 36 },
  blizzard: { body: 'flesh', move: 'giant', stride: 40 }, sentinel: { body: 'spirit', move: 'ghost', stride: 60 },
  emperor: { body: 'armor', move: 'giant', stride: 38 }, golden: { body: 'bone', move: 'giant', stride: 34 },
};
/** Everything a kind of monster can be heard doing. */
export const soundsOf = (kind) => [`${kind}.call`, `${kind}.hurt`, `${kind}.die`, `hit.${BODIES[kind].body}`, `move.${BODIES[kind].move}`];
