// Hair for heroes who wear nothing on the head. Letters use the hero's own palette: h H j hair, l its shine, k outline.
// `top` is the row of the first line, counted from the top of the hero's art.
export const HAIR_ART = {
  warrior: { // short and spiky
    shine: '#6d4c3c', top: -2,
    rows: ['.......k..kk..k', '.....kkhkkhhkkhk', '...kkhhhhhhhhhHk', '....khhlllhhhhhHHk', '..kkhllhhhhhhhhhHk', '..khhhhhHhhhHhhhHk', '...khhj', '...kHhj'],
  },
  mage: { // long, over the back
    shine: '#dcd6e4', top: -1,
    rows: ['......kkkkkkk', '....kkhhhhhhhkk', '...khhhlllhhhhHk', '..khhllhhhhhhhhHk', '..khhhhhHhhhHhhHk', '..khhhH', '..khhhH', '..khhhH', '..khhHj', '..khhHj', '..khhHj', '...khHj', '...khHk', '...kkkk'],
  },
  healer: { // a small bun
    shine: '#b08a54', top: -3,
    rows: ['..kkkk', '.khlhHk', '.khhhHkkkkkkk', '.kHhHkhhhhhhhkk', '..kkkhhlllhhhhHk', '...khhllhhhhhhhHk', '...khhhhHhhhHhhHk', '...khhHj', '...khhHj'],
  },
};
