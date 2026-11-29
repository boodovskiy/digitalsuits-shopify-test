import assert from 'node:assert/strict';
import { test } from 'node:test';

import { generateLoremIpsum } from '../src/lorem.js';

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

test('starts with the classic opening sentence', () => {
  assert.match(generateLoremIpsum(), /^Lorem ipsum dolor sit amet, consectetur adipiscing elit\. /);
});

test('returns the requested number of paragraphs', () => {
  assert.equal(generateLoremIpsum({ paragraphs: 3 }).split('\n\n').length, 3);
});

test('every sentence starts with a capital letter and ends with a period', () => {
  const sentences = generateLoremIpsum({ paragraphs: 4 }).split(/(?<=\.)\s+/);
  for (const sentence of sentences) assert.match(sentence, /^[A-Z][a-z, ]+\.$/);
});

test('is random by default and reproducible with a seeded random', () => {
  assert.notEqual(generateLoremIpsum(), generateLoremIpsum());
  assert.equal(
    generateLoremIpsum({ random: seededRandom(42) }),
    generateLoremIpsum({ random: seededRandom(42) })
  );
});
