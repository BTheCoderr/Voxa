import assert from 'node:assert/strict';
import test from 'node:test';

import {
  capacityMessage,
  shouldFallbackToSecondary,
} from '../supabase/functions/ai-chat-coach/providerErrors.ts';

// models.ts logs when it replaces a setting; keep test output quiet.
console.warn = () => {};
const { DEFAULT_MODELS, planAttempts } = await import(
  '../supabase/functions/ai-chat-coach/models.ts'
);
const plan = (env) => planAttempts((name) => env[name]).map((a) => a.model);
const keys = { GROQ_API_KEY: 'g', GEMINI_API_KEY: 'k' };

test('Groq answers first with a second Groq model as backup, and Gemini stays off by default', () => {
  assert.deepEqual(plan(keys), [DEFAULT_MODELS.groq, DEFAULT_MODELS.groqBackup]);
  assert.deepEqual(plan({ ...keys, GEMINI_BACKUP_ENABLED: 'true' }).at(-1), DEFAULT_MODELS.gemini);
  assert.deepEqual(plan({ GEMINI_API_KEY: 'k' }), []);
});

test('retired or unusable model settings are replaced; current ones are kept', () => {
  assert.equal(plan({ ...keys, GROQ_MODEL: 'llama-3.1-8b-instant' })[0], DEFAULT_MODELS.groq);
  assert.equal(plan({ ...keys, GROQ_MODEL: 'not a model' })[0], DEFAULT_MODELS.groq);
  assert.equal(plan({ ...keys, GROQ_MODEL: 'new/model' })[0], 'new/model');
  assert.equal(
    plan({ ...keys, VOXA_AI_PROVIDER: 'gemini', GEMINI_MODEL: '"gemini-2.0-flash-lite"' })[0],
    DEFAULT_MODELS.gemini,
  );
});

test('the same model is not tried twice', () => {
  assert.deepEqual(plan({ ...keys, GROQ_MODEL: DEFAULT_MODELS.groqBackup }), [DEFAULT_MODELS.groqBackup]);
});

test('a retired model error uses the next model', () => {
  assert.ok(shouldFallbackToSecondary(new Error('Groq error 400: model_decommissioned')));
  assert.ok(shouldFallbackToSecondary(new Error('Gemini error 404: model not found')));
});

test('limits get their own message, and daily limits say tomorrow', () => {
  assert.match(capacityMessage(new Error('Groq error 429: requests per day (RPD): Limit 100')), /tomorrow/);
  assert.match(capacityMessage(new Error('Groq error 429: tokens per minute (TPM)')), /minute/);
  assert.equal(capacityMessage(new Error('Groq error 500')), null);
});
