import type { ReactNode } from 'react';
import '@fontsource-variable/sour-gummy';
import '@fontsource/jersey-15';
import './globals.css';

export const metadata = {
  title: 'Junimo Assistant',
  description: 'A conversational guide for Stardew Valley players.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
