// Shadow, midtone and highlight from the supplied 32 × 32 sprite.
const shades = {
  Meadow: [0x2e7d32, 0x4caf50, 0x00e676],
  Strawberry: [0xb5355b, 0xf06784, 0xffadb0],
  Honey: [0xb97016, 0xf4b633, 0xffe980],
  Tangerine: [0xb94c1c, 0xf47d2e, 0xffbf64],
  Sky: [0x3163a1, 0x539de2, 0x96e6ff],
  Lavender: [0x67469a, 0xa583dd, 0xdcc1ff],
  Mint: [0x197862, 0x47c7a4, 0xa0ffda],
  Cherry: [0x851e3b, 0xd23246, 0xff7367],
};
export const colors = Object.keys(shades) as (keyof typeof shades)[];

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
    // Only map the three body shades. Keep the leaf, face and outline unchanged.
    const body = [];
    for (let i = 0; i < data.length; i += 4) {
      const shade = shades.Meadow.indexOf((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
      if (shade !== -1) body.push({ i, shade });
    }
    for (const color of colors) {
      if (color === 'Meadow') continue;
      for (const { i, shade } of body) {
        const rgb = shades[color][shade];
        data[i] = rgb >> 16;
        data[i + 1] = (rgb >> 8) & 255;
        data[i + 2] = rgb & 255;
      }
      ctx.putImageData(pixels, 0, 0);
      document.documentElement.style.setProperty(`--sprite-${color}`, `url("${canvas.toDataURL()}")`);
    }
  };
  image.src = '/junimo.png';
  return () => { image.onload = null; };
}
