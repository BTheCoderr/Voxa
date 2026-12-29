import assert from 'node:assert/strict';
import test from 'node:test';

import { DAILY_LIMITS } from '../lib/purchases/plans.ts';
import { DEFAULT_COACH_LIMITS, isOverLimit } from '../supabase/functions/ai-chat-coach/limits.ts';
import { DEFAULT_TTS_LIMITS, ttsLimitsFor } from '../supabase/functions/elevenlabs-tts/quota.ts';

test('the app shows the limits the server enforces', () => {
  for (const plan of ['free', 'plus']) {
    assert.equal(DAILY_LIMITS[plan].coachReplies, DEFAULT_COACH_LIMITS[plan].messages);
    assert.equal(DAILY_LIMITS[plan].voicePlays, DEFAULT_TTS_LIMITS[plan].maxRequests);
  }
});

test('keeps the last reply of the day for the recap', () => {
  const usage = { startsNewSession: false, sessions: 1 };
  const free = DEFAULT_COACH_LIMITS.free;
  assert.equal(isOverLimit(free, { ...usage, messages: 10, mode: 'practice' }), false);
  assert.equal(isOverLimit(free, { ...usage, messages: 11, mode: 'practice' }), true);
  assert.equal(isOverLimit(free, { ...usage, messages: 11, mode: 'review' }), false);
  assert.equal(isOverLimit(free, { ...usage, messages: 12, mode: 'review' }), true);
});

test('the session limit only stops new sessions', () => {
  const usage = { messages: 2, mode: 'practice', sessions: 5 };
  assert.equal(isOverLimit(DEFAULT_COACH_LIMITS.free, { ...usage, startsNewSession: true }), true);
  assert.equal(isOverLimit(DEFAULT_COACH_LIMITS.free, { ...usage, startsNewSession: false }), false);
  assert.equal(isOverLimit(DEFAULT_COACH_LIMITS.plus, { ...usage, startsNewSession: true }), false);
});

test('guests never get more voice than accounts', () => {
  const account = { maxRequests: 60, maxChars: 3000 };
  const guest = { maxRequests: 15, maxChars: 4000 };
  assert.deepEqual(ttsLimitsFor(false, account, guest), account);
  assert.deepEqual(ttsLimitsFor(true, account, guest), { maxRequests: 15, maxChars: 3000 });
});
