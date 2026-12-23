import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cropCatalog } from '../app/crop-catalog.ts';
import { planCrop, recommendedCrops } from '../app/crops.ts';
import { readPlan, writePlan } from '../app/crop-planner/saved-plan.ts';

test('every catalog entry has a local crop icon', () => {
  for (const crop of cropCatalog) {
    const file = crop.name.toLowerCase().replaceAll(' ', '-');
    const data = readFileSync(new URL('../public/crops/' + file + '.webp', import.meta.url));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', crop.name);
  }
});

const date = { year: 1, season: 'Fall', day: 9 };
const custom = { name: 'Mod Berry', seedName: 'Mod Berry', seasons: ['fall'], seedPrice: 10, growthDays: 3, salePrice: 40, yield: 2 };
const pumpkin = cropCatalog.find(crop => crop.name === 'Pumpkin');
const plan = {
  farmDate: date,
  season: 'fall',
  inputs: { fall: { day: '12', budget: '900', tiles: '' } },
  added: { fall: [{ id: 'Pumpkin', crop: pumpkin }, { id: 'abc', custom: true, crop: custom }] },
  inventory: { 'fall:Pumpkin': '6' },
};

test('a saved plan keeps its inputs and seeds while the farm date is unchanged', () => {
  assert.deepEqual(readPlan(writePlan(plan), date, cropCatalog), plan);
});

test('catalog seeds are restored from the catalog instead of saved prices', () => {
  const raw = writePlan({ ...plan, added: { fall: [{ id: 'Pumpkin', crop: { ...pumpkin, seedPrice: 1 } }] } });
  assert.equal(readPlan(raw, date, cropCatalog).added.fall[0].crop, pumpkin);
});

test('a new farm date moves the planner to that day and keeps the budget and seeds', () => {
  const next = readPlan(writePlan(plan), { year: 1, season: 'Fall', day: 20 }, cropCatalog);
  assert.deepEqual(next.inputs.fall, { day: '20', budget: '900', tiles: '' });
  assert.deepEqual(next.added, plan.added);
  const winter = readPlan(writePlan(plan), { year: 1, season: 'Winter', day: 2 }, cropCatalog);
  assert.equal(winter.season, 'winter');
  assert.deepEqual(winter.inputs, { ...plan.inputs, winter: { day: '2', budget: '500', tiles: '24' } });
});

test('a missing or damaged plan starts from the farm date', () => {
  const fresh = { farmDate: date, season: 'fall', inputs: { fall: { day: '9', budget: '500', tiles: '24' } }, added: {}, inventory: {} };
  for (const raw of [null, '{', '[]', '7', '{"season":"monsoon","inputs":4,"added":[],"inventory":null}']) {
    assert.deepEqual(readPlan(raw, date, cropCatalog), fresh, String(raw));
  }
});

test('damaged entries are dropped without losing the valid ones', () => {
  const saved = JSON.parse(writePlan(plan));
  saved.inputs.spring = { day: 1 };
  saved.inventory['fall:Yam'] = 4;
  saved.added.fall.push(null, { id: 'Unknown Crop' }, { id: 'Pumpkin' }, { id: 'Parsnip' },
    { id: 'bad', custom: true, crop: { ...custom, growthDays: 0 } }, { id: 'worse', custom: true, crop: { ...custom, name: ' ' } });
  assert.deepEqual(readPlan(JSON.stringify(saved), date, cropCatalog), plan);
});

const crop = name => cropCatalog.find(item => item.name === name);

test('regrowing crops count every harvest through day 28', () => {
  const start = { day: 1, budget: 500, tiles: 24 };
  assert.deepEqual(planCrop(crop('Green Bean'), start),
    { first: 11, last: 26, late: false, quantity: 8, harvests: 6, cost: 480, value: 1440, goldLeft: 20 });
  // A harvest on day 28 counts, and one on day 29 does not.
  assert.equal(planCrop(crop('Green Bean'), { ...start, day: 3 }).harvests, 6);
  assert.equal(planCrop(crop('Green Bean'), { ...start, day: 4 }).harvests, 5);
  assert.equal(planCrop(crop('Parsnip'), { ...start, day: 24 }).harvests, 1);
  assert.equal(planCrop(crop('Parsnip'), { ...start, day: 25 }).late, true);
});

test('plans stop at the budget, the free tiles, or the seeds on hand', () => {
  assert.equal(planCrop(crop('Parsnip'), { day: 1, budget: 99, tiles: 24 }).quantity, 4);
  assert.equal(planCrop(crop('Parsnip'), { day: 1, budget: 9999, tiles: 24 }).quantity, 24);
  const owned = planCrop(crop('Blueberry'), { day: 1, budget: 0, tiles: 24 }, 5);
  assert.deepEqual([owned.quantity, owned.cost, owned.harvests, owned.value], [5, null, 4, 3000]);
});

test('top picks rank by profit and offer Strawberry only on festival day', () => {
  const names = day => recommendedCrops('spring', { day, budget: 500, tiles: 24 }).map(item => item.name);
  assert.deepEqual(names(1), ['Green Bean', 'Cauliflower', 'Parsnip']);
  assert.ok(!names(12).includes('Strawberry'));
  assert.ok(names(13).includes('Strawberry'));
  assert.deepEqual(names(28), []);
});
