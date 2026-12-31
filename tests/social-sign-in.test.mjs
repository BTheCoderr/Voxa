import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appleUserId, socialButtons } from '../lib/auth/providers.ts';
import { createClientSecret, revokeAppleAccess } from '../supabase/functions/delete-account/apple.ts';
import { createDeleteAccountHandler } from '../supabase/functions/delete-account/handler.ts';

const iphone = { os: 'ios', appleAvailable: true };
const on = { external: { apple: true, google: true } };

test('buttons only show for providers that are switched on', () => {
  assert.deepEqual(socialButtons(on, iphone), { apple: true, google: true });
  assert.deepEqual(socialButtons({ external: { email: true } }, iphone), { apple: false, google: false });
  assert.deepEqual(socialButtons(null, iphone), { apple: false, google: false });
});

test('an iPhone never offers Google without Apple', () => {
  assert.deepEqual(socialButtons({ external: { google: true } }, iphone), { apple: false, google: false });
  assert.deepEqual(socialButtons(on, { os: 'ios', appleAvailable: false }), { apple: false, google: false });
  assert.deepEqual(socialButtons(on, { os: 'android', appleAvailable: false }), { apple: false, google: true });
});

test('finds the Apple ID on an account', () => {
  const apple = { provider: 'apple', id: 'row', identity_data: { sub: 'apple-1' } };
  assert.equal(appleUserId({ identities: [{ provider: 'email', id: 'x' }, apple] }), 'apple-1');
  assert.equal(appleUserId({ identities: [{ provider: 'google', id: 'x' }] }), null);
  assert.equal(appleUserId(null), null);
});

async function testKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64');
  const keys = {
    teamId: 'TEAM',
    keyId: 'KEY',
    clientId: 'com.example.app',
    privateKey: `-----BEGIN PRIVATE KEY-----\\n${der}\\n-----END PRIVATE KEY-----`,
  };
  return { keys, publicKey: pair.publicKey };
}

test('signs a client secret Apple can verify', async () => {
  const { keys, publicKey } = await testKeys();
  const [header, claims, signature] = (await createClientSecret(keys, 1000)).split('.');
  assert.deepEqual(JSON.parse(Buffer.from(header, 'base64url')), { alg: 'ES256', kid: 'KEY', typ: 'JWT' });
  assert.deepEqual(JSON.parse(Buffer.from(claims, 'base64url')), {
    iss: 'TEAM',
    iat: 1000,
    exp: 1300,
    aud: 'https://appleid.apple.com',
    sub: 'com.example.app',
  });
  assert.ok(
    await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      Buffer.from(signature, 'base64url'),
      Buffer.from(`${header}.${claims}`),
    ),
  );
});

test('trades the code for a refresh token and revokes it', async () => {
  const { keys } = await testKeys();
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push([url, new URLSearchParams(init.body)]);
    return Response.json(url.endsWith('/token') ? { refresh_token: 'refresh-1' } : {});
  };
  assert.equal(await revokeAppleAccess('code-1', keys, fakeFetch), true);
  assert.equal(calls[0][0], 'https://appleid.apple.com/auth/token');
  assert.equal(calls[0][1].get('code'), 'code-1');
  assert.equal(calls[1][0], 'https://appleid.apple.com/auth/revoke');
  assert.equal(calls[1][1].get('token'), 'refresh-1');
  assert.equal(await revokeAppleAccess('bad', keys, async () => new Response('', { status: 400 })), false);
});

function deletion(revokeApple, overrides = {}) {
  const handler = createDeleteAccountHandler({
    getUserIdFromToken: async () => 'user-1',
    deleteRows: async () => null,
    deleteAuthUser: async () => null,
    revokeApple,
    ...overrides,
  });
  return (body) =>
    handler(
      new Request('https://example.test', {
        method: 'POST',
        headers: { Authorization: 'Bearer t' },
        body: JSON.stringify({ confirmation: 'DELETE', ...body }),
      }),
    );
}

test('deleting an account disconnects Apple, and an Apple failure never blocks it', async () => {
  const codes = [];
  const ok = await deletion(async (code) => codes.push(code) > 0)({ appleAuthorizationCode: 'c1' });
  assert.deepEqual(await ok.json(), { deleted: true, appleRevoked: true });
  assert.deepEqual(codes, ['c1']);

  const failed = await deletion(async () => {
    throw new Error('apple down');
  })({ appleAuthorizationCode: 'c1' });
  assert.equal(failed.status, 200);
  assert.deepEqual(await failed.json(), { deleted: true, appleRevoked: false });
});

test('a failed deletion leaves Apple connected', async () => {
  let revoked = false;
  const res = await deletion(async () => (revoked = true), { deleteAuthUser: async () => 'no' })({
    appleAuthorizationCode: 'c1',
  });
  assert.equal(res.status, 500);
  assert.equal(revoked, false);
});
