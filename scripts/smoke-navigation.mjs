/**
 * Opens every screen of the web export the way a new and a returning person would, and walks through
 * the main journeys. The backend is a stand-in on this computer: no account, AI or network is used.
 *
 *   npm run test:navigation            exports the app first
 *   npm run test:navigation -- <dir>   uses an export made with the settings in EXPORT_ENV
 *
 * It needs Playwright with Chromium (`npm install --no-save playwright`). It does not replace a
 * phone: native modules, real deep links, purchases and sound are not part of a web export.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { PRACTICE_EVENTS } from '../constants/events.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.join(import.meta.dirname, '..');
const PORT = 8199;
const BASE = `http://localhost:${PORT}`;
const EXPORT_ENV = {
  CI: '1',
  EXPO_OFFLINE: '1',
  EXPO_NO_TELEMETRY: '1',
  EXPO_PUBLIC_AI_MODE: 'text',
  EXPO_PUBLIC_SUPABASE_URL: BASE,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'test',
  EXPO_PUBLIC_EVENTS_PREVIEW: '1',
};

let dist = process.argv[2];
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'voxa-web-'));
  const { status } = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', dist], {
    cwd: ROOT,
    env: { ...process.env, ...EXPORT_ENV },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  if (status !== 0) process.exit(status ?? 1);
}

// ─── Stand-in backend and file server ────────────────────────────────────────

const user = {
  id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'learner@example.com', is_anonymous: false,
  app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z',
};
// A made-up session for the stand-in backend. It opens nothing.
const encode = (part) => Buffer.from(JSON.stringify(part)).toString('base64url');
const session = {
  access_token: [encode({ alg: 'HS256' }), encode({ sub: 'u1', exp: 4e9 }), 'x'].join('.'), refresh_token: 'r', token_type: 'bearer',
  expires_in: 1e9, expires_at: 4e9, user,
};
const coach = { down: false, delay: 0, requests: [] };

function coachAnswer(body) {
  coach.requests.push(body);
  const review = {
    headline: 'Good start', strength: 'Clear answers', strengthTag: 'clarity', focus: 'Add a detail',
    focusTag: 'fluency', nextMission: 'Add one example', suggestedScenarioId: 'job_interview',
  };
  return {
    reply: 'Thank you. What did you learn from it?',
    corrections: [{ original: 'I leaded a team', improved: 'I led a team', explanation: 'Led is the past of lead.' }],
    encouragement: 'Clear answer.',
    ...(body.suggestReplies ? { suggestedReplies: ['I learned to listen.', 'It taught me patience.'] } : {}),
    ...(body.mode === 'review' ? { review } : {}),
    ...(body.mode === 'explain'
      ? { reply: 'A question about a lesson', breakdown: { parts: [{ text: 'learn', meaning: 'find out' }], grammar: 'Past simple.' } }
      : {}),
    _meta: { providerUsed: 'groq', usedFallback: false, coachingLanguage: 'en' },
  };
}

function api(url, method, body, headers) {
  if (url.pathname.includes('ai-chat-coach')) {
    if (coach.down) return [503, { error: 'down', code: 'provider_error' }];
    return method === 'GET' ? [200, { freePractice: { kind: 'once' } }] : [200, coachAnswer(JSON.parse(body))];
  }
  if (url.pathname.includes('/functions/v1/')) return [200, { configured: false }];
  if (url.pathname.includes('/auth/v1/user')) return [200, user];
  if (url.pathname.includes('/auth/v1/')) return [200, {}];
  const one = (headers.accept ?? '').includes('pgrst.object');
  return [200, one ? (method === 'POST' ? { id: 'c1' } : null) : []];
}

function findFile(pathname) {
  const clean = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, '');
  const exact = [clean, `${clean}.html`, path.join(clean, 'index.html')].find(
    (file) => file && fs.existsSync(path.join(dist, file)) && fs.statSync(path.join(dist, file)).isFile(),
  );
  if (exact || !clean) return exact ?? 'index.html';
  const folder = path.join(dist, path.dirname(clean));
  const dynamic = fs.existsSync(folder) && fs.readdirSync(folder).find((name) => /^\[.*\]\.html$/.test(name));
  return dynamic ? path.join(path.dirname(clean), dynamic) : '+not-found.html';
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE);
  if (/^\/(auth|rest|functions)\/v1\//.test(url.pathname)) {
    let body = '';
    for await (const chunk of req) body += chunk;
    if (coach.delay && url.pathname.includes('ai-chat-coach')) await new Promise((done) => setTimeout(done, coach.delay));
    const [status, json] = api(url, req.method, body, req.headers);
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(json));
    return;
  }
  const file = findFile(url.pathname);
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(path.join(dist, file)).pipe(res);
});
await new Promise((resolve) => server.listen(PORT, resolve));

// ─── What to open ────────────────────────────────────────────────────────────

/** Each screen file in `app/`, with an address and something it must show. */
const SCREENS = {
  'index.tsx': ['/', /Practice before|Voxa/],
  '+not-found.tsx': ['/nothing-here', /exist|find/i],
  '(onboarding)/welcome.tsx': ['/welcome', /Voxa/],
  '(onboarding)/language.tsx': ['/language', /Spanish/],
  '(onboarding)/goals.tsx': ['/goals', /.{20}/],
  '(onboarding)/level.tsx': ['/level', /.{20}/],
  '(onboarding)/microphone.tsx': ['/microphone', /How practice works/],
  '(auth)/sign-in.tsx': ['/sign-in', /password/i],
  'auth/callback.tsx': ['/auth/callback', /.{10}/],
  'auth/recovery.tsx': ['/auth/recovery', /password/i],
  'legal/privacy.tsx': ['/legal/privacy', /Privacy/],
  'legal/terms.tsx': ['/legal/terms', /Terms/],
  '(app)/(tabs)/index.tsx': ['/?tab', /coming up/i, 'returning'],
  '(app)/(tabs)/library.tsx': ['/library', /Difficult conversation/],
  '(app)/(tabs)/progress.tsx': ['/progress', /Your progress/],
  '(app)/(tabs)/profile.tsx': ['/profile', /Coach settings/],
  '(app)/coaching.tsx': ['/coaching', /Playback speed/],
  '(app)/phrases.tsx': ['/phrases', /Saved phrases/],
  '(app)/prepare.tsx': ['/prepare', /Job interview/],
  '(app)/plus.tsx': ['/plus', /Voxa Plus/],
  '(app)/history.tsx': ['/history', /.{10}/],
  '(app)/history/[conversationId].tsx': ['/history/c1', /.{10}/],
  '(app)/lesson-map.tsx': ['/lesson-map', /Guided lessons/],
  '(app)/lesson/[lessonId].tsx': ['/lesson/nope', /not found/i],
  '(app)/mastery.tsx': ['/mastery', /.{10}/],
  '(app)/trends.tsx': ['/trends', /.{10}/],
  '(app)/text-practice/[scenarioId].tsx': ['/text-practice/job_interview', /Job interview|first practice/],
  '(app)/conversation/[scenarioId].tsx': ['/conversation/job_interview', /.{10}/],
  '(app)/debug-health.tsx': ['/debug-health', /.{3}/],
  'event/[slug].tsx': ['/event/nope', /Event not found/],
};
const events = PRACTICE_EVENTS.map(({ slug, name }) => [`/event/${slug}`, new RegExp(name)]);

const failures = [];
const fail = (what) => {
  failures.push(what);
  console.error(`✖ ${what}`);
};

const files = fs
  .readdirSync(path.join(ROOT, 'app'), { recursive: true })
  .filter((file) => file.endsWith('.tsx') && !/(_layout|\+html)\.tsx$/.test(file));
for (const file of files) if (!SCREENS[file]) fail(`app/${file} has no navigation test. Add it to SCREENS.`);

const browser = await chromium.launch();

async function open(kind, viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport });
  context.setDefaultTimeout(8_000);
  if (kind === 'returning') {
    await context.addInitScript((saved) => {
      localStorage.setItem('@voxa/onboarding/v1/complete', 'true');
      localStorage.setItem('@voxa/ai-consent/v1/granted', 'true');
      localStorage.setItem('sb-localhost-auth-token', saved);
    }, JSON.stringify(session));
  }
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message.split('\n')[0]));
  return { context, page, problems };
}

/** The screen shows what it should and nothing crashed. */
async function check(label, page, problems, expected) {
  try {
    await page.waitForFunction(
      ([source, flags]) => new RegExp(source, flags).test(document.body.innerText),
      [expected.source, expected.flags],
    );
  } catch {
    const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 160);
    fail(`${label}: expected ${expected}, saw "${text}"`);
  }
  if (await page.getByText('Something went wrong').count()) fail(`${label}: shows the error screen`);
  for (const problem of problems.splice(0)) fail(`${label}: ${problem}`);
}

async function accessibility(label, page) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const { violations } = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: ['button-name', 'link-name', 'image-alt', 'label', 'aria-valid-attr-value', 'aria-required-attr', 'color-contrast'],
    }),
  );
  for (const { id, nodes } of violations) {
    fail(`${label}: accessibility rule ${id}: ${nodes.slice(0, 3).map(({ html }) => html.slice(0, 140)).join(' | ')}`);
  }
}

/** A link that arrives while the app is open. The router reads the address the same way. */
const warm = (page, url) =>
  page.evaluate((next) => {
    history.pushState(null, '', next);
    dispatchEvent(new PopStateEvent('popstate', { state: null }));
  }, url);

async function visitAll(kind) {
  const list = [...Object.values(SCREENS), ...events].filter(([, , only]) => !only || only === kind);
  const lanes = Array.from({ length: 4 }, (_, lane) => list.filter((_, index) => index % 4 === lane));
  await Promise.all(
    lanes.map(async (lane) => {
      const { context, page, problems } = await open(kind);
      for (const [url, expected] of lane) {
        await page.goto(BASE + url);
        await check(`${kind}, cold ${url}`, page, problems, expected);
        if (kind === 'returning') await accessibility(url, page);
      }
      await context.close();
    }),
  );
}

async function warmEvents() {
  const { context, page, problems } = await open('returning');
  await page.goto(BASE);
  await check('home before links', page, problems, /coming up/i);
  for (const [url, expected] of events) {
    await warm(page, url);
    await check(`warm ${url}`, page, problems, expected);
  }
  await context.close();
}

/** 200% text on a phone leaves half the width. Nothing may be cut off sideways. */
async function largeText() {
  const { context, page, problems } = await open('returning', { width: 195, height: 422 });
  for (const [url, expected] of [['/', /coming up/i], ['/prepare', /Job interview/], ['/coaching', /Playback/], ['/phrases', /Saved/], ['/plus', /Voxa/], events[0]]) {
    await page.goto(BASE + url);
    await check(`large text ${url}`, page, problems, expected);
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll('[role=button],[role=heading],a')]
        .filter((element) => {
          const { left, right, width } = element.getBoundingClientRect();
          // Pictures and icons keep their size when text grows.
          return /\w{2}/.test(element.textContent ?? '') && width > 0 && left >= 0 && right > innerWidth + 1;
        })
        .map((element) => element.textContent?.slice(0, 40)),
    );
    if (wide.length) fail(`large text ${url}: cut off: ${wide.slice(0, 4).join(', ')}`);
  }
  await context.close();
}

async function onboarding() {
  const { context, page, problems } = await open('new');
  await page.goto(BASE);
  await check('first launch', page, problems, /Voxa/);
  const button = (name) => page.getByRole('button', { name }).last();
  await button('Begin').click();
  await button(/Spanish/).click();
  await button('Continue').click();
  await page.waitForURL('**/goals');
  // The first goal: the button stays off until one is picked.
  await page.getByRole('button', { disabled: false }).filter({ hasNotText: /^(Continue|Go back|)$/ }).last().click();
  await button('Continue').click();
  await page.waitForURL('**/level');
  await page.getByRole('button').filter({ hasText: /Beginner|Starter|New/i }).last().click();
  await button('Continue').click();
  await button('Enter Voxa').click();
  await check('home after onboarding', page, problems, /coming up/i);
  await page.goto(`${BASE}/event/${PRACTICE_EVENTS[0].slug}`);
  await page.getByRole('button', { name: 'Create a free account to start' }).click();
  await check('event asks for an account', page, problems, /saves your progress/);
  await context.close();
}

async function practice() {
  const { context, page, problems } = await open('returning');
  const button = (name) => page.getByRole('button', { name }).last();
  await page.goto(`${BASE}/prepare`);
  await button('Job interview').click();
  await button('First time').click();
  await button('Surprise questions').click();
  await button('Stay calm').click();
  await button('Tomorrow').click();
  await page.getByLabel('What is it about? Optional').fill('A hotel front desk job');
  await button('See my practices').click();
  await check('prepared plan', page, problems, /Handle a surprise question/);
  await button(/^Start: /).first().click().catch(() => undefined);
  await page.getByRole('button', { name: 'Start text practice' }).click();

  const line = page.getByLabel('Your line');
  await line.fill('I leaded a team');
  await button('Send').click();
  await check('coach replies', page, problems, /What did you learn from it/);
  const sent = coach.requests.at(-1);
  if (!sent.sessionGoal?.includes('hotel front desk')) fail('the practice did not get the situation');

  await button(/^Save phrase/).click();
  await button('Try my line again').click();
  await line.fill('I led a team');
  await button('Send').click();
  await check('before and now', page, problems, /Before[\s\S]*Now/);
  await button('Break it down').click();
  await button('Explain this line').click();
  await check('breakdown', page, problems, /find out/);
  await button('Close').click();

  coach.down = true;
  await line.fill('Can you hear me?');
  await button('Send').click();
  await check('the coach is unavailable', page, problems, /temporarily unavailable/);
  if ((await line.inputValue()) !== 'Can you hear me?') fail('a failed line was not kept');
  coach.down = false;
  // The app closes while the coach is still answering: the line must come back, unsent.
  coach.delay = 1_500;
  await button('Send').click();
  await page.waitForFunction(() => !document.body.innerText.includes('temporarily unavailable'));
  await page.reload();
  coach.delay = 0;
  await button('Continue where I left off').click();
  await line.waitFor();
  if ((await line.inputValue()) !== 'Can you hear me?') fail('a line without a reply was lost when the app closed');
  const answers = await page.getByText('Thank you. What did you learn from it?').count();
  await button('Send').click();
  await page.waitForFunction(
    (before) => document.body.innerText.split('Thank you. What did you learn from it?').length - 1 > before, answers);

  await page.reload();
  await button('Continue where I left off').click();
  await check('resumed after a restart', page, problems, /Can you hear me/);
  await button('Finish session').click();
  await check('recap', page, problems, /Good start/);
  await accessibility('recap', page);
  await page.goto(`${BASE}/phrases`);
  await check('saved phrase', page, problems, /I led a team/);
  await context.setOffline(true);
  await warm(page, '/phrases');
  await check('phrases offline', page, problems, /I led a team/);
  await context.close();
}

/** Everything the app would like to have is missing. It must still open. */
async function noServices() {
  const { context, page, problems } = await open('returning');
  await context.route(/\/(auth|rest|functions)\/v1\//, (route) => route.abort());
  for (const [url, expected] of [['/', /coming up/i], ['/library', /Difficult/], ['/lesson-map', /Guided/], ['/progress', /progress/i], ['/profile', /Coach settings/]]) {
    await page.goto(BASE + url);
    await check(`no services ${url}`, page, problems, expected);
  }
  await context.close();
}

const journey = (name, run) => run().catch((error) => fail(`${name}: ${error.message.split('\n').slice(0, 3).join(' ')}`));
await Promise.all([
  journey('returning person, every screen', () => visitAll('returning')),
  journey('new person, every screen', () => visitAll('new')),
]);
await Promise.all([
  journey('event links while open', warmEvents),
  journey('large text', largeText),
  journey('onboarding', onboarding),
  journey('practice', practice),
  journey('no services', noServices),
]);

await browser.close();
server.close();
if (failures.length) {
  console.error(`\n${failures.length} problems.`);
  process.exit(1);
}
console.log(`Navigation OK: ${files.length} screens and ${events.length} event links for new and returning people, plus onboarding, practice, large text and no-service runs.`);
