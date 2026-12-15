'use client';

import { useState } from 'react';
import { planSpringCrops, springDays, springReference } from '../spring-crops';
import styles from './planner.module.css';

const fields = [
  { key: 'day', label: 'Spring planting day', min: 1, max: springDays },
  { key: 'budget', label: 'Seed budget (g)', min: 0, max: 99999999 },
  { key: 'tiles', label: 'Available tiles', min: 1, max: 10000 },
] as const;

const gold = new Intl.NumberFormat('en-US');

export default function CropPlanner() {
  const [values, setValues] = useState({ day: '1', budget: '500', tiles: '24' });
  const valid = fields.every(({ key, min, max }) => {
    const value = Number(values[key]);
    return values[key] !== '' && Number.isInteger(value) && value >= min && value <= max;
  });
  const plans = valid ? planSpringCrops(Number(values.day), Number(values.budget), Number(values.tiles)) : [];

  return (
    <main className={styles.planner}>
      <a href="/">← Back to chat</a>
      <h1>Spring Crop Planner</h1>
      <p>Compare three seeds from Pierre’s for one planting. Each card is a separate way to spend your budget.</p>
      <div className={styles.fields}>
        {fields.map(({ key, label, min, max }) => (
          <label key={key}>
            {label}
            <input type="number" min={min} max={max} step="1" value={values[key]}
              onChange={(event) => setValues({ ...values, [key]: event.target.value })} />
          </label>
        ))}
      </div>
      {!valid && <p role="status">Enter whole numbers within the range for each field.</p>}
      <div className={styles.results}>
        {plans.map((plan) => (
          <section className={styles.card} key={plan.name} aria-label={plan.name}>
            <h2><a href={plan.source}>{plan.name}</a></h2>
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
                <div><dt>Base profit</dt><dd>{gold.format(plan.profit)}g</dd></div>
              </dl>
            )}
          </section>
        ))}
      </div>
      <p className={styles.note}>Estimates assume daily watering, standard growth, normal quality, and one crop per plant. Extra potatoes aren’t counted. <a href={springReference}>Source: Stardew Valley Wiki</a></p>
    </main>
  );
}
