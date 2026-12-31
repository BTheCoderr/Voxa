/** The app's own request code talking to the real server functions, with a made-up AI behind them. */
import assert from 'node:assert/strict';
import test from 'node:test';

import { code, loadAppModules } from './helpers/app-modules.mjs';
import { json, NO_PLUS, SOUND, startFunction } from './helpers/edge-function.mjs';

const PERF = '{ count() {}, summary: () => ({}) }';
loadAppModules({
  '@/lib/env': code("export const env = { aiChatCoachUrl: 'https://app.test/coach', elevenLabsTtsUrl: 'https://app.test/voice', supabaseAnonKey: 'anon' };"),
  '@/lib/ai/consent': code("export class AiConsentRequiredError extends Error {} export const AI_CONSENT_NEEDED_MESSAGE = ''; export const assertAiConsent = async () => {};"),
  '@/lib/perf/perf': code(`export const perf = ${PERF}; export const startTimer = () => ({ end() {} });`),
  '@/lib/supabase/client': code("export const supabase = { auth: { getSession: async () => ({ data: { session: { access_token: 'signed-in' } } }) } };"),
  'expo-audio': code('export const createAudioPlayer = () => {}; export const setAudioModeAsync = async () => {};'),
});
const app = await import('../lib/ai/chatCoach.ts');
const voice = await import('../lib/tts/elevenLabsTts.ts');

async function connect(name, options, change = (body) => body) {
  const server = await startFunction(name, options);
  globalThis.fetch = async (_url, init) => {
    const res = await server.post(change(JSON.parse(init.body)), init.headers.Authorization?.slice(7));
    return new Response(JSON.stringify(res.body), { status: res.status });
  };
  return server;
}
const ask = (fields = {}) => ({
  scenarioId: 'travel', learningPath: 'mandarin', userLevel: 'beginner', messages: [{ role: 'user', content: '你好' }],
  includeTranslation: true, includeRomanization: true, suggestReplies: true, ...fields,
});
const REPLY = {
  reply: '你好！你想喝什么？', replyTranslation: 'Hello! What would you like to drink?', replyRomanized: 'Nǐ hǎo! Nǐ xiǎng hē shénme?',
  suggestedReplies: ['我想喝茶。', '我想喝咖啡。'], encouragement: 'Nice start.',
  corrections: [{ original: '我想茶', improved: '我想喝茶。', explanation: 'Add the verb for drinking.', meaning: 'I would like some tea.' }],
};

test('a reply arrives whole: translation, pinyin, suggestions and corrections', async () => {
  await connect('ai-chat-coach', { ai: () => REPLY });
  const { reply, replyTranslation, replyRomanized, suggestedReplies, corrections, encouragement } = await app.fetchChatCoachReply(ask(), 'signed-in');
  assert.deepEqual({ reply, replyTranslation, replyRomanized, suggestedReplies, corrections, encouragement }, REPLY);
});

test('help that is missing or wrong is left out, and the reply still arrives', async () => {
  await connect('ai-chat-coach', { ai: () => ({ ...REPLY, replyTranslation: 7, replyRomanized: '你好', suggestedReplies: 'x', corrections: null }) });
  const answer = await app.fetchChatCoachReply(ask(), 'signed-in');
  assert.equal(answer.reply, REPLY.reply);
  assert.deepEqual([answer.replyTranslation, answer.replyRomanized, answer.corrections], [undefined, undefined, []]);
});

test('a phrase is taken apart, and a server that can’t do that says so plainly', async () => {
  const breakdown = { parts: [{ text: '喝', meaning: 'to drink', romanized: 'hē' }], grammar: 'The verb comes before the object.' };
  const phrase = () => app.fetchPhraseBreakdown(ask(), '我想喝茶。', 'signed-in');
  await connect('ai-chat-coach', { ai: () => ({ reply: 'I would like to drink tea.', breakdown }) });
  assert.deepEqual(await phrase(), { translation: 'I would like to drink tea.', ...breakdown });
  await connect('ai-chat-coach', { ai: () => REPLY }, (body) => ({ ...body, mode: 'unknown to an old server' }));
  await assert.rejects(phrase, /can’t break this line down/);
});

test('each failure becomes words that help', async () => {
  const cases = [
    [{ ai: () => json({}, 500) }, /temporarily unavailable/, 'provider_error'],
    [{ ai: () => json({}, 429) }, /busy right now/, 'ai_capacity'],
    [{ ai: () => json({ error: 'tokens per day (TPD)' }, 429) }, /limit for today/, 'ai_capacity'],
  ];
  for (const [options, text, reason] of cases) {
    await connect('ai-chat-coach', options);
    await assert.rejects(app.fetchChatCoachReply(ask(), 'signed-in'), (e) => text.test(e.message) && e.reason === reason);
  }
  await connect('ai-chat-coach', { ai: () => REPLY });
  await assert.rejects(app.fetchChatCoachReply(ask(), 'expired'), /sign in again/);
  await assert.rejects(app.fetchChatCoachReply(ask({ learningPath: 'arabic' }), 'signed-in'), (e) => e.reason === 'language_unavailable');

  const server = await connect('ai-chat-coach', { ai: () => REPLY, revenuecat: NO_PLUS });
  server.coach.set('1970-01-01', { message_count: 12, session_count: 1 });
  await assert.rejects(app.fetchChatCoachReply(ask(), 'signed-in'), /Voxa Plus/);

  globalThis.fetch = async () => {
    throw new TypeError('Network request failed');
  };
  await assert.rejects(app.fetchChatCoachReply(ask(), 'signed-in'), /Check your connection/);
});

test('voice: sound arrives, long lines are cut to what the server takes, and limits are explained', async () => {
  const server = await connect('elevenlabs-tts', { voice: SOUND, revenuecat: NO_PLUS });
  const say = (text) => voice.fetchTtsAudio({ text, scenarioId: 'travel', learningPath: 'spanish' });
  assert.equal((await say('Hola')).audioBase64, 'AQID');
  await say('a'.repeat(2000));
  assert.ok(server.calls.voice[1].text.length <= 500);
  server.tts.get('1970-01-01').request_count = 15;
  await assert.rejects(say('Hola'), (e) => /free voice plays/.test(voice.getTtsUserErrorMessage(e)));

  for (const status of [401, 402, 429, 500]) {
    await connect('elevenlabs-tts', { voice: () => json({ detail: { status: 'x' } }, status) });
    await assert.rejects(say('Hola'), (e) => voice.getTtsUserErrorMessage(e).length > 10);
  }
});
