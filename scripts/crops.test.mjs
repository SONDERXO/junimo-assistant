import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cropCatalog } from '../app/crop-catalog.ts';

test('every catalog entry has a local crop icon', () => {
  for (const crop of cropCatalog) {
    const file = crop.name.toLowerCase().replaceAll(' ', '-');
    const data = readFileSync(new URL('../public/crops/' + file + '.webp', import.meta.url));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', crop.name);
  }
});
