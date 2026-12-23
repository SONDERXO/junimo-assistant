// Run against the local app with node --test scripts/chat.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';

async function ask(...turns) {
  const messages = turns.map((content, index) => ({ role: index % 2 ? 'assistant' : 'user', content }));
  const response = await fetch(new URL('/api/chat', process.env.JUNIMO_TEST_URL || 'http://localhost:3000'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  const answer = await response.text();
  assert.equal(response.status, 200, answer);
  assert.doesNotMatch(answer, /couldn.t verify|unverified|https?:\/\/|\[\d+\]/i);
  return answer;
}

for (const [question, expected] of [
  ['How do I get a horse and how much does it cost?', /Stable.*10,000g.*100 Hardwood.*5 Iron Bars/s],
  ['How do I get a bigger backpack?', /Pierre.*2,000g.*24 slots.*10,000g.*36 slots/s],
  ['How do I get a prismatic shard?', /Mystic Stone.*Quarry/s],
  ['Can I move my house?', /1\.6.*Robin/s],
  ['How do I unlock the sewer?', /60.*Museum.*Rusty Key/s],
  ['How do I get to Ginger Island?', /Willy.*200 Hardwood.*5 Iridium Bars.*5 Battery Packs.*1,000g/s],
  ['What do I need for a Deluxe Coop?', /Big Coop.*20,000g.*500 Wood.*200 Stone/s],
]) {
  test('archive answer: ' + question, async () => assert.match(await ask(question), expected));
}

test('crop advice explains how to start and follows up with a different step', async () => {
  const question = 'whats the best way to farm crops';
  const answer = await ask(question);
  assert.match(answer, /water/i);
  assert.match(answer, /season/i);
  const more = await ask(question, answer, 'and?');
  assert.match(more, /sprinkler|harvest|grow/i);
  assert.notEqual(more, answer);
  assert.match(await ask(question, answer, 'Spring, 500g'), /500g.*planner/i);
});

for (const [question, expected] of [
  ['Any advice for a new player?', /plant|water|farm/i],
  ['How can I improve at fishing?', /green|training rod/i],
  ['I keep running out of energy. Any tips?', /eat|food/i],
  ['How can I earn more money early on?', /sell|ship/i],
  ['How do I make friends faster?', /talk|gift/i],
  ['What should I focus on in the mines?', /elevator|floor/i],
  ['Can you walk me through cooking?', /kitchen|stove/i],
  ['Any tips on keeping my animals happy?', /feed|pet/i],
  ['How should I balance fishing and farming?', /water[\s\S]*green|green[\s\S]*water/i],
  ['I have no idea what to do', /farm|plant/i],
  ['What should I do today?', /farm|plant/i],
  ['I’m new to the game', /farm|plant/i],
  ['Where should I begin?', /farm|plant/i],
  ['What should I do next?', /farm|plant/i],
]) {
  test(question, async () => assert.match(await ask(question), expected));
}

test('changing activities replaces the previous topic', async () => {
  const question = 'How do I start farming?';
  const answer = await ask(question);
  assert.match(await ask(question, answer, 'What about fishing?'), /green|training rod/i);
});

test('advice can continue twice without a new question', async () => {
  const question = 'How can I get better at growing crops?';
  const answer = await ask(question);
  const next = await ask(question, answer, 'Tell me more');
  const last = await ask(question, answer, 'Tell me more', next, 'What else?');
  assert.notEqual(last, answer);
  assert.notEqual(last, next);
  assert.match(last, /farming|crops/i);
});

test('specific questions keep their own answers', async () => {
  assert.match(await ask('How long does Powdermelon take to grow?'), /7 days/);
  assert.match(await ask('What does Abigail love?'), /Amethyst/i);
  assert.match(await ask('Is Celestina an NPC?'), /spelled|mod/i);
  assert.match(await ask('Best winter crops?'), /Winter Seeds/i);
  assert.match(await ask('What does the Training Rod cost?'), /25g/i);
});

function listedNames(answer, count) {
  const names = [...answer.matchAll(/^\d+\. (.+)$/gm)].map(([, name]) => name);
  assert.equal(names.length, count, answer);
  assert.equal(new Set(names).size, count);
  return names;
}

test('a weapon list and its continuation contain distinct obtainable weapons', async () => {
  const question = 'list down 5 weapons';
  const answer = await ask(question);
  const first = listedNames(answer, 5);
  const followUp = await ask(question, answer, 'three more please');
  const more = listedNames(followUp, 3);
  const weapons = new Set(['Rusty Sword', 'Steel Smallsword', 'Wooden Blade', 'Carving Knife', 'Iron Dirk',
    'Wind Spire', 'Femur', 'Wood Club', 'Wood Mallet', 'Slingshot', 'Master Slingshot']);
  assert.equal(new Set([...first, ...more]).size, 8);
  for (const name of [...first, ...more]) assert.ok(weapons.has(name), name);
  const next = listedNames(await ask(question, answer, 'three more please', followUp, 'give me five more weapons'), 5);
  assert.equal(new Set([...first, ...more, ...next]).size, 13);
});

test('list requests preserve the category and requested number', async () => {
  const swords = listedNames(await ask('Can you name three swords?'), 3);
  assert.ok(swords.every((name) => /sword|saber|blade/i.test(name)));
  listedNames(await ask('Give me 4 examples of fish'), 4);
  listedNames(await ask('List down 6 crops in Stardew Valley'), 6);
  listedNames(await ask('Name 20 villagers'), 20);
});

test('short lists explain the limit instead of inventing more names', async () => {
  const response = await ask('List 5 slingshots');
  assert.deepEqual(listedNames(response, 2), ['Slingshot', 'Master Slingshot']);
  assert.match(response, /only|found|verify/i);
});

test('Extended Family explains the order and carries it across follow-ups', async () => {
  const turns = ['What is the extended family?'];
  const intro = await ask(...turns);
  assert.match(intro, /Qi/i);
  assert.match(intro, /3 days|three days/i);
  assert.match(intro, /20 Qi Gems/i);
  turns.push(intro, 'How do I start it?');
  const start = await ask(...turns);
  assert.match(start, /100 Golden Walnuts/i);
  turns.push(start, 'Where do I catch them?');
  const locations = await ask(...turns);
  for (const name of ['Glacierfish Jr.', 'Legend II', 'Ms. Angler', 'Radioactive Carp', 'Son of Crimsonfish']) {
    assert.ok(locations.includes(name), locations);
  }
  assert.match(locations, /Mountain Lake/);
  assert.match(await ask(...turns, locations, 'Do I need rain?'), /no rain|any weather|don.t need rain/i);
  assert.match(await ask(...turns, locations, 'What is the reward?'), /20 Qi Gems/);
  assert.match(await ask(...turns, locations, 'What does Abigail love?'), /Amethyst/);
});

test('other Qi orders have independent goals, deadlines and rewards', async () => {
  assert.match(await ask("What's Qi's Kindness?"), /50 loved gifts[\s\S]*40 Qi Gems/);
  assert.match(await ask('Explain Danger in the Deep'), /120[\s\S]*50 Qi Gems/);
});

test('gift questions use the full directory and keep the villager in follow-ups', async () => {
  const question = 'What does Leo love?';
  const answer = await ask(question);
  assert.match(answer, /Mango/);
  assert.doesNotMatch(answer, /Golden Walnut/);
  assert.match(await ask(question, answer, 'Does he like Poi?'), /Leo loves Poi/);
  assert.match(await ask('Does Haley love Prismatic Shard?'), /hates/);
  assert.match(await ask('What does Pierre hate?'), /Garlic/);
});

test('fishing answers use the same records as Fishing Guide, including festivals', async () => {
  assert.match(await ask('Where do I catch a squid?'), /winter, 6 PM–2 AM[\s\S]*SquidFest[\s\S]*12–13/);
  assert.match(await ask('Where can I catch a rainbow trout?'), /Mountain Lake[\s\S]*Trout Derby[\s\S]*20–21/);
  assert.match(await ask('Where can I catch a red snapper in winter?'), /Rain Totem/);
  assert.match(await ask('Where can I catch a pufferfish?'), /Ginger Island/);
});

test('gift questions fall back to categories and universal loves', async () => {
  assert.match(await ask('Does Alex like duck eggs?'), /by name[\s\S]*likes All Eggs \(except Void Egg\)/);
  assert.match(await ask('Does Sam like prismatic shards?'), /Sam loves Prismatic Shard/);
  assert.match(await ask('Does Haley love Prismatic Shard?'), /hates/);
});

test('budgets accept k for thousands', async () => {
  assert.match(await ask('I have 2k gold in summer, what should I plant?'), /^With 2,000g/);
  assert.match(await ask('I have 1.5k in spring, what should I plant?'), /^With 1,500g/);
});
