import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import villagers from '../app/gift-tracker/villagers.json' with { type: 'json' };
import { week, birthdays, readTracker, progress } from '../app/gift-tracker/calendar.ts';
import { featuredGifts, giftMatches, searchVillagers } from '../app/gift-tracker/featured.ts';
import { readFarmDate } from '../app/farm-date.ts';

test('all giftable villagers have five explicit tiers and birthdays', () => {
  assert.equal(new Set(villagers.map(v => v.name)).size, 34);
  for (const v of villagers) {
    assert.ok(v.day >= 1 && v.day <= 28);
    for (const tier of ['Love', 'Like', 'Neutral', 'Dislike', 'Hate']) {
      assert.ok(v[tier][0].startsWith('Shared ' + tier), v.name + tier);
      assert.ok(v[tier].every(item => item && item.trim() === item), v.name + tier);
    }
  }
  const find = name => villagers.find(v => v.name === name);
  assert.ok(!find('Leah').Like.some(item => item.includes('Pizza')));
  assert.ok(find('Leah').Hate.includes('Pizza'));
  assert.ok(find('Haley').Hate.includes('Prismatic Shard'));
  assert.ok(find('Penny').Hate.includes("Rabbit's Foot"));
  assert.ok(find('Krobus').Love.includes('Void Mayonnaise'));
  assert.ok(find('Abigail').Love.includes('Monster Compendium'));
});

test('weeks start Sunday and continue across seasons and years', () => {
  assert.equal(week(1, 'Spring', 6), 0);
  assert.equal(week(1, 'Spring', 7), 1);
  assert.equal(week(1, 'Spring', 28), week(1, 'Summer', 1));
  assert.equal(week(1, 'Winter', 28), week(2, 'Spring', 6));
  assert.notEqual(week(1, 'Spring', 1), week(2, 'Spring', 1));
});

test('birthdays include today and wrap into spring', () => {
  const next = birthdays(villagers, 'Winter', 26, 1);
  assert.deepEqual(next.slice(0, 2).map(v => [v.name, v.days]), [['Clint', 0], ['Kent', 6]]);
});

test('Kent first appears on the birthday calendar in year two', () => {
  assert.equal(birthdays(villagers, 'Spring', 1, 1)[0].name, 'Lewis');
  assert.equal(birthdays(villagers, 'Spring', 1, 2)[0].name, 'Kent');
});

test('storage accepts valid checks and recovers from invalid data', () => {
  const state = { year: 2, season: 'Fall', day: 7, favorites: ['Leo'], checks: ['25-Leo-1'] };
  assert.deepEqual(readTracker(JSON.stringify(state)), state);
  for (const raw of ['{', null, JSON.stringify({ ...state, day: 29 }), JSON.stringify({ ...state, checks: 3 })]) {
    assert.equal(readTracker(raw).year, 1);
  }
});

test('weekly progress includes a birthday slot only when eligible', () => {
  const abigail = villagers.find(v => v.name === 'Abigail');
  const state = { year: 1, season: 'Fall', day: 13, checks: ['9-Abigail-1', '9-Abigail-2'] };
  assert.equal(progress(abigail, state).remaining, true);
  assert.equal(progress(abigail, state).bonus, true);
  state.checks.push('9-Abigail-3');
  assert.equal(progress(abigail, state).remaining, false);
  assert.equal(progress(abigail, state).given, 2);
  assert.equal(progress(abigail, { ...state, day: 12 }).remaining, false);
  assert.equal(progress(abigail, { ...state, day: 14 }).given, 0);
  assert.equal(progress(villagers.find(v => v.name === 'Kent'), state).remaining, false);
});

test('each villager has a local portrait and two illustrated loved gifts', () => {
  for (const person of villagers) {
    const gifts = featuredGifts(person);
    assert.equal(gifts.length, 2);
    for (const gift of gifts) assert.ok(person.Love.includes(gift.name));
    for (const file of [person.name, ...gifts.map(gift => gift.icon)]) {
      const bytes = readFileSync(new URL('../public/gifts/' + file + '.webp', import.meta.url));
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file);
    }
  }
});

test('the farm date starts from the first valid saved tool date', () => {
  const farm = { year: 3, season: 'Winter', day: 9 };
  const gifts = JSON.stringify({ year: 2, season: 'Fall', day: 7, favorites: ['Leo'], checks: ['25-Leo-1'] });
  const fishing = JSON.stringify({ season: 'Summer', day: 20, hour: 6 });
  assert.deepEqual(readFarmDate(JSON.stringify(farm), gifts, fishing), farm);
  assert.deepEqual(readFarmDate(null, gifts, fishing), { year: 2, season: 'Fall', day: 7 });
  assert.deepEqual(readFarmDate(null, null, fishing), { year: 1, season: 'Summer', day: 20 });
});

test('a damaged farm date falls through to the next saved date', () => {
  const gifts = JSON.stringify({ year: 2, season: 'Fall', day: 7 });
  for (const raw of ['{', 'null', '[]', '{"year":0,"season":"Fall","day":7}', '{"year":1,"season":"Monsoon","day":7}', '{"year":1,"season":"Fall","day":29}']) {
    assert.deepEqual(readFarmDate(raw, gifts), { year: 2, season: 'Fall', day: 7 }, raw);
  }
  assert.deepEqual(readFarmDate('{', null), { year: 1, season: 'Spring', day: 1 });
});

test('gift search finds personal loves and likes by item name', () => {
  const abigail = villagers.find(v => v.name === 'Abigail');
  assert.deepEqual(giftMatches(abigail, ' amethyst '), { loves: ['Amethyst'], likes: [] });
  assert.deepEqual(giftMatches(abigail, 'quartz'), { loves: [], likes: ['Quartz'] });
  assert.deepEqual(giftMatches(abigail, 'Holly'), { loves: [], likes: [] });
});

test('gift search ignores shared rules, exceptions and very short terms', () => {
  const person = { Love: ['Shared Loves'], Like: ['Shared Likes (except Vegetables)', 'All Eggs (except Void Egg)'] };
  for (const term of ['shared', 'vegetables', 'void', 'eg', '']) {
    assert.deepEqual(giftMatches(person, term), { loves: [], likes: [] }, term);
  }
  assert.deepEqual(giftMatches(person, 'egg').likes, ['All Eggs (except Void Egg)']);
});

test('an exact villager name finds only that villager', () => {
  const find = query => searchVillagers(villagers, query).map(person => person.name);
  for (const { name } of villagers) assert.deepEqual(find(name.toLowerCase()), [name]);
  assert.deepEqual(find('dwarf gadget'), ['Maru']);
  assert.ok(find('amethyst').includes('Abigail'));
  assert.equal(find('').length, 34);
});

test('an untouched Gift Tracker date does not hide the Fishing Guide date', () => {
  const start = JSON.stringify({ year: 1, season: 'Spring', day: 1, favorites: ['Leo'], checks: [] });
  const fishing = JSON.stringify({ season: 'Fall', day: 12 });
  assert.deepEqual(readFarmDate(null, start, fishing), { year: 1, season: 'Fall', day: 12 });
  assert.deepEqual(readFarmDate(start, null, fishing), { year: 1, season: 'Spring', day: 1 });
});
