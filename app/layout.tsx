import type { ReactNode } from 'react';
import { appearanceKey, palettes } from './appearance';
import { colors } from './junimo-colors';
import '@fontsource-variable/sour-gummy';
import '@fontsource/jersey-15';
import './themes.css';
import './globals.css';

export const metadata = {
  title: 'Junimo Assistant',
  description: 'A conversational guide for Stardew Valley players.',
};

// Restore both attributes before the browser paints the default palette and sprite.
const restoreAppearance = `
  try {
    const saved = JSON.parse(localStorage.getItem(${JSON.stringify(appearanceKey)}));
    if (saved && ${JSON.stringify(palettes)}.includes(saved.palette)) {
      const legacy = { Green: 'Meadow', Gold: 'Honey', Rose: 'Strawberry', Blue: 'Sky', Lilac: 'Lavender' };
      const color = legacy[saved.color] ?? saved.color;
      if (${JSON.stringify(colors)}.includes(color)) {
        document.documentElement.dataset.palette = saved.palette;
        document.documentElement.dataset.junimo = color;
      }
    }
  } catch {}
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreAppearance }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
