import assert from 'node:assert/strict';
import test from 'node:test';

import { highlightChange } from '../lib/practice/phraseDiff.ts';

const marked = (original, improved) =>
  highlightChange(original, improved).filter((segment) => segment.changed).map((segment) => segment.text);

test('marks only the words that changed', () => {
  assert.deepEqual(highlightChange('I work here since 2022.', "I've worked here since 2022."), [
    { text: "I've worked", changed: true },
    { text: ' here since 2022.', changed: false },
  ]);
  assert.deepEqual(marked('I am agree with you.', 'I agree with you.'), []);
  assert.deepEqual(marked('She go to work', 'She goes to work'), ['goes']);
});

test('compares Chinese by character', () => {
  assert.deepEqual(marked('我昨天去学校', '我昨天去了学校'), ['了']);
});

test('never loses text, and leaves full rewrites unmarked', () => {
  for (const [original, improved] of [
    ['', 'Nice to meet you.'],
    ['Me want job.', 'I would like to apply.'],
    ['Hello', 'Hello there'],
    ['the the cat', 'the cat'],
  ]) {
    const segments = highlightChange(original, improved);
    assert.equal(segments.map((segment) => segment.text).join(''), improved);
  }
  assert.deepEqual(marked('Me want job.', 'I would like to apply'), []);
});
