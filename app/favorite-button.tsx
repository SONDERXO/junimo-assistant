import { useState } from 'react';
import styles from './favorite-button.module.css';

export function PixelHeart() {
  return (
    <svg className={styles.heart} aria-hidden="true" viewBox="0 0 12 11" shapeRendering="crispEdges">
      <path fill="currentColor" d="M2 0h3v1h2V0h3v1h1v1h1v4h-1v1h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1V6H0V2h1V1h1Z" />
      <path fill="var(--heart-fill, var(--heart-empty, #fcffed))" d="M2 1h3v1h2V1h3v1h1v3h-1v1H9v1H8v1H7v1H5V8H4V7H3V6H2V5H1V2h1Z" />
      <path fill="#fcffed" d="M2 2h2v1H3v1H2Z" />
    </svg>
  );
}

type Props = { name: string; favorite: boolean; onToggle: () => void };

export function FavoriteButton({ name, favorite, onToggle }: Props) {
  const [pop, setPop] = useState(false);

  return (
    <button type="button" className={styles.favorite} aria-label={`Favorite ${name}`}
      aria-pressed={favorite} data-pop={pop} onAnimationEnd={() => setPop(false)}
      onClick={() => {
        setPop(!favorite);
        onToggle();
      }}>
      <PixelHeart />
    </button>
  );
}
