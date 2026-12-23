import assert from 'node:assert/strict';
import test from 'node:test';
import { checkWikiCitations } from '../app/wiki-reply.ts';

const notes = [
  { id: 'a', title: 'Stable / Overview', text: 'A Stable costs 10,000g.', url: 'https://stardewvalleywiki.com/Stable' },
  { id: 'b', title: 'Robin / Overview', text: 'Robin builds farm buildings.', url: 'https://stardewvalleywiki.com/Robin' },
];

test('cited lines keep their text, their claim and only the evidence they use', () => {
  const checked = checkWikiCitations('A Stable costs 10,000g. [1]', notes);
  assert.equal(checked.answer, 'A Stable costs 10,000g.');
  assert.deepEqual(checked.claims, [{ text: 'A Stable costs 10,000g.', references: [1] }]);
  assert.deepEqual(checked.evidence.map(note => note.number), [1]);
});

test('uncited lines, unknown notes and links are dropped and disclosed', () => {
  for (const bad of ['Horses are free.', 'Horses are free. [9]', 'Horses are free. [1][9]',
    'See https://example.com [1]', 'UNVERIFIED [1]']) {
    const { answer, claims } = checkWikiCitations('A Stable costs 10,000g. [1]\n' + bad, notes);
    assert.equal(claims.length, 1, bad);
    assert.equal(answer, 'A Stable costs 10,000g.\n\nI couldn’t verify the remaining details.', bad);
    assert.equal(checkWikiCitations(bad, notes), undefined, bad);
  }
});
