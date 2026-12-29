import assert from 'node:assert/strict';
import test from 'node:test';

import { messageLimitFor } from '../supabase/functions/ai-chat-coach/guestLimit.ts';
import { ttsLimitsFor } from '../supabase/functions/elevenlabs-tts/quota.ts';

const coach = { accountLimit: 20, guestLimit: 12 };

test('accounts keep the full coach limit', () => {
  assert.equal(messageLimitFor({ ...coach, isGuest: false, mode: 'practice' }), 20);
  assert.equal(messageLimitFor({ ...coach, isGuest: false, mode: 'review' }), 20);
});

test('guests get less, with one reply kept for the recap', () => {
  assert.equal(messageLimitFor({ ...coach, isGuest: true, mode: 'practice' }), 11);
  assert.equal(messageLimitFor({ ...coach, isGuest: true, mode: 'review' }), 12);
});

test('guests never get more than accounts', () => {
  assert.equal(messageLimitFor({ accountLimit: 5, guestLimit: 12, isGuest: true, mode: 'review' }), 5);
  const account = { maxRequests: 60, maxChars: 3000 };
  const guest = { maxRequests: 15, maxChars: 4000 };
  assert.deepEqual(ttsLimitsFor(false, account, guest), account);
  assert.deepEqual(ttsLimitsFor(true, account, guest), { maxRequests: 15, maxChars: 3000 });
});
