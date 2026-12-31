import assert from 'node:assert/strict';
import test from 'node:test';

import { mergeLessons } from '../lib/lessons/merge.ts';

test('lessons from before accounts were saved are uploaded', () => {
  assert.deepEqual(mergeLessons({ local: ['a', 'b'], remote: ['a', 'c'], owner: null, userId: 'me' }), {
    all: ['a', 'c', 'b'],
    toUpload: ['b'],
  });
});

test("another person's lessons on the same phone are not taken over", () => {
  assert.deepEqual(mergeLessons({ local: ['a'], remote: [], owner: 'them', userId: 'me' }), {
    all: [],
    toUpload: [],
  });
});
