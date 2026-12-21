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

// Body rows start at (10, 10) in the 32px sprite. Dots keep the original
// pixels. Mapping positions avoids relying on the browser's RGB conversion.
const body = [
  '..221.122..',
  '.2100.0012.',
  '02110001120',
  '11221112211',
  '11111111111',
  '11111111111',
  '11.11111.11',
  '0..11111..0',
  '.011111110.',
];

export function loadSprites() {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, 32, 32);
    const pixels = ctx.getImageData(0, 0, 32, 32);
    const data = pixels.data;
    for (const color of colors) {
      if (color === 'Meadow') continue;
      for (const [y, row] of body.entries()) {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === '.') continue;
          const i = ((y + 10) * canvas.width + x + 10) * 4;
          const rgb = shades[color][Number(row[x])];
          data[i] = rgb >> 16;
          data[i + 1] = (rgb >> 8) & 255;
          data[i + 2] = rgb & 255;
        }
      }
      ctx.putImageData(pixels, 0, 0);
      document.documentElement.style.setProperty(`--sprite-${color}`, `url("${canvas.toDataURL()}")`);
    }
  };
  image.src = '/junimo.png';
  return () => { image.onload = null; };
}
