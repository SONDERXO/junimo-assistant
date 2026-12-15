import type { ReactNode } from 'react';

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
