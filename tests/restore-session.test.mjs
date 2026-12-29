import assert from 'node:assert/strict';
import test from 'node:test';

import { restoreSession } from '../lib/auth/restoreSession.ts';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('a quick check reports the saved login once', async () => {
  const updates = [];
  restoreSession(async () => ({ data: { session: 's' } }), (u) => updates.push(u), 20);
  await wait(40);
  assert.deepEqual(updates, [{ session: 's', reconnecting: false }]);
});

test('a slow check opens the app as reconnecting, then delivers the login', async () => {
  const updates = [];
  restoreSession(
    () => wait(40).then(() => ({ data: { session: 's' } })),
    (u) => updates.push(u),
    10,
  );
  await wait(70);
  assert.deepEqual(updates, [
    { session: null, reconnecting: true },
    { session: 's', reconnecting: false },
  ]);
});

test('giving up offline stays reconnecting; signed out and storage errors do not', async () => {
  const results = [];
  const run = (getSession) => restoreSession(getSession, (u) => results.push(u.reconnecting), 20);
  run(async () => ({ data: { session: null }, error: { name: 'AuthRetryableFetchError' } }));
  await wait(5);
  run(async () => ({ data: { session: null }, error: null }));
  await wait(5);
  run(async () => {
    throw new Error('storage');
  });
  await wait(40);
  assert.deepEqual(results, [true, false, false]);
});

test('nothing is reported after cancelling', async () => {
  const updates = [];
  restoreSession(async () => ({ data: { session: 's' } }), (u) => updates.push(u), 5)();
  await wait(20);
  assert.deepEqual(updates, []);
});
