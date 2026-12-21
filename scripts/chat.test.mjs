// Run against the local app with node --test scripts/chat.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';

async function ask(...turns) {
  const messages = turns.map((content, index) => ({ role: index % 2 ? 'assistant' : 'user', content }));
  const response = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  const answer = await response.text();
  assert.equal(response.status, 200, answer);
  assert.doesNotMatch(answer, /couldn.t verify|unverified|https?:\/\/|\[\d+\]/i);
  return answer;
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
