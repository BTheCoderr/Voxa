import assert from 'node:assert/strict';
import test from 'node:test';

import * as app from '../lib/purchases/plans.ts';
import * as coach from '../supabase/functions/ai-chat-coach/limits.ts';
import * as voice from '../supabase/functions/elevenlabs-tts/quota.ts';

const { isFreePracticeOver, isPlusDayOver } = coach;
const start = { mode: 'practice', startsNewSession: true };
const line = { mode: 'practice', startsNewSession: false };
const recap = { mode: 'review', startsNewSession: false };

test('the app shows the limits the server enforces', () => {
  assert.equal(app.FREE_PRACTICE.coachReplies, coach.FREE_PRACTICE.messages);
  assert.equal(app.FREE_PRACTICE.minLines, coach.FREE_PRACTICE.minLines);
  assert.equal(app.FREE_PRACTICE.voicePlays, voice.FREE_TTS.maxRequests);
  assert.equal(app.PLUS_DAILY.coachReplies, coach.PLUS_DAILY.messages);
  assert.equal(app.PLUS_DAILY.voicePlays, voice.PLUS_TTS_DAILY.maxRequests);
  assert.equal(coach.FREE_USAGE_DATE, voice.FREE_USAGE_DATE);
});

test('a finished free practice stops the next one', () => {
  assert.equal(isFreePracticeOver({ messages: 0, sessions: 0 }, start), false);
  for (const turn of [start, line, recap]) {
    assert.equal(isFreePracticeOver({ messages: 5, sessions: 1 }, turn), true);
  }
});

test('leaving early keeps what is left of the free practice', () => {
  assert.equal(isFreePracticeOver({ messages: 2, sessions: 0 }, start), false);
});

test('a long free practice still gets its recap', () => {
  assert.equal(isFreePracticeOver({ messages: 10, sessions: 0 }, line), false);
  assert.equal(isFreePracticeOver({ messages: 11, sessions: 0 }, line), true);
  assert.equal(isFreePracticeOver({ messages: 11, sessions: 0 }, recap), false);
  assert.equal(isFreePracticeOver({ messages: 12, sessions: 0 }, recap), true);
});

test('Plus has daily limits, and the practice limit only stops new ones', () => {
  assert.equal(isPlusDayOver({ messages: 58, sessions: 3 }, line), false);
  assert.equal(isPlusDayOver({ messages: 59, sessions: 3 }, line), true);
  assert.equal(isPlusDayOver({ messages: 59, sessions: 3 }, recap), false);
  assert.equal(isPlusDayOver({ messages: 30, sessions: 20 }, start), true);
  assert.equal(isPlusDayOver({ messages: 30, sessions: 20 }, line), false);
});

test('the daily allowance is off unless the server turns it on, and starts again each day', () => {
  const readInt = (_name, fallback) => fallback;
  assert.equal(coach.readFreeAllowance(() => undefined, readInt).kind, 'once');
  assert.equal(coach.readFreeAllowance(() => 'yes', readInt).kind, 'once');
  const daily = coach.readFreeAllowance((name) => (name === 'FREE_DAILY_PRACTICE_ENABLED' ? 'true' : undefined), readInt);
  assert.deepEqual(daily, { kind: 'daily', ...coach.FREE_DAILY });
  assert.equal(isFreePracticeOver({ messages: 5, sessions: 1 }, start, daily.messages, 2), false);
  assert.equal(isFreePracticeOver({ messages: 5, sessions: 2 }, start, daily.messages, 2), true);
});
