import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { seedLabel } from '../crops';
import type { CropSeason, CropSeed } from '../crop-catalog';
import { Icon } from '../icons';
import { CropIcon } from './crop-icon';
import { NumberField } from './number-field';
import styles from './planner.module.css';

export type AddedSeed = { id: string; crop: CropSeed; custom?: boolean };

export function SeedPicker({ season, options, onAdd }: {
  season: CropSeason;
  options: CropSeed[];
  onAdd: (seed: AddedSeed) => void;
}) {
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState(false);
  const [notice, setNotice] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const matches = options.filter((crop) =>
    `${seedLabel(crop)} ${crop.name}`.toLowerCase().includes(query.trim().toLowerCase()));

  function addSeed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    setNotice(`Added ${name}.`);
    setCustom(false);
  }

  return (
    <details className={styles.picker}>
      <summary><Icon name="sprout" /><span>Add seed</span><Icon name="chevron" /></summary>
      {custom ? (
        <form onSubmit={addSeed}>
          <div className={styles.fields}>
            <div><label htmlFor="custom-name">Name</label><input id="custom-name" name="name" autoFocus required maxLength={80} pattern=".*\S.*" /></div>
            <div><label htmlFor="custom-price">Price per seed (g)</label><NumberField id="custom-price" name="price" label="seed price" min={0} max={99999999} required /></div>
            <div><label htmlFor="custom-days">Days to first harvest</label><NumberField id="custom-days" name="days" label="days to harvest" min={1} max={112} required /></div>
            <div><label htmlFor="custom-sale">Sale price per item (g)</label><NumberField id="custom-sale" name="sale" label="sale price" min={0} max={99999999} required /></div>
            <div><label htmlFor="custom-yield">Items per harvest</label><NumberField id="custom-yield" name="yield" label="items per harvest" min={1} max={999} defaultValue="1" required /></div>
            <div><label htmlFor="custom-regrowth">Days between harvests (optional)</label><NumberField id="custom-regrowth" name="regrowth" label="days between harvests" min={1} max={112} /></div>
          </div>
          <div className="actions">
            <button type="button" onClick={() => setCustom(false)}>Back to seeds</button>
            <button type="submit">Add custom seed</button>
          </div>
        </form>
      ) : (
        <div className={styles.pickerBody}>
          <label htmlFor="planner-seed-search">Find a seed</label>
          <input id="planner-seed-search" ref={search} type="search" value={query}
            placeholder="Search by seed or crop" onChange={(event) => setQuery(event.target.value)} />
          {matches.length ? (
            <ul className={styles.seedList} aria-label="Matching seeds">
              {matches.map((crop) => (
                <li key={crop.name}>
                  <button type="button" onClick={() => {
                    onAdd({ id: crop.name, crop });
                    setNotice(`Added ${seedLabel(crop)}.`);
                    search.current?.focus({ preventScroll: true });
                  }}>
                    <CropIcon name={crop.name} size={28} />
                    <span>{seedLabel(crop)}</span><Icon name="add" />
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className={styles.note}>No matching seeds left to add.</p>}
          <div className="actions"><button type="button" onClick={() => setCustom(true)}>Custom seed</button></div>
        </div>
      )}
      <p className={styles.pickerStatus} role="status">{notice}</p>
    </details>
  );
}
