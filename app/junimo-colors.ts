// Shadow, midtone and highlight from the supplied 32 × 32 sprite.
const shades = {
  Meadow: [0x2e7d32, 0x4caf50, 0x00e676],
  Strawberry: [0xbb7582, 0xe69da7, 0xfac1c3],
  Honey: [0xc39a4f, 0xe8c66d, 0xf7df97],
  Tangerine: [0xbd7953, 0xe6a271, 0xf4c493],
  Sky: [0x608fae, 0x8cbad4, 0xafd8e8],
  Lavender: [0x8976aa, 0xb4a1d1, 0xd0bfe6],
  Mint: [0x59997d, 0x86c5a5, 0xace1c1],
  Cherry: [0xa64f54, 0xd57272, 0xec9690],
};
export const colors = Object.keys(shades) as (keyof typeof shades)[];

// Opaque region of junimo.png, starting at (7, 7). Use the variant's
// highlight for the leaf. Only Meadow uses the original green artwork.
const sprite = [
  '.......LA........',
  '........A........',
  '.....#######.....',
  '....#221#122#....',
  '...#2100#0012#...',
  '..#02110001120#..',
  '..#11221112211#..',
  '.A#11111111111#A.',
  'A.#11111111111#.A',
  '..#11e11111e11#..',
  '..#0pP11111Pp0#..',
  '...#011111110#...',
  '....#########....',
  '...AA.......AA...',
];

export function loadSprites() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  for (const color of colors) {
    const [shadow, base, light] = shades[color];
    for (const mode of ['day', 'night']) {
      if (mode === 'day' && color === 'Meadow') continue;
      const dark = mode === 'night';
      const palette: Record<string, number> = {
        0: shadow, 1: base, 2: light, p: 0xf8bbd0, P: 0xf48fb1,
        L: color === 'Meadow' ? 0x8bc34a : light,
        A: dark ? light : 0, // Match the limbs and stem to the sprite's highlights.
        '#': 0,
        e: 0, // Eyes
      };
      for (const [y, row] of sprite.entries()) {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === '.') continue;
          ctx.fillStyle = '#' + palette[row[x]].toString(16).padStart(6, '0');
          ctx.fillRect(x + 7, y + 7, 1, 1);
        }
      }
      const name = '--' + mode + '-' + color;
      document.documentElement.style.setProperty(name, 'url("' + canvas.toDataURL() + '")');
    }
  }
}
