'use client';

import { useId, useState } from 'react';
import { cropSeasons, cropSource, planCrop, recommendedCrops, seasonDays, seasons } from '../crops';
import { cropCatalog } from '../crop-catalog';
import type { CropSeed } from '../crop-catalog';
import { loadFarmDate } from '../farm-date';
import { Icon } from '../icons';
import { CropIcon } from './crop-icon';
import { NumberField } from './number-field';
import { SeedPicker } from './seed-picker';
import { defaultInputs, readPlan, writePlan } from './saved-plan';
import type { SavedPlan } from './saved-plan';
import { ToolTitle } from '../tool-title';
import { useOtherTabs } from '../use-other-tabs';
import styles from './planner.module.css';

const storageKey = 'junimo.planner.v1';

const gold = new Intl.NumberFormat('en-US');

function loadPlan() {
  const farmDate = loadFarmDate();
  try { return readPlan(localStorage.getItem(storageKey), farmDate, cropCatalog); }
  catch { return readPlan(null, farmDate, cropCatalog); }
}

export function CropPlanner({ onBack }: { onBack: () => void }) {
  // The workspace mounts this view on navigation.
  const [plan, setPlan] = useState(loadPlan);
  useOtherTabs(() => setPlan(loadPlan()));
  const [saveFailed, setSaveFailed] = useState(false);
  const { season, inputs, added: addedSeeds, inventory } = plan;
  const values = inputs[season] ?? defaultInputs;
  const { label, reference } = cropSeasons[season];
  const winter = season === 'winter';
  const added = addedSeeds[season] ?? [];
  const needsBudget = !winter || added.some(({ crop }) => crop.seedPrice !== null);
  const fields = [
    { key: 'day', label: 'Planting day', min: 1, max: seasonDays, hint: `${label} day 1–${seasonDays}` },
    ...(needsBudget ? [{ key: 'budget', label: 'Seed budget', min: 0, max: 99999999, hint: 'Gold available for seeds' } as const] : []),
    { key: 'tiles', label: 'Available tiles', min: 1, max: 10000, hint: 'Space you have for planting' },
  ] as const;
  const invalidFields = fields.filter(({ key, min, max }) => {
    const value = Number(values[key]);
    return values[key] === '' || !Number.isInteger(value) || value < min || value > max;
  });
  const plot = { day: Number(values.day), budget: Number(values.budget), tiles: Number(values.tiles) };
  const recommended = invalidFields.length ? [] : recommendedCrops(season, plot);
  const topPicks = recommended.map((crop, index) => ({ crop, rank: index + 1 }))
    .filter(({ crop }) => !added.some(({ id }) => id === crop.name));
  const options = cropCatalog.filter((crop) => crop.seasons.includes(season) && !added.some(({ id }) => id === crop.name))
    .sort((a, b) => (a.seedName ?? a.name).localeCompare(b.seedName ?? b.name));

  function update(change: Partial<SavedPlan>) {
    const next = { ...plan, ...change };
    setPlan(next);
    try {
      localStorage.setItem(storageKey, writePlan(next));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }

  function setOwned(id: string, count: string | undefined) {
    update({ inventory: { ...inventory, [`${season}:${id}`]: count } });
  }

  return (
    <main className={`planner-view ${styles.planner}`} data-season={season} aria-labelledby="planner-title">
      <header className="history-header">
        <ToolTitle tool="planner" />
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      {saveFailed && <p role="alert">This browser couldn’t save your plan. It’ll be lost when you leave Crop Planner.</p>}
      <div className={styles.seasons} role="group" aria-label="Planting season">
        {seasons.map((option) => (
          <button key={option} type="button" data-season={option} aria-pressed={season === option}
            onClick={() => {
              update({ season: option });
              window.scrollTo(0, 0);
            }}>
            <span><Icon name={cropSeasons[option].icon} /></span>{cropSeasons[option].label}
          </button>
        ))}
      </div>
      <section className={styles.setup} aria-label={`${label} planting details`}>
        <div className={styles.fields}>
          {fields.map(({ key, label, min, max, hint }) => {
            const invalid = invalidFields.some((field) => field.key === key);
            return (
              <div key={key}>
                <label htmlFor={`planner-${key}`}>{label}</label>
                <NumberField id={`planner-${key}`} label={label.toLowerCase()} min={min} max={max} value={values[key]}
                  aria-invalid={invalid || undefined} aria-describedby={`planner-${key}-hint`}
                  onValueChange={(next) => update({ inputs: { ...inputs, [season]: { ...values, [key]: next } } })} />
                <small id={`planner-${key}-hint`}>{invalid ? `Enter a whole number from ${gold.format(min)} to ${gold.format(max)}.` : hint}</small>
              </div>
            );
          })}
        </div>
      </section>
      <SeedPicker key={season} season={season} options={options} onAdd={(seed) => {
        if (!added.some(({ id }) => id === seed.id)) update({ added: { ...addedSeeds, [season]: [...added, seed] } });
      }} />
      {added.length > 0 && (
        <section className={styles.recommendations} aria-labelledby="comparison-title">
          <h2 id="comparison-title">Added seeds</h2>
          <div className={styles.results}>
            {added.map(({ id, crop, custom }) => (
              <CropCard key={id} crop={crop} label={label} plot={invalidFields.length ? undefined : plot} custom={custom}
                owned={inventory[`${season}:${id}`]}
                onOwned={(count) => setOwned(id, count)}
                onRemove={() => update({
                  added: { ...addedSeeds, [season]: added.filter((seed) => seed.id !== id) },
                  inventory: { ...inventory, [`${season}:${id}`]: undefined },
                })} />
            ))}
          </div>
        </section>
      )}
      <section className={styles.recommendations} aria-labelledby="recommendation-title">
        <h2 id="recommendation-title" className={styles.seasonHeading}>
          <Icon name={cropSeasons[season].icon} />Top picks for {label}
        </h2>
        <p className={styles.note}>{winter ? 'Ranked by minimum sale value per tile. Enter the seeds you have for each crop.'
          : 'Ranked by base profit through day 28 for one planting per crop.'}</p>
        {recommended.length === 0 && invalidFields.length === 0 && <p>No ranked seed fits this day, budget, and space.</p>}
        {recommended.length > 0 && topPicks.length === 0 && <p>All top picks are in Added seeds above.</p>}
        <div className={styles.results}>
          {topPicks.map(({ crop, rank }) => (
            <CropCard key={crop.name} crop={crop} label={label} plot={plot} rank={rank}
              owned={inventory[`${season}:${crop.name}`]}
              onOwned={(count) => setOwned(crop.name, count)} />
          ))}
        </div>
      </section>
      <p className={styles.note}>
        {!winter && 'Top picks use Pierre’s Year 1 stock and Strawberry Seeds on festival day. '}
        Each card uses the whole budget and plot as a separate option. Estimates use normal quality, guaranteed yields, and regrowth within this season. <a href={reference} target="_blank" rel="noreferrer">Stardew Valley Wiki</a>
      </p>
    </main>
  );
}

function CropCard({ crop, label, plot, rank, owned, custom, onOwned, onRemove }: {
  crop: CropSeed;
  label: string;
  plot?: { day: number; budget: number; tiles: number };
  rank?: number;
  owned?: string;
  custom?: boolean;
  onOwned: (count: string | undefined) => void;
  onRemove?: () => void;
}) {
  const inventoryId = useId();
  const usingInventory = owned !== undefined || crop.seedPrice === null;
  const seedCount = Number(owned ?? '0');
  const invalidCount = usingInventory && (owned === '' || !Number.isInteger(seedCount) || seedCount < 0 || seedCount > 10000);
  const plan = plot && !invalidCount ? planCrop(crop, plot, usingInventory ? seedCount : undefined) : undefined;

  return (
    <section className={styles.card} aria-label={crop.name}>
      <div className={styles.cardHeader}>
        <span className={styles.cropBadge}><CropIcon name={custom ? undefined : crop.name} size={44} /></span>
        <div>
          <h3>{rank !== undefined ? `${rank}. ${crop.name}` : crop.name}</h3>
          {crop.growthDays !== null && <p>{crop.growthDays} {crop.growthDays === 1 ? 'day' : 'days'} to first harvest</p>}
        </div>
        {onRemove && <button className={styles.remove} type="button" aria-label={`Remove ${crop.name}`} onClick={onRemove}>Remove</button>}
      </div>
      {!usingInventory && <p>{gold.format(crop.seedPrice ?? 0)}g per seed · {crop.seller ?? 'Pierre’s'}</p>}
      {onRemove && crop.seedPrice !== null && (
        <label className={styles.ownedToggle}>
          <input type="checkbox" checked={usingInventory} onChange={(event) => onOwned(event.target.checked ? '0' : undefined)} /> Use seeds on hand
        </label>
      )}
      {usingInventory && (
        <div className={styles.inventory}>
          <label htmlFor={inventoryId}>Seeds on hand</label>
          <NumberField id={inventoryId} label={`${crop.name} seeds on hand`} min={0} max={10000} value={owned ?? '0'}
            aria-invalid={invalidCount || undefined} onValueChange={onOwned} />
        </div>
      )}
      {invalidCount && <p>Enter a whole seed count from 0 to 10,000.</p>}
      {plan?.late && (
        <p>{crop.growthDays !== null && crop.growthDays < seasonDays
          ? `No harvest this season. Plant by ${label} ${seasonDays - crop.growthDays} to get an estimate.`
          : `No estimate for this season. The first harvest falls after ${label} ${seasonDays}.`}</p>
      )}
      {plan && !plan.late && plan.quantity === 0 && (
        <p>{usingInventory ? 'Enter how many seeds you own to estimate the harvest value.' : 'Your budget is too low to buy one seed, so there’s no profit estimate.'}</p>
      )}
      {plan && plan.quantity > 0 && (
        <dl>
          <div className={styles.profit}>
            <dt>{plan.value === null ? 'Sale estimate' : usingInventory ? 'Base sale value' : 'Base profit'}</dt>
            <dd>{plan.value === null ? 'Varies by harvest' : `${gold.format(plan.value)}g`}</dd>
          </div>
          <div><dt>{usingInventory ? 'Plant' : 'Shopping list'}</dt><dd>{plan.quantity} seeds</dd></div>
          {plan.cost !== null && <div><dt>Seed cost</dt><dd>{gold.format(plan.cost)}g</dd></div>}
          {plan.goldLeft !== null && <div><dt>Gold left</dt><dd>{gold.format(plan.goldLeft)}g</dd></div>}
          {plan.first !== null && <div><dt>First harvest</dt><dd>{label} {plan.first}</dd></div>}
          {plan.harvests > 1 && <div><dt>Harvests through day {plan.last}</dt><dd>{plan.harvests}</dd></div>}
        </dl>
      )}
      {usingInventory && plan && plan.quantity > 0 && plan.value !== null && (
        <p>Sale value before seed costs. The planner doesn’t know what you paid for seeds you already own.</p>
      )}
      {crop.note && <p>{crop.note}</p>}
      {!custom && <a className={styles.source} href={cropSource(crop)} target="_blank" rel="noreferrer">{crop.name} on the wiki</a>}
    </section>
  );
}
