import assert from 'node:assert/strict';
import test from 'node:test';

import { buildSessionGoal, COACH_GOAL_CHARS, COACH_MESSAGE_CHARS, trimCoachMessages } from '../lib/ai/coachPayload.ts';

const SERVER_MESSAGE_LIMIT = 1500;

test('a long coach reply can never make the server refuse the next line', () => {
  const sent = trimCoachMessages([
    { role: 'user', content: 'Hi' },
    { role: 'assistant', content: 'a'.repeat(4000) },
    { role: 'user', content: 'Thanks' },
  ]);
  assert.ok(COACH_MESSAGE_CHARS < SERVER_MESSAGE_LIMIT);
  assert.ok(sent.every((m) => m.content.length <= COACH_MESSAGE_CHARS));
  assert.equal(sent.at(-1).content, 'Thanks');
});

test('a long practice sends only recent lines, and never looks like a new practice', () => {
  const messages = Array.from({ length: 61 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `line ${i}` }));
  const sent = trimCoachMessages(messages);
  assert.equal(sent.length, 16);
  assert.equal(sent.at(-1).content, 'line 60');
  // The server counts a request with exactly one user line as a new practice.
  assert.ok(sent.filter((m) => m.role === 'user').length > 1);
});

test('the server limits in the function match what the app assumes', async () => {
  const { readFile } = await import('node:fs/promises');
  const [server, request] = await Promise.all(
    ['index.ts', 'request.ts'].map((file) =>
      readFile(new URL(`../supabase/functions/ai-chat-coach/${file}`, import.meta.url), 'utf8'),
    ),
  );
  assert.match(server, new RegExp(`DEFAULT_AI_MAX_INPUT_CHARS = ${SERVER_MESSAGE_LIMIT};`));
  assert.match(request, new RegExp(`MAX_SESSION_GOAL_CHARS = ${COACH_GOAL_CHARS};`));
});

test('keeps the person’s own situation when the coach focus is long', () => {
  const goal = buildSessionGoal('  A hotel job\ninterview on Friday ', 'f'.repeat(900));
  assert.ok(goal.startsWith('The learner is preparing for this: A hotel job interview on Friday'));
  assert.ok(goal.length <= COACH_GOAL_CHARS);
  assert.equal(buildSessionGoal('', 'Be concise'), 'Be concise');
  assert.equal(buildSessionGoal('  ', undefined), undefined);
});
