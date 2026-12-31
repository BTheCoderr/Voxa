/**
 * Uses the web export like a person would and reads what it sends to a stand-in for PostHog.
 *
 *   npm run test:performance             exports the app first
 *   npm run test:performance -- <dir>    uses an export made with the settings in EXPORT_ENV
 *
 * It fails when a measurement is missing, or when anything that was typed or a login leaves the app.
 * Nothing reaches the real PostHog. The times are from this computer, so they say nothing about phones.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

import { percentile } from '../lib/perf/recorder.ts';
import { session, startStandIn } from './web-stand-in.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 8197;
const BASE = `http://localhost:${PORT}`;
const EXPORT_ENV = {
  CI: '1',
  EXPO_OFFLINE: '1',
  EXPO_NO_TELEMETRY: '1',
  EXPO_PUBLIC_AI_MODE: 'text',
  EXPO_PUBLIC_SUPABASE_URL: BASE,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'test',
  EXPO_PUBLIC_POSTHOG_KEY: 'phc_test',
  EXPO_PUBLIC_POSTHOG_HOST: BASE,
  EXPO_PUBLIC_PERF_SAMPLE_RATE: '1',
};

let dist = process.argv[2];
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'voxa-performance-'));
  const { status } = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', dist], {
    cwd: path.join(import.meta.dirname, '..'),
    env: { ...process.env, ...EXPORT_ENV },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  if (status !== 0) process.exit(status ?? 1);
}

const TYPED = 'My manager Priya shouted at me';
const REPLY = 'That sounds hard. What did you say?';
const { coach, server } = await startStandIn({
  dist,
  port: PORT,
  answer: (body) => ({
    reply: REPLY, corrections: [], encouragement: 'Clear.',
    ...(body.mode === 'review'
      ? { review: { headline: 'Good', strength: 'Clear', strengthTag: 'clarity', focus: 'Detail', focusTag: 'fluency', nextMission: 'One example', suggestedScenarioId: 'job_interview' } }
      : {}),
    _meta: { providerUsed: 'groq', usedFallback: false, coachingLanguage: 'en' },
  }),
});

const browser = await chromium.launch();
const sent = [];
const failures = [];
const need = (ok, what) => {
  if (!ok) failures.push(what);
};

async function open(signedIn) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  context.setDefaultTimeout(10_000);
  await context.route(/\/(batch|flags|decide|array|e|i\/v0)\b/, async (route) => {
    const raw = route.request().postDataBuffer();
    if (/batch/.test(route.request().url()) && raw) {
      const text = (raw[0] === 0x1f ? gunzipSync(raw) : raw).toString();
      sent.push(...(JSON.parse(text).batch ?? []));
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":1,"featureFlags":{}}' });
  });
  if (signedIn) {
    await context.addInitScript((saved) => {
      localStorage.setItem('@voxa/onboarding/v1/complete', 'true');
      localStorage.setItem('@voxa/ai-consent/v1/granted', 'true');
      localStorage.setItem('sb-localhost-auth-token', saved);
    }, JSON.stringify(session));
  }
  return { context, page: await context.newPage() };
}
const wait = (page, ms) => page.waitForTimeout(ms);
/** The browser's version of leaving the app and coming back. */
const setVisible = (page, visible) =>
  page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
  }, visible ? 'visible' : 'hidden');

async function practice() {
  const { context, page } = await open(true);
  const button = (name) => page.getByRole('button', { name }).last();
  await page.goto(`${BASE}/`);
  await page.getByText(/coming up/i).first().waitFor();
  await page.goto(`${BASE}/text-practice/job_interview`);
  await button('Start text practice').click();
  const line = page.getByLabel('Your line');
  for (const delay of [100, 300, 900]) {
    coach.delay = delay;
    await line.fill(TYPED);
    await button('Send').click();
    await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
    await page.getByText(REPLY).nth([100, 300, 900].indexOf(delay)).waitFor();
  }
  await setVisible(page, false);
  await setVisible(page, true);
  coach.down = true;
  await line.fill(TYPED);
  await button('Send').click();
  await page.getByText(/temporarily unavailable/).waitFor();
  coach.down = false;
  coach.delay = 0;
  await button('Finish session').click();
  await page.getByText('One example').first().waitFor();
  await wait(page, 1_000);
  await page.goto(`${BASE}/plus`);
  await page.getByText('Voxa Plus').first().waitFor();
  await wait(page, 11_000);
  await context.close();
}

async function onboardingAndLink() {
  const { context, page } = await open(false);
  const button = (name) => page.getByRole('button', { name }).last();
  await page.goto(BASE);
  await button('Begin').click();
  await button(/Spanish/).click();
  await button('Continue').click();
  await page.waitForURL('**/goals');
  await page.getByRole('button', { disabled: false }).filter({ hasNotText: /^(Continue|Go back|)$/ }).last().click();
  await button('Continue').click();
  await page.waitForURL('**/level');
  await page.getByRole('button').filter({ hasText: /Beginner/i }).last().click();
  await button('Continue').click();
  await button('Enter Voxa').click();
  await wait(page, 11_000);
  await page.goto('about:blank');
  await page.goto(`${BASE}/auth/recovery#access_token=${session.access_token}&refresh_token=SECRET-REFRESH&type=recovery`);
  await wait(page, 11_000);
  await context.close();
}

try {
  await Promise.all([practice(), onboardingAndLink()]);
} catch (error) {
  failures.push(error.message.split('\n').slice(0, 3).join(' '));
}
await browser.close();
server.close();

const named = (event) => sent.filter((e) => e.event === event).map((e) => e.properties);
const timings = (metric) => named('perf_timing').filter((p) => p.metric === metric);
for (const metric of ['startup', 'startup_usable', 'screen', 'ai_reply', 'paywall']) need(timings(metric).length, `no ${metric} timing`);
// Two people open the app: four page loads for one and two for the other.
need(timings('startup').length <= 6, 'startup was measured more than once per opening');
need(timings('ai_reply').filter(({ ok }) => ok).length >= 3, 'fewer than three successful coach timings');
need(timings('ai_reply').some(({ ok, reason }) => !ok && reason === 'provider_error'), 'the failed coach reply was not measured');
need(named('network_failure').some(({ service }) => service === 'coach'), 'the coach failure was not counted');
need(named('practice_interrupted').length === 1 && named('practice_returned').length === 1, 'leaving and returning was not counted once');
const done = named('text_session_completed')[0];
need(done?.perf_speed === 'fast' && done.perf_failures === 1 && done.perf_interruptions === 1, 'the finished practice does not say how it went');
need(named('first_practice_completed')[0]?.perf_ai_median_ms > 0, 'the first practice does not carry its timing');
need(named('onboarding_completed')[0]?.perf_startup_ms > 0, 'onboarding does not carry the startup time');
need(named('Application Opened').length, 'PostHog’s own opening event is missing, so the link check proves nothing');

const everything = JSON.stringify(sent);
for (const secret of [TYPED, 'Priya', REPLY, session.access_token, 'SECRET-REFRESH', 'access_token', 'learner@example.com', '"u1"']) {
  need(!everything.includes(secret), `“${secret.slice(0, 20)}” left the app`);
}

if (failures.length) {
  console.error(failures.map((failure) => `✖ ${failure}`).join('\n'));
  process.exit(1);
}
const ms = timings('ai_reply').filter(({ ok }) => ok).map((p) => p.ms);
console.log(`Performance OK: ${sent.length} events, ${named('perf_timing').length} timings, nothing private. Coach on this computer: median ${percentile(ms, 0.5)} ms, 95th percentile ${percentile(ms, 0.95)} ms.`);
