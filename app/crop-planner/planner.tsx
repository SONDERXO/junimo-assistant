'use client';

import { useState } from 'react';
import { cropSeasons, planCrops, powdermelonSeedsReference, seasonDays, seasons } from '../crops';
import type { CropSeason } from '../crops';
import { Icon } from '../icons';
import styles from './planner.module.css';

const defaults = { day: '1', budget: '500', ownedSeeds: '0', tiles: '24' };

const gold = new Intl.NumberFormat('en-US');

export function CropPlanner({ hidden, onBack }: { hidden: boolean; onBack: () => void }) {
  const [season, setSeason] = useState<CropSeason>('spring');
  const [seasonInputs, setSeasonInputs] = useState<Partial<Record<CropSeason, typeof defaults>>>({});
  const values = seasonInputs[season] ?? defaults;
  const { label, reference } = cropSeasons[season];
  const winter = season === 'winter';
  const fields = [
    { key: 'day', label: 'Planting day', min: 1, max: seasonDays, hint: `${label} day 1–${seasonDays}` },
    winter ? { key: 'ownedSeeds', label: 'Seeds on hand', min: 0, max: 10000, hint: 'Powdermelon seeds you already have' }
      : { key: 'budget', label: 'Seed budget', min: 0, max: 99999999, hint: 'Gold available for seeds' },
    { key: 'tiles', label: 'Available tiles', min: 1, max: 10000, hint: 'Space you have for planting' },
  ] as const;
  const invalidFields = fields.filter(({ key, min, max }) => {
    const value = Number(values[key]);
    return values[key] === '' || !Number.isInteger(value) || value < min || value > max;
  });
  const plans = invalidFields.length === 0 ? planCrops(season, {
    day: Number(values.day), budget: Number(values.budget), tiles: Number(values.tiles), ownedSeeds: Number(values.ownedSeeds),
  }) : [];

  return (
    <main className="planner-view" hidden={hidden} aria-labelledby="planner-title">
      <header className="history-header">
        <h1 id="planner-title">Crop Planner</h1>
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      <div className={styles.seasons} role="group" aria-label="Planting season">
        {seasons.map((option) => (
          <button key={option} type="button" data-season={option} aria-pressed={season === option}
            onClick={() => setSeason(option)}>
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
                <input id={`planner-${key}`} type="number" inputMode="numeric" min={min} max={max} step="1" value={values[key]}
                  aria-invalid={invalid || undefined} aria-describedby={`planner-${key}-hint`}
                  onChange={(event) => setSeasonInputs({ ...seasonInputs, [season]: { ...values, [key]: event.target.value } })} />
                <small id={`planner-${key}-hint`}>{invalid ? `Enter a whole number from ${gold.format(min)} to ${gold.format(max)}.` : hint}</small>
              </div>
            );
          })}
        </div>
      </section>
      <p className={styles.note}>{winter ? (
        <>Powdermelon requires Stardew Valley 1.6 or later. <a href={powdermelonSeedsReference} target="_blank" rel="noreferrer">Where to find seeds</a></>
      ) : 'Compare one planting per crop using seeds from Pierre’s. Results update as you type.'}</p>
      <div className={styles.results}>
        {plans.map((plan) => (
          <section className={styles.card} key={plan.name} aria-label={plan.name}>
            <h2>{plan.name}</h2>
            <p>{plan.seedPrice === null ? 'Seeds on hand' : `${plan.seedPrice}g per seed`} · {plan.growthDays} days to grow</p>
            {plan.harvestDay > seasonDays ? (
              <p>Too late this season. Plant by day {seasonDays - plan.growthDays}.</p>
            ) : plan.quantity === 0 ? (
              <p>{winter ? 'Enter how many seeds you have to see a plan.' : 'Budget is too low to buy one seed.'}</p>
            ) : (
              <dl>
                <div><dt>{winter ? 'Plant' : 'Shopping list'}</dt><dd>{plan.quantity} seeds</dd></div>
                {plan.cost !== null && <div><dt>Seed cost</dt><dd>{gold.format(plan.cost)}g</dd></div>}
                {plan.goldLeft !== null && <div><dt>Gold left</dt><dd>{gold.format(plan.goldLeft)}g</dd></div>}
                <div><dt>Harvest</dt><dd>{label} {plan.harvestDay}</dd></div>
                <div className={styles.profit}><dt>{winter ? 'Base sale value' : 'Base profit'}</dt><dd>{gold.format(plan.value)}g</dd></div>
              </dl>
            )}
            <a className={styles.source} href={plan.source} target="_blank" rel="noreferrer">{plan.name} on the wiki</a>
          </section>
        ))}
      </div>
      <p className={styles.note}>Estimates assume daily watering, standard growth, normal quality, and one crop per plant.{season === 'spring' && ' Extra potatoes aren’t counted.'} <a href={reference} target="_blank" rel="noreferrer">Stardew Valley Wiki</a></p>
    </main>
  );
}
