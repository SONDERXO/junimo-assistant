import { useEffect, useLayoutEffect, useState } from 'react';
import { colors, loadSprites } from './junimo-colors';
import styles from './customization.module.css';

const palettes = ['Junimo', 'Spring', 'Summer', 'Autumn', 'Winter', 'Midnight'] as const;
const recommended = {
  Junimo: 'Meadow', Spring: 'Strawberry', Summer: 'Mint',
  Autumn: 'Tangerine', Winter: 'Lavender', Midnight: 'Honey',
} as const;
const legacy = new Map<string, typeof colors[number]>([
  ['Green', 'Meadow'], ['Gold', 'Honey'], ['Rose', 'Strawberry'], ['Blue', 'Sky'], ['Lilac', 'Lavender'],
]);
type Appearance = { palette: typeof palettes[number]; color: typeof colors[number] };
const defaults: Appearance = { palette: 'Junimo', color: 'Meadow' };
const key = 'junimo.appearance.v1';

function apply({ palette, color }: Appearance) {
  document.documentElement.dataset.palette = palette;
  document.documentElement.dataset.junimo = color;
}

export function useAppearance() {
  const [saved, setSaved] = useState(defaults);
  useEffect(loadSprites, []);
  useLayoutEffect(() => {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? 'null');
      const color = legacy.get(value?.color) ?? value?.color;
      if (palettes.includes(value?.palette) && colors.includes(color)) {
        const restored = { palette: value.palette, color };
        apply(restored);
        setSaved(restored);
      }
    } catch {
      // Invalid or inaccessible preferences leave the default theme in place.
    }
  }, []);

  function save(next: Appearance) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      return false;
    }
    apply(next);
    setSaved(next);
    return true;
  }
  return { saved, save };
}

function PaletteIcon() {
  return (
    <svg className="icon" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="currentColor" d="M5 1h6v1h2v2h2v6h-2v1H9v2h1v2H5v-1H3v-2H1V5h1V3h3Z" />
      <path fill="#ffc982" d="M5 2h6v1h1v2h2v4h-2v1H8v4H5v-1H4v-2H2V5h1V4h2Z" />
      <path fill="#b63545" d="M4 5h2v2H4Z" />
      <path fill="#558040" d="M7 3h2v2H7Z" />
      <path fill="#346895" d="M10 6h2v2h-2Z" />
      <path fill="currentColor" d="M4 9h2v2H4Z" />
    </svg>
  );
}

export function Customization({ saved, save, onBack }: ReturnType<typeof useAppearance> & { onBack: () => void }) {
  const [draft, setDraft] = useState(saved);
  const [message, setMessage] = useState('');
  const dirty = draft.palette !== saved.palette || draft.color !== saved.color;

  function preview(next: Appearance) {
    setDraft(next);
    setMessage('');
  }

  return (
    <main className={`planner-view ${styles.page}`} aria-labelledby="custom-title">
      <header className="history-header">
        <h1 id="custom-title"><PaletteIcon />Customization</h1>
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      <div className={styles.layout}>
        <div className={styles.controls}>
          <h2 id="palettes">Color palette</h2>
          <div className={styles.palettes} role="group" aria-labelledby="palettes">
            {palettes.map(palette => (
              <button key={palette} aria-pressed={draft.palette === palette} onClick={() => preview({ ...draft, palette })}>
                <span data-palette={palette} aria-hidden="true"><i /><i /><i /><i /></span>
                {palette}
              </button>
            ))}
          </div>
          <h2 id="colors">Junimo color</h2>
          <div className={styles.colors} role="group" aria-labelledby="colors">
            {colors.map(color => (
              <button key={color} aria-pressed={draft.color === color} onClick={() => preview({ ...draft, color })}>
                <span className="junimo" data-junimo={color} aria-hidden="true" />
                {color}
              </button>
            ))}
          </div>
          <p className={styles.tip}><strong>{recommended[draft.palette]}</strong> pairs well with {draft.palette}.</p>
        </div>
        <section className={styles.preview}>
          <h2>Live preview</h2>
          <div className={styles.sample} data-palette={draft.palette} data-junimo={draft.color} aria-hidden="true">
            <div>Junimo Assistant</div>
            <span className="junimo" />
            <strong>How can I help?</strong>
            <b>Crop Planner</b>
            <p>Ask Junimo anything…</p>
          </div>
        </section>
      </div>
      <footer className={styles.footer}>
        <button onClick={() => preview(defaults)}>Reset to default</button>
        <span role="status">{message || (dirty ? 'Unsaved changes' : '')}</span>
        <div className="actions">
          <button disabled={!dirty} onClick={() => setMessage(save(draft) ? 'Saved in this browser.' : 'Could not save in this browser.')}>
            Save changes
          </button>
        </div>
      </footer>
    </main>
  );
}
