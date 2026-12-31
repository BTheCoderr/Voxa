/**
 * The two AI functions as a whole: today's App Store version (1.0.1) and 1.1.0 against the same
 * server. The 1.0.1 requests have exactly the fields that version sends.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { FREE_USAGE_DATE } from '../supabase/functions/ai-chat-coach/limits.ts';
import { json, NO_PLUS, PLUS, SOUND, startFunction, today } from './helpers/edge-function.mjs';

const REPLY = { reply: 'Thanks for telling me. What did you do next in that project?', corrections: [], encouragement: 'Good start.' };
const REVIEW = {
  ...REPLY,
  review: {
    headline: 'Clear and calm', strength: 'You gave an example.', strengthTag: 'clarity', focus: 'Shorter answers.',
    focusTag: 'conciseness', nextMission: 'Try it again with one example.', suggestedScenarioId: 'job_interview',
  },
};
const ai = (request) => (/"review"/.test(request.messages[0].content) ? REVIEW : REPLY);
const lines = (count) =>
  Array.from({ length: count * 2 - 1 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `Line ${i}` }));
const ask = (count, fields = {}) => ({
  scenarioId: 'job_interview', learningPath: 'business_english', userLevel: 'beginner', messages: lines(count), ...fields,
});
const NEW = { plusReady: true };

test('the App Store version keeps its 20 replies and 5 practices a day on the new server', async () => {
  const server = await startFunction('ai-chat-coach', { ai, revenuecat: NO_PLUS });
  for (let practice = 0; practice < 5; practice++) {
    for (const body of [ask(1), ask(2), ask(3), ask(3, { mode: 'review' })]) {
      const res = await server.post(body);
      assert.equal(res.status, 200, res.logs);
      assert.equal(typeof res.body.reply, 'string');
      if (body.mode === 'review') assert.equal(res.body.review.strengthTag, 'clarity');
    }
  }
  assert.deepEqual(server.coach.get(today()), { message_count: 20, session_count: 5 });
  assert.equal(server.coach.has(FREE_USAGE_DATE), false, 'the one free practice of 1.1.0 is left for after the update');

  const over = await server.post(ask(1));
  assert.equal(over.status, 429);
  assert.equal(over.body.code, 'ai_daily_limit');
  assert.match(over.body.error, /today.*tomorrow/);
  assert.doesNotMatch(over.body.error, /Plus/);
  server.coach.clear();
  assert.equal((await server.post(ask(1))).status, 200, 'and starts again the next day');
});

test('1.1.0 gets one free practice, then Plus', async () => {
  const server = await startFunction('ai-chat-coach', { ai, revenuecat: NO_PLUS });
  for (const body of [ask(1, NEW), ask(2, NEW), ask(3, NEW), ask(3, { ...NEW, mode: 'review' })]) {
    assert.equal((await server.post(body)).status, 200);
  }
  assert.equal(server.calls.revenuecat, 0);
  const over = await server.post(ask(1, NEW));
  assert.equal(over.status, 429);
  assert.match(over.body.error, /Plus/);
});

test('a Plus member goes on, and is never called free when RevenueCat is down', async () => {
  for (const [revenuecat, status] of [[PLUS, 200], [NO_PLUS, 429], [() => json({}, 500), 503]]) {
    const server = await startFunction('ai-chat-coach', { ai, revenuecat });
    server.coach.set(FREE_USAGE_DATE, { message_count: 5, session_count: 1 });
    const res = await server.post(ask(1, NEW));
    assert.equal(res.status, status);
    assert.equal(server.coach.get(today())?.message_count, status === 200 ? 1 : undefined);
    if (status === 503) assert.equal(res.body.code, 'plan_check_failed');
  }
});

test('the daily limits of older versions can be switched off later', async () => {
  const server = await startFunction('ai-chat-coach', { ai, env: { OLD_APPS_DAILY_LIMITS: 'false' } });
  assert.equal((await server.post(ask(1))).status, 200);
  assert.equal(server.coach.get(FREE_USAGE_DATE).message_count, 1);
});

test('a failed reply is never counted, and the second model answers when the first can’t', async () => {
  const cases = [
    [() => json({ error: 'down' }, 500), 502, 'provider_error'],
    [() => json({ error: 'Rate limit: tokens per day (TPD)' }, 429), 429, 'ai_capacity'],
    [() => 'not JSON', 502, 'provider_error'],
    [() => ({ corrections: [] }), 502, 'provider_error'],
  ];
  for (const [broken, status, code] of cases) {
    const server = await startFunction('ai-chat-coach', { ai: broken });
    const res = await server.post(ask(1, NEW));
    assert.deepEqual([res.status, res.body.code], [status, code]);
    assert.equal(server.calls.ai.length, 2);
    assert.equal(server.coach.size, 0);

    const recovers = await startFunction('ai-chat-coach', { ai: (request, call) => (call === 1 ? broken() : REPLY) });
    const ok = await recovers.post(ask(1, NEW));
    assert.equal(ok.status, 200);
    assert.equal(ok.body._meta.usedFallback, true);
  }
});

test('translation, pinyin and suggestions reach the app', async () => {
  const mandarin = {
    reply: '你好！你想喝什么？', replyTranslation: 'Hello! What would you like to drink?',
    replyRomanized: 'Nǐ hǎo! Nǐ xiǎng hē shénme?', suggestedReplies: ['我想喝茶。', '我想喝咖啡。'], corrections: [], encouragement: 'Nice.',
  };
  const server = await startFunction('ai-chat-coach', { ai: () => mandarin });
  const help = { ...NEW, learningPath: 'mandarin', includeTranslation: true, includeRomanization: true, suggestReplies: true };
  const { body } = await server.post(ask(1, help));
  for (const field of ['reply', 'replyTranslation', 'replyRomanized', 'suggestedReplies']) assert.deepEqual(body[field], mandarin[field]);
  assert.match(server.calls.ai[0].messages[0].content, /replyRomanized/);

  const old = await startFunction('ai-chat-coach', { ai: () => ({ reply: mandarin.reply, corrections: [], encouragement: '' }) });
  await old.post(ask(1, { learningPath: 'mandarin' }));
  assert.doesNotMatch(old.calls.ai[0].messages[0].content, /replyRomanized|replyTranslation/);
});

test('French and Arabic are refused until the server allows them', async () => {
  for (const learningPath of ['french', 'arabic']) {
    const coach = await startFunction('ai-chat-coach', { ai });
    const refused = await coach.post(ask(1, { ...NEW, learningPath }));
    assert.deepEqual([refused.status, refused.body.code], [400, 'language_unavailable']);
    const voice = await startFunction('elevenlabs-tts', { voice: SOUND });
    assert.equal((await voice.post({ ...NEW, text: 'Bonjour', learningPath })).status, 400);
    assert.equal(coach.calls.ai.length + voice.calls.voice.length, 0);
  }
});

test('nobody practices without signing in, and bad requests cost nothing', async () => {
  const server = await startFunction('ai-chat-coach', { ai });
  assert.equal((await server.post(ask(1), null)).status, 401);
  assert.equal((await server.post(ask(1), 'anon')).status, 401);
  for (const body of ['{', '[]', {}, ask(1, { messages: [] }), ask(1, { mode: 'other' }), ask(1, { messages: [{ role: 'system', content: 'x' }] })]) {
    assert.equal((await server.post(body)).status, 400);
  }
  assert.equal(server.calls.ai.length, 0);
});

test('logs never hold what someone said, the reply or a key', async () => {
  const secret = 'My manager Priya shouted at me';
  for (const answer of [() => ({ ...REPLY, reply: `You said ${secret}` }), () => json({ error: secret }, 400)]) {
    const server = await startFunction('ai-chat-coach', { ai: answer });
    const { logs } = await server.post(ask(1, { messages: [{ role: 'user', content: secret }], sessionGoal: secret, remember: secret }));
    assert.doesNotMatch(logs, /Priya|made-up-groq|signed-in/);
  }
  const voice = await startFunction('elevenlabs-tts', { voice: SOUND });
  assert.doesNotMatch((await voice.post({ text: secret })).logs, /Priya|made-up-voice|signed-in/);
});

test('voice: 60 plays a day for the App Store version, 15 in all for 1.1.0', async () => {
  for (const [fields, plays, code] of [[{}, 60, 'tts_daily_limit'], [NEW, 15, 'tts_free_used']]) {
    const server = await startFunction('elevenlabs-tts', { voice: SOUND, revenuecat: NO_PLUS });
    const play = () => server.post({ text: 'Hello there', voiceId: 'v1', scenarioId: 'travel', learningPath: 'spanish', ...fields });
    for (let i = 0; i < plays; i++) {
      const res = await play();
      assert.equal(res.status, 200);
      assert.equal(res.body.audioBase64, 'AQID');
    }
    const over = await play();
    assert.deepEqual([over.status, over.body.code], [429, code]);
    assert.equal(server.calls.voice.length, plays);
  }
});

test('a voice play that fails is given back', async () => {
  for (const voice of [() => json({ detail: { status: 'quota_exceeded', message: 'none left' } }, 401), () => { throw new Error('network'); }]) {
    const server = await startFunction('elevenlabs-tts', { voice });
    const res = await server.post({ ...NEW, text: 'Hello', learningPath: 'mandarin' });
    assert.ok(res.status >= 500 && res.body.code, JSON.stringify(res.body));
    assert.deepEqual(server.tts.get(FREE_USAGE_DATE), { request_count: 0, char_count: 0 });
  }
});
