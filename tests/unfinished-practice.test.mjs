import assert from 'node:assert/strict';
import test from 'node:test';

import { readUnfinished, unfinishedKey } from '../lib/practice/unfinishedPractice.ts';

const NOW = Date.UTC(2026, 0, 5);
const saved = (over = {}) =>
  JSON.stringify({
    userId: 'me',
    scenarioId: 'travel',
    learningPath: 'spanish',
    messages: [{ id: '1', role: 'assistant', text: 'Hola' }, { id: '2', role: 'user', text: 'Hola' }],
    corrections: [],
    savedAt: NOW - 60_000,
    ...over,
  });

test('offers back a recent practice to the same person', () => {
  assert.equal(readUnfinished(saved(), 'me', NOW).scenarioId, 'travel');
});

test('never shows it to another account, or after a day', () => {
  assert.equal(readUnfinished(saved(), 'someone-else', NOW), null);
  assert.equal(readUnfinished(saved({ savedAt: NOW - 25 * 3600_000 }), 'me', NOW), null);
});

test('ignores a practice with nothing written, or a damaged copy', () => {
  assert.equal(readUnfinished(saved({ messages: [{ id: '1', role: 'assistant', text: 'Hola' }] }), 'me', NOW), null);
  assert.equal(readUnfinished('{oops', 'me', NOW), null);
  assert.equal(readUnfinished('null', 'me', NOW), null);
  assert.equal(readUnfinished(null, 'me', NOW), null);
});

test('keeps a first line that never got its reply', () => {
  const waiting = saved({ messages: [{ id: '1', role: 'assistant', text: 'Hola' }], unsent: 'Quiero un café' });
  assert.equal(readUnfinished(waiting, 'me', NOW).unsent, 'Quiero un café');
});

test('each language has its own unfinished practice', () => {
  assert.notEqual(unfinishedKey('french'), unfinishedKey('arabic'));
  assert.ok(unfinishedKey('french').startsWith('@voxa/'), 'deleted with the account');
});
