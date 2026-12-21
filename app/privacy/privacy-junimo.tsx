'use client';

import { useLayoutEffect } from 'react';
import { loadSprites } from '../junimo-colors';

export function PrivacyJunimo() {
  useLayoutEffect(loadSprites, []);
  return <span className="junimo" aria-hidden="true" />;
}
