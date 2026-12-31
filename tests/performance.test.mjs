import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

import { dropPrivate, limitEvents } from '../lib/analytics/redact.ts';
import { COUNTS, createRecorder, percentile, readSampleRate, speedOf, TIMINGS } from '../lib/perf/recorder.ts';

function setUp({ random = 0, sampleRate = 0.5, saved = [] } = {}) {
  const sent = [];
  const clock = { now: 0, day: '2027-01-01' };
  const recorder = createRecorder({
    send: (event, properties) => sent.push({ event, ...properties }),
    sampleRate,
    random: () => random,
    now: () => clock.now,
    today: () => clock.day,
    save: (state) => saved.push(structuredClone(state)),
  });
  return { clock, recorder, saved, sent };
}

// Made up, and put together here so that secret scanners don't take it for a real login.
const fakeToken = `${Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url')}.e30.x`;

test('the middle and the slowest five percent are counted the usual way', () => {
  const values = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.equal(percentile(values, 0.5), 50);
  assert.equal(percentile(values, 0.95), 95);
  assert.equal(percentile([7], 0.95), 7);
  assert.equal(percentile([], 0.5), null);
  assert.equal(speedOf(null), 'unknown');
  assert.deepEqual([2_999, 3_000, 7_999, 8_000].map(speedOf), ['fast', 'medium', 'medium', 'slow']);
});

test('a timing says what was measured, how long it took and the share that is sent', () => {
  const { recorder, sent } = setUp();
  recorder.timing('ai_reply', 1234.6, true, { kind: 'practice', learning_path: 'french', used_fallback: false });
  recorder.timing('ai_reply', 60_000, false, { kind: 'practice' }, 'timeout');
  assert.deepEqual(sent, [
    { event: 'perf_timing', metric: 'ai_reply', ms: 1235, ok: true, sample_rate: 0.5, kind: 'practice', learning_path: 'french', used_fallback: false },
    { event: 'perf_timing', metric: 'ai_reply', ms: 60_000, ok: false, sample_rate: 0.5, kind: 'practice', reason: 'timeout' },
  ]);
});

test('words, addresses and logins can’t get through a measurement', () => {
  const { recorder, sent } = setUp({ sampleRate: 1 });
  const secrets = ['I was fired last week', 'a@b.com', fakeToken, 'https://x.y/#access_token=1', 'SGVsbG8gYXVkaW8='];
  for (const secret of secrets) {
    for (const name of Object.keys(TIMINGS)) {
      const details = Object.fromEntries(['transcript', 'message', ...Object.keys(TIMINGS[name].details)].map((key) => [key, secret]));
      recorder.timing(name, 10, false, details, secret);
    }
    for (const name of Object.keys(COUNTS)) {
      recorder.count(name, Object.fromEntries(['text', ...Object.keys(COUNTS[name].details)].map((key) => [key, secret])));
    }
  }
  assert.ok(sent.length > 0);
  for (const event of sent) {
    assert.deepEqual(Object.keys(event).filter((key) => !['event', 'metric', 'ms', 'ok', 'sample_rate'].includes(key)), []);
    for (const secret of secrets) assert.ok(!JSON.stringify(event).includes(secret));
  }
});

test('impossible durations are thrown away', () => {
  const { recorder, sent } = setUp({ sampleRate: 1 });
  for (const ms of [-1, NaN, Infinity, 10 * 60_000]) recorder.timing('screen', ms, true, { screen: 'home' });
  assert.equal(sent.length, 0);
});

test('openings outside the sample send only the rare measurements', () => {
  const { recorder, sent } = setUp({ random: 0.5, sampleRate: 0.5 });
  recorder.timing('ai_reply', 100, true, { kind: 'practice' });
  recorder.timing('screen', 100, true);
  recorder.timing('startup', 100, true, { measured_from: 'runtime' });
  assert.deepEqual(sent.map(({ metric, sample_rate: rate }) => [metric, rate]), [['startup', 1]]);
  // The summary still knows about them, so milestones stay complete.
  assert.equal(recorder.summary().perf_ai_median_ms, 100);
});

test('the share can be changed with a setting, and a broken one is ignored', () => {
  assert.equal(readSampleRate('0.1', 0.5), 0.1);
  assert.equal(readSampleRate('0', 0.5), 0);
  for (const raw of [undefined, '', ' ', 'half', '2', '-1']) assert.equal(readSampleRate(raw, 0.5), 0.5);
});

test('each measurement has a daily limit that survives closing the app', () => {
  const { clock, recorder, saved, sent } = setUp({ sampleRate: 1 });
  recorder.timing('ai_reply', 1, true);
  assert.equal(saved.length, 0, 'nothing is saved before the earlier count is known');
  recorder.restore({ day: '2027-01-01', counts: { ai_reply: 30 } });
  for (let i = 0; i < 100; i += 1) recorder.timing('ai_reply', 1, true);
  assert.equal(sent.length, TIMINGS.ai_reply.perDay - 30);
  assert.equal(saved.at(-1).counts.ai_reply, TIMINGS.ai_reply.perDay);
  clock.day = '2027-01-02';
  recorder.timing('ai_reply', 1, true);
  assert.equal(sent.length, TIMINGS.ai_reply.perDay - 29);

  const next = setUp({ sampleRate: 1 });
  for (const broken of [null, 'x', { day: '2027-01-01' }, { day: '2026-12-31', counts: { ai_reply: 999 } }]) next.recorder.restore(broken);
  next.recorder.timing('ai_reply', 1, true);
  assert.equal(next.sent.length, 1);
});

test('one phone can’t send more than 230 measurements a day', () => {
  const most = [...Object.values(TIMINGS), ...Object.values(COUNTS)].reduce((sum, { perDay }) => sum + perDay, 0);
  assert.equal(most, 230);
});

test('a lost connection is reported once a minute, not for every try', () => {
  const { clock, recorder, sent } = setUp({ random: 0.99 });
  const fail = (service) => recorder.count('network_failure', { service, reason: 'network' });
  fail('account'); fail('account'); fail('coach');
  assert.equal(sent.length, 2);
  clock.now = 60_000;
  fail('account');
  assert.equal(sent.length, 3);
  assert.equal(recorder.summary().perf_failures, 4);
});

test('a milestone carries how that practice went, and the next one starts clean', () => {
  const { recorder } = setUp();
  recorder.timing('startup_usable', 900, true, { screen: 'home' });
  recorder.timing('paywall', 700, true);
  recorder.startPractice();
  for (const ms of [1_000, 9_000, 10_000]) recorder.timing('ai_reply', ms, true, { kind: 'practice' });
  recorder.timing('ai_reply', 20_000, true, { kind: 'review' });
  recorder.timing('ai_reply', 60_000, false);
  recorder.count('practice_interrupted');
  assert.deepEqual(recorder.summary(), {
    perf_speed: 'slow', perf_ai_median_ms: 9_000, perf_ai_slowest_ms: 10_000,
    perf_failures: 0, perf_interruptions: 1, perf_startup_ms: 900, perf_paywall_ms: 700,
  });
  recorder.startPractice();
  assert.equal(recorder.summary().perf_speed, 'unknown');
  assert.equal(recorder.summary().perf_startup_ms, 900);
});

test('the link that opened the app never leaves the phone, because it can hold a login', () => {
  const token = fakeToken;
  const sent = dropPrivate({
    event: 'Application Opened',
    properties: { url: `voxa://auth/callback#access_token=${token}&refresh_token=abc`, $app_version: '1.1.0' },
    $set_once: { $initial_current_url: `voxa://auth/recovery#access_token=${token}` },
  });
  assert.deepEqual(sent.properties, { $app_version: '1.1.0' });
  assert.deepEqual(sent.$set_once, {});
});

test('emails, keys and long texts are dropped from any event, ordinary values stay', () => {
  const ordinary = { scenario_id: 'job_interview', plan: '$rc_monthly', offering: 'default', locale: 'fr-FR', reason: 'http_503', ms: 12, ok: true, $screen_name: 'auth/callback', $session_id: 'a'.repeat(200) };
  const { properties } = dropPrivate({
    event: 'x',
    properties: { ...ordinary, a: 'write to a.b@c.co', b: 'Bearer abcdef', c: 'refresh_token=1', d: 'gsk' + '_abcdefghijk', e: 'word '.repeat(40) },
  });
  assert.deepEqual(properties, ordinary);
  assert.equal(dropPrivate(null), null);
});

test('a fault that repeats can’t send events without end', () => {
  let time = 0;
  const limit = limitEvents(3, () => time);
  assert.deepEqual([1, 2, 3, 4].map((n) => limit({ n })?.n ?? null), [1, 2, 3, null]);
  time = 60 * 60_000;
  assert.deepEqual(limit({ n: 5 }), { n: 5 });
  assert.equal(limit(null), null);
});

test('every filter runs before PostHog sends, and no event names an account or a practice', async () => {
  const root = new URL('../', import.meta.url);
  const client = await readFile(new URL('lib/analytics/clientRef.ts', root), 'utf8');
  assert.match(client, /before_send: \[redactErrors, dropPrivate, limitEvents\(/);
  for (const dir of ['app', 'components', 'lib']) {
    for (const name of (await readdir(new URL(dir, root), { recursive: true })).filter((f) => /\.tsx?$/.test(f))) {
      const source = await readFile(new URL(`${dir}/${name}`, root), 'utf8');
      for (const [call] of source.matchAll(/(?:track(?:Event|Once)|perf\.(?:count|timing))\([\s\S]*?\);/g)) {
        assert.doesNotMatch(call, /\b(conversation_id|user_id|userId|email|message): /, `${name}: ${call.slice(0, 120)}`);
      }
      assert.doesNotMatch(source, /posthog[\s\S]{0,20}\.identify\(|enableSessionReplay: true/, name);
    }
  }
});
