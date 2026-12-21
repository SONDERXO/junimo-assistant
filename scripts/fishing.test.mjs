import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import fish from '../app/fishing-guide/fish.json' with { type: 'json' };
import { defaults, searchSpot, matchingSpots, readGuide, clock } from '../app/fishing-guide/rules.ts';

const find = name => fish.find(item => item.name === name);
function can(name, settings) {
  return matchingSpots(find(name), { ...defaults, ...settings }).length > 0;
}

test('all 77 guide entries have an icon, a base price and valid fishing windows', () => {
  assert.equal(new Set(fish.map(item => item.name)).size, 77);
  for (const item of fish) {
    const bytes = readFileSync(new URL('../public/fish/' + item.id + '.png', import.meta.url));
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG', item.name);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [48, 48], item.name);
    assert.ok(item.prices[0] > 0 && item.spots.length);
    for (const spot of item.spots) {
      assert.ok(spot.locations.length && spot.seasons.length && spot.hours.length);
      for (const [start, end] of spot.hours) assert.ok(start >= 6 && start < end && end <= 26);
    }
  }
  assert.deepEqual(find('Pufferfish').prices, [200, 250, 300, 400]);
  assert.ok(find('Catfish').bundles.includes('River Fish Bundle'));
});

test('split hours and post-midnight catches use the same fishing day', () => {
  for (const hour of [6, 10, 19, 24, 25]) assert.ok(can('Halibut', { hour }));
  for (const hour of [11, 18, 26]) assert.ok(!can('Halibut', { hour }));
  assert.equal(clock(24), '12 AM');
  assert.equal(clock(12), '12 PM');
  assert.ok(!can('Catfish', { weather: 'Rain', hour: 24 }));
});

test('location, season, and weather must match the same spot', () => {
  const summer = { season: 'Summer', weather: 'Rain', hour: 9 };
  assert.ok(!can('Catfish', { ...summer, location: 'Town River' }));
  assert.ok(can('Catfish', { ...summer, location: 'Secret Woods' }));
  assert.ok(!can('Catfish', { ...summer, weather: 'Dry' }));
  assert.ok(!can('Carp', { location: 'Mountain Lake', season: 'Winter' }));
  assert.ok(can('Carp', { location: 'Sewers', season: 'Winter' }));
  assert.ok(can('Tuna', { location: 'Island ocean', season: 'Spring' }));
  assert.ok(!can('Tuna', { location: 'Ocean', season: 'Spring' }));
  assert.ok(can('Walleye', { season: 'Winter', weather: 'Rain', hour: 12 }));
});

test('special catches respect market dates, quest and level', () => {
  const market = { season: 'Winter', day: 15, hour: 18 };
  assert.ok(can('Blobfish', market));
  assert.ok(!can('Blobfish', { ...market, day: 18 }));
  assert.ok(!can('Blobfish', { ...market, hour: 16 }));
  assert.ok(!can('Lobster', market));
  const legend = { level: 10, weather: 'Rain' };
  assert.ok(can('Legend', legend));
  assert.ok(!can('Legend', { ...legend, level: 9 }));
  assert.ok(can('Legend', { ...legend, caught: ['Legend'] }));
  assert.ok(!can('Legend II', legend));
  assert.ok(can('Legend II', { ...legend, quest: true }));
});

test('saved guide state survives reload and ignores invalid entries', () => {
  const state = { ...defaults, favorites: ['Carp'], day: 22 };
  assert.deepEqual(readGuide(JSON.stringify(state), fish), state);
  assert.deepEqual(readGuide('{', fish), defaults);
  assert.deepEqual(readGuide(JSON.stringify({ ...state, day: 35, favorites: ['Carp', 'Carp', 'Unknown'], caught: ['Tuna'] }), fish),
    { ...state, day: defaults.day });
});

test('waterfalls and Forest Farm follow their own location rules', () => {
  assert.ok(can('Salmon', { season: 'Fall', hour: 21, location: 'Forest Waterfalls' }));
  assert.ok(!can('Salmon', { season: 'Fall', hour: 21, location: 'Forest River' }));
  assert.ok(can('Catfish', { location: 'Forest Farm', weather: 'Rain' }));
  assert.ok(!can('Catfish', { location: 'Forest Farm', weather: 'Rain', season: 'Summer' }));
  assert.ok(can('Midnight Carp', { location: 'Forest Farm', season: 'Winter', hour: 23 }));
});

test('festival windows override ordinary hours only on the right dates and waters', () => {
  const derby = { location: 'Forest River', season: 'Summer', day: 20, weather: 'Rain', hour: 22 };
  assert.ok(can('Rainbow Trout', derby));
  assert.ok(!can('Rainbow Trout', { ...derby, location: 'Town River' }));
  assert.ok(!can('Rainbow Trout', { ...derby, day: 22 }));
  const squid = { location: 'Ocean', season: 'Winter', day: 12, hour: 6 };
  assert.ok(!can('Squid', squid));
  assert.ok(can('Squid', { ...squid, hour: 6 + 10 / 60 }));
  assert.ok(!can('Squid', { ...squid, day: 14, hour: 10 }));
  assert.ok(!can('Blobfish', { season: 'Winter', day: 16, hour: 17 }));
  assert.ok(can('Blobfish', { season: 'Winter', day: 16, hour: 17.5 }));
});

test('search shows the right spot by name or location without applying hidden conditions', () => {
  const tuna = find('Tuna');
  assert.equal(searchSpot(tuna, ' TUNA '), tuna.spots[0]);
  assert.equal(searchSpot(tuna, 'island'), tuna.spots[1]);
  assert.equal(searchSpot(tuna, 'forest'), undefined);
  const ocean = { ...defaults, season: 'Summer', location: 'Ocean' };
  assert.equal(searchSpot(tuna, 'island', ocean), undefined);
  assert.equal(searchSpot(tuna, 'tuna', ocean), tuna.spots[0]);
  assert.equal(searchSpot(find('Catfish'), 'forest', { ...defaults, weather: 'Rain', location: 'Town River' }), undefined);
});
