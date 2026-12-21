import { buildingAnswer } from '../app/archive-answers.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { createArchiveSearch } from '../app/archive-search.ts';

const messages = (...turns) => turns.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content }));

test('archive searches table rows and related pages even when an exact title exists', () => {
  const search = createArchiveSearch([
    { title: 'Legend', heading: 'Overview', text: 'A rare fish.' },
    { title: 'Legend', heading: 'Quotes', text: 'Extended Family.' },
    { title: 'Quests', heading: 'Orders', text: 'Extended Family | Catch Legend II | 3 days' },
    { title: 'Fish', heading: 'Legendary Fish II', text: 'Legend II only appears during Extended Family.' },
  ]);
  const notes = search(messages('What is Extended Family and how do I catch Legend II?'));
  assert.ok(notes.some(n => n.title === 'Quests'));
  assert.ok(notes.some(n => n.title === 'Fish'));
  assert.ok(!notes.some(n => n.heading === 'Quotes'));
  assert.deepEqual(search(messages('What is zzzzzzzzz?')), []);
});

const path = join(process.env.LOCALAPPDATA ?? '.', 'JunimoAssistant', 'wiki-index.json');
test('hosted archive contains the full snapshot and supports gameplay follow-ups', () => {
  const data = gunzipSync(readFileSync(new URL('../data/wiki-index.json.gz', import.meta.url)));
  const archive = JSON.parse(data.toString('utf8'));
  assert.equal(archive.version, 1);
  assert.equal(archive.articles, new Set(archive.documents.map(doc => doc.title)).size);
  assert.ok(archive.articles >= 2004 && archive.documents.length >= 22530);
  checkSearch(archive.documents);
});

test('imported archive finds named orders, informal subjects, and contextual follow-ups', { skip: !existsSync(path) }, () => {
  checkSearch(JSON.parse(readFileSync(path, 'utf8')).documents);
});

function checkSearch(documents) {
  const search = createArchiveSearch(documents);
  for (const [turns, expected] of [
    [['What is the extended family?'], /Extended Family \|/],
    [['How do I get a horse and how much does it cost?'], /Stable.*Build cost/s],
    [['How do I get a horse?', 'Build a Stable.', 'How much does it cost?'], /Stable.*Build cost/s],
    [['How do I get a bigger backpack?'], /Inventory \/ Upgrades/],
    [['How do I get a prismatic shard?'], /Prismatic Shard \/ Locations/],
    [['How do I unlock the greenhouse?', 'Complete the Pantry bundles.', 'Which bundles are those?'], /Bundles \/ Pantry/],
    [['Where can I find hardwood?', 'At the Secret Woods.', 'Where do I catch a squid?'], /Squid \/ Overview/],
    [['Can I move my house?'], /move the farmhouse/i],
    [['How do I unlock the sewer?'], /Rusty Key.*60 items/],
    [['How do I get to Ginger Island?'], /Fish Shop \/ Willy's Boat/],
    [['What do I need for a Deluxe Coop?'], /Building Materials .*Wood \(500\)/],
    [['What is Island Ingredients?'], /Island Ingredients \|/],
  ]) {
    const notes = search(messages(...turns)).slice(0, 4);
    assert.match(notes.map(n => n.title + ' / ' + n.heading + ' ' + n.text).join('\n'), expected,
      turns.at(-1) + ': ' + notes.map(n => n.title + '/' + n.heading).join(', '));
  }
}

test('building estimates read the correct upgrade column and reject unrelated questions', () => {
  const notes = [{ title: 'Coop / Overview', text: [
    'Coop | Big Coop | Deluxe Coop',
    'Upgrades From | N/A | Coop | Big Coop',
    'Building Cost | 4,000g | 10,000g | 20,000g',
    'Building Materials | Wood (300) Stone (100) | Wood (400) Stone (150) | Wood (500) Stone (200)',
    "Buy from Robin at the Carpenter's Shop.",
  ].join('\n') }];
  assert.match(buildingAnswer(messages('How much does a Deluxe Coop cost?'), notes), /Big Coop.*20,000g.*500 Wood.*200 Stone/s);
  assert.equal(buildingAnswer(messages('What animals live in a coop?'), notes), undefined);
  assert.equal(buildingAnswer(messages('How much does it cost to buy a chicken for the coop?'), notes), undefined);
});
