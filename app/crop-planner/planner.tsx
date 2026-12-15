'use client';

import { useState } from 'react';
import { planSpringCrops, springDays, springReference } from '../spring-crops';
import styles from './planner.module.css';

const fields = [
  { key: 'day', label: 'Planting day', min: 1, max: springDays, hint: `Spring day 1–${springDays}` },
  { key: 'budget', label: 'Seed budget', min: 0, max: 99999999, hint: 'Gold available for seeds' },
  { key: 'tiles', label: 'Available tiles', min: 1, max: 10000, hint: 'Space you have for planting' },
] as const;

const gold = new Intl.NumberFormat('en-US');

export function CropPlanner({ hidden, onBack }: { hidden: boolean; onBack: () => void }) {
  const [values, setValues] = useState({ day: '1', budget: '500', tiles: '24' });
  const invalidFields = fields.filter(({ key, min, max }) => {
    const value = Number(values[key]);
    return values[key] === '' || !Number.isInteger(value) || value < min || value > max;
  });
  const plans = invalidFields.length === 0 ? planSpringCrops(Number(values.day), Number(values.budget), Number(values.tiles)) : [];

  return (
    <main className="planner-view" hidden={hidden} aria-labelledby="planner-title">
      <header className="history-header">
        <h1 id="planner-title">Spring Crop Planner</h1>
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      <section className={styles.setup} aria-label="Planting details">
        <div className={styles.fields}>
          {fields.map(({ key, label, min, max, hint }) => {
            const invalid = invalidFields.some((field) => field.key === key);
            return (
              <div key={key}>
                <label htmlFor={`planner-${key}`}>{label}</label>
                <input id={`planner-${key}`} type="number" inputMode="numeric" min={min} max={max} step="1" value={values[key]}
                  aria-invalid={invalid || undefined} aria-describedby={`planner-${key}-hint`}
                  onChange={(event) => setValues({ ...values, [key]: event.target.value })} />
                <small id={`planner-${key}-hint`}>{invalid ? `Enter a whole number from ${gold.format(min)} to ${gold.format(max)}.` : hint}</small>
              </div>
            );
          })}
        </div>
      </section>
      <p className={styles.note}>Each card shows a separate planting using seeds from Pierre’s. Results update as you type.</p>
      <div className={styles.results}>
        {plans.map((plan) => (
          <section className={styles.card} key={plan.name} aria-label={plan.name}>
            <h2>{plan.name}</h2>
            <p>{plan.seedPrice}g per seed · {plan.growthDays} days to grow</p>
            {plan.harvestDay > springDays ? (
              <p>Too late this spring. Plant by day {springDays - plan.growthDays}.</p>
            ) : plan.quantity === 0 ? (
              <p>Budget is too low to buy one seed.</p>
            ) : (
              <dl>
                <div><dt>Shopping list</dt><dd>{plan.quantity} seeds</dd></div>
                <div><dt>Seed cost</dt><dd>{gold.format(plan.cost)}g</dd></div>
                <div><dt>Gold left</dt><dd>{gold.format(plan.goldLeft)}g</dd></div>
                <div><dt>Harvest</dt><dd>Spring {plan.harvestDay}</dd></div>
                <div className={styles.profit}><dt>Base profit</dt><dd>{gold.format(plan.profit)}g</dd></div>
              </dl>
            )}
            <a className={styles.source} href={plan.source} target="_blank" rel="noreferrer">{plan.name} on the wiki</a>
          </section>
        ))}
      </div>
      <p className={styles.note}>Estimates assume daily watering, standard growth, normal quality, and one crop per plant. Extra potatoes aren’t counted. <a href={springReference} target="_blank" rel="noreferrer">Stardew Valley Wiki</a></p>
    </main>
  );
}
