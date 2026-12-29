import assert from 'node:assert/strict';
import test from 'node:test';

test('shouldRetryCoachRequest retries provider_error but not quotas', async () => {
  const { shouldRetryCoachRequest } = await import('../lib/ai/chatCoachRetry.ts');
  assert.equal(shouldRetryCoachRequest(502, 'provider_error'), true);
  assert.equal(shouldRetryCoachRequest(503, 'usage_quota_error'), false);
  assert.equal(shouldRetryCoachRequest(429, 'ai_daily_limit'), false);
  assert.equal(shouldRetryCoachRequest(401, 'unauthorized'), false);
});