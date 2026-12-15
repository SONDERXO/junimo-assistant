import { useState } from 'react';
import type { FormEvent } from 'react';
import { seedLabel } from '../crops';
import type { CropSeason, CropSeed } from '../crop-catalog';
import styles from './planner.module.css';

export type AddedSeed = { id: string; crop: CropSeed; custom?: boolean };

export function SeedPicker({ season, options, onAdd }: {
  season: CropSeason;
  options: CropSeed[];
  onAdd: (seed: AddedSeed) => void;
}) {
  const [choice, setChoice] = useState('');

  function addSeed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (choice === 'custom') {
      const fields = new FormData(event.currentTarget);
      const name = String(fields.get('name') ?? '').trim();
      if (!name) return;

      onAdd({
        id: crypto.randomUUID(),
        custom: true,
        crop: {
          name,
          seedName: name,
          seasons: [season],
          seedPrice: Number(fields.get('price')),
          growthDays: Number(fields.get('days')),
          salePrice: Number(fields.get('sale')),
          regrowth: Number(fields.get('regrowth')) || undefined,
          yield: Number(fields.get('yield')),
        },
      });
    } else {
      const crop = options.find(({ name }) => name === choice);
      if (!crop) return;
      onAdd({ id: crop.name, crop });
    }
    setChoice('');
  }

  return (
    <details className={styles.picker}>
      <summary>Add seed</summary>
      <form onSubmit={addSeed}>
        <label htmlFor="planner-seed">Seed to compare</label>
        <select id="planner-seed" value={choice} onChange={(event) => setChoice(event.target.value)}>
          <option value="">Choose a seed</option>
          {options.map((crop) => <option key={crop.name} value={crop.name}>{seedLabel(crop)}</option>)}
          <option value="custom">Custom seed</option>
        </select>
        {choice === 'custom' && (
          <div className={styles.fields}>
            <label>Name<input name="name" required maxLength={80} /></label>
            <label>Price per seed (g)<input name="price" type="number" min="0" max="99999999" step="1" required /></label>
            <label>Days to first harvest<input name="days" type="number" min="1" max="112" step="1" required /></label>
            <label>Sale price per item (g)<input name="sale" type="number" min="0" max="99999999" step="1" required /></label>
            <label>Items per harvest<input name="yield" type="number" min="1" max="999" step="1" defaultValue="1" required /></label>
            <label>Days between harvests (optional)<input name="regrowth" type="number" min="1" max="112" step="1" /></label>
          </div>
        )}
        <div className="actions"><button type="submit" disabled={!choice}>Add to comparison</button></div>
      </form>
    </details>
  );
}
