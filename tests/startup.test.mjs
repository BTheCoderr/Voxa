import assert from 'node:assert/strict';
import test from 'node:test';

import { redactErrors } from '../lib/analytics/redact.ts';
import { isFreePracticeMarkCurrent } from '../lib/purchases/plans.ts';
import { retentionDay, runStartupTasks, withFallback } from '../lib/startup/tasks.ts';

test('one broken service never stops the others', async () => {
  const ran = [];
  const failed = [];
  runStartupTasks(
    [
      { name: 'purchases', run: () => { throw new Error('no store'); } },
      { name: 'diagnostics', run: () => Promise.reject(new Error('no storage')) },
      { name: 'reminders', run: () => ran.push('reminders') },
    ],
    (name) => failed.push(name),
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(ran, ['reminders']);
  assert.deepEqual(failed, ['purchases', 'diagnostics']);
});

test('a slow or failing read uses the fallback, and says so once', async () => {
  let notes = 0;
  const note = () => { notes += 1; };
  assert.equal(await withFallback(Promise.resolve('saved'), 'fallback', 50, note), 'saved');
  assert.equal(await withFallback(Promise.reject(new Error('x')), 'fallback', 50, note), 'fallback');
  assert.equal(await withFallback(new Promise(() => undefined), 'fallback', 5, note), 'fallback');
  assert.equal(notes, 2);
});

test('error reports never carry what someone wrote', () => {
  const sent = redactErrors({
    event: '$exception',
    properties: {
      $exception_message: 'Unexpected token: my boss is awful',
      $exception_list: [{ type: 'SyntaxError', value: 'my boss is awful', stacktrace: { frames: [] } }],
      screen: 'index',
    },
  });
  assert.doesNotMatch(JSON.stringify(sent), /boss/);
  assert.equal(sent.properties.$exception_list[0].type, 'SyntaxError');
  assert.equal(sent.properties.screen, 'index');
  assert.equal(redactErrors(null), null);
});

test('retention counts calendar days from the first visit', () => {
  assert.equal(retentionDay('2027-01-01', '2027-01-02'), 1);
  assert.equal(retentionDay('2027-01-01', '2027-01-31'), 30);
  assert.equal(retentionDay('2027-01-01', '2027-01-01'), null);
  assert.equal(retentionDay('2027-01-01', '2027-01-05'), null);
});

test('the free practice comes back each day only when the server allows it', () => {
  const current = (mark, kind) => isFreePracticeMarkCurrent(mark, 'u1', kind, '2027-01-02');
  assert.equal(current('u1', 'once'), true);
  assert.equal(current('u1@2027-01-01', 'once'), true);
  assert.equal(current('u1@2027-01-01', 'daily'), false);
  assert.equal(current('u1@2027-01-02', 'daily'), true);
  assert.equal(current('u2@2027-01-02', 'once'), false);
  assert.equal(current(null, 'once'), false);
});

test('analytics events are never given what someone wrote', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const root = new URL('../', import.meta.url);
  const files = (await Promise.all(['app', 'components', 'lib'].map(async (dir) =>
    (await readdir(new URL(dir, root), { recursive: true })).filter((f) => /\.tsx?$/.test(f)).map((f) => `${dir}/${f}`)))).flat();
  for (const file of files) {
    const source = await readFile(new URL(file, root), 'utf8');
    for (const [call] of source.matchAll(/track(?:Event|Once)\([\s\S]*?\);/g)) {
      const written = /\b(draft|situation(?!:|\.trim)|context(?!\.trim)|heard|transcript|content|email|phrase\.text|m\.text|error\.message|e\.message)\b(?!:)/;
      const values = call.replace(/\/\/.*/g, '').replace(/'[^']*'/g, '').replace(/Boolean\([^)]*\)+/g, '').replace(/plan\.situation|content\.data/g, '');
      assert.doesNotMatch(values, written, `${file}: ${call.slice(0, 160)}`);
    }
  }
});
