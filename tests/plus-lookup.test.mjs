import assert from 'node:assert/strict';
import test from 'node:test';

import { lookupPlus } from '../supabase/functions/_shared/plus.ts';

const PLUS = 'entl5652f868ba';
const NOW = 1_000;
const reply = (status, items) => async () => new Response(JSON.stringify({ active_entitlements: { items } }), { status });
const check = (fetchFn) => lookupPlus('user', 'sk_test', fetchFn, NOW);

test('recognizes a current Plus member', async () => {
  assert.equal(await check(reply(200, [{ entitlement_id: PLUS, expires_at: NOW + 1 }])), 'active');
  assert.equal(await check(reply(200, [{ entitlement_id: PLUS, expires_at: null }])), 'active');
});

test('everyone else is on the free plan', async () => {
  assert.equal(await check(reply(200, [])), 'inactive');
  assert.equal(await check(reply(200, [{ entitlement_id: PLUS, expires_at: NOW - 1 }])), 'inactive');
  assert.equal(await check(reply(200, [{ entitlement_id: 'other', expires_at: null }])), 'inactive');
  assert.equal(await check(reply(404, [])), 'inactive');
});

test('does not guess when RevenueCat cannot answer', async () => {
  assert.equal(await check(reply(500, [])), 'unknown');
  assert.equal(await check(reply(401, [])), 'unknown');
  assert.equal(await check(async () => { throw new Error('offline'); }), 'unknown');
  assert.equal(await check(async () => new Response('{}')), 'unknown');
});

test('without a key nobody is asked about and nobody has Plus', async () => {
  assert.equal(await lookupPlus('user', undefined, () => assert.fail('no request expected')), 'inactive');
});
