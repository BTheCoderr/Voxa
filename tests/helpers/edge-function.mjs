/**
 * Runs a real Edge Function (`supabase/functions/<name>/index.ts`) in Node with a made-up database,
 * AI, voice and RevenueCat, so its requests, answers and limits can be tested as a whole. Nothing
 * leaves the computer: an address that isn't set up here fails the test.
 */
import { registerHooks } from 'node:module';

const state = { env: {}, serve: undefined, routes: [] };

globalThis.Deno = {
  env: { get: (name) => state.env[name] },
  serve: (handler) => {
    state.serve = handler;
  },
};

registerHooks({
  resolve: (specifier, context, next) =>
    specifier.startsWith('https://esm.sh/@supabase/supabase-js@')
      ? next('@supabase/supabase-js', { ...context, parentURL: import.meta.url })
      : next(specifier, context),
});

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const USER = 'user-1';

/** One server with one signed-in person. `ai`, `voice` and `revenuecat` answer the outside calls. */
export async function startFunction(name, { env = {}, ai, voice, revenuecat } = {}) {
  await import(new URL(`../../supabase/functions/${name}/index.ts?${Math.random()}`, import.meta.url));
  const handler = state.serve;
  const coach = new Map();
  const tts = new Map();
  const calls = { ai: [], voice: [], revenuecat: 0 };
  const settings = {
    SUPABASE_URL: 'https://db.test',
    SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service',
    GROQ_API_KEY: 'made-up-groq',
    ELEVENLABS_API_KEY: 'made-up-voice',
    REVENUECAT_SECRET_KEY: 'made-up-revenuecat',
    ...env,
  };
  const row = (rows, day, empty) => rows.get(day) ?? rows.set(day, empty()).get(day);
  const coachRow = (day) => row(coach, day, () => ({ message_count: 0, session_count: 0 }));
  const ttsRow = (day) => row(tts, day, () => ({ request_count: 0, char_count: 0 }));

  const rpc = {
    increment_ai_coach_usage: ({ p_usage_date }) => void coachRow(p_usage_date).message_count++,
    increment_ai_coach_session: ({ p_usage_date }) => void coachRow(p_usage_date).session_count++,
    consume_tts_quota: ({ p_usage_date, p_chars, p_max_requests, p_max_chars }) => {
      const usage = ttsRow(p_usage_date);
      if (usage.request_count + 1 > p_max_requests || usage.char_count + p_chars > p_max_chars) return false;
      usage.request_count++;
      usage.char_count += p_chars;
      return true;
    },
    refund_tts_quota: ({ p_usage_date, p_chars }) => {
      ttsRow(p_usage_date).request_count--;
      ttsRow(p_usage_date).char_count -= p_chars;
    },
  };

  const fakeFetch = async (input, init = {}) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const headers = new Headers(init.headers ?? {});
    if (url.host === 'db.test') {
      if (url.pathname === '/auth/v1/user') {
        return headers.get('authorization') === 'Bearer signed-in'
          ? json({ id: USER, aud: 'authenticated', email: 'a@b.test' })
          : json({ message: 'invalid JWT' }, 401);
      }
      if (url.pathname === '/rest/v1/ai_coach_usage') {
        const usage = coach.get(url.searchParams.get('usage_date')?.replace('eq.', ''));
        return json(usage ? [usage] : []);
      }
      const call = rpc[url.pathname.replace('/rest/v1/rpc/', '')];
      if (call) return json(call(JSON.parse(init.body)) ?? null);
    }
    if (url.host === 'api.groq.com' && ai) {
      const request = JSON.parse(init.body);
      calls.ai.push(request);
      const answer = await ai(request, calls.ai.length);
      return answer instanceof Response
        ? answer
        : json({ choices: [{ message: { content: typeof answer === 'string' ? answer : JSON.stringify(answer) } }] });
    }
    if (url.host === 'api.elevenlabs.io' && voice) {
      calls.voice.push({ ...JSON.parse(init.body), voiceId: url.pathname.split('/').pop() });
      return voice(calls.voice.length);
    }
    if (url.host === 'api.revenuecat.com' && revenuecat) {
      calls.revenuecat++;
      return revenuecat();
    }
    throw new Error(`Unexpected request to ${url.host}${url.pathname}`);
  };

  return {
    calls,
    coach,
    tts,
    async post(body, token = 'signed-in') {
      state.env = settings;
      const before = { fetch: globalThis.fetch, log: console.log, warn: console.warn, error: console.error };
      const logs = [];
      globalThis.fetch = fakeFetch;
      console.log = console.warn = console.error = (...line) => logs.push(line.join(' '));
      try {
        const res = await handler(
          new Request('https://functions.test/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: typeof body === 'string' ? body : JSON.stringify(body),
          }),
        );
        return { status: res.status, body: await res.json(), logs: logs.join('\n') };
      } finally {
        globalThis.fetch = before.fetch;
        Object.assign(console, { log: before.log, warn: before.warn, error: before.error });
      }
    },
  };
}

export const today = () => new Date().toISOString().slice(0, 10);
export const PLUS = () =>
  json({ active_entitlements: { items: [{ entitlement_id: 'entl5652f868ba', expires_at: Date.now() + 86_400_000 }] } });
export const NO_PLUS = () => json({ active_entitlements: { items: [] } });
export const SOUND = () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'audio/mpeg' } });
export { json };
