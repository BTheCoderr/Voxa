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
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { PRACTICE_EVENTS } from '../constants/events.ts';
import { findGuide } from '../constants/guides/index.ts';
import { session, startStandIn } from './web-stand-in.mjs';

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

function coachAnswer(body) {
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

const { coach, server } = await startStandIn({ dist, port: PORT, answer: coachAnswer });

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
  '(app)/(tabs)/library.tsx': ['/library', /Ser and estar|Tell me about yourself/],
  '(app)/guide/[guideId].tsx': ['/guide/es_guide_ser_estar', /The pattern/],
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
const more = [['/library?view=conversations', /Difficult conversation/], ['/guide/zh_guide_bu_mei', /Common mistakes/], ['/guide/nope', /Guide not found/]];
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
  const list = [...Object.values(SCREENS), ...more, ...events].filter(([, , only]) => !only || only === kind);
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
  for (const [url, expected] of [['/', /coming up/i], ['/prepare', /Job interview/], ['/coaching', /Playback/], ['/phrases', /Saved/], ['/library', /Open guide/], ['/guide/es_guide_past', /The pattern/], ['/plus', /Voxa/], events[0]]) {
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

/** Find a guide, learn it, miss a question, fix it, recall the lines, then use them with the coach. */
async function learn() {
  const { context, page, problems } = await open('returning');
  const button = (name) => page.getByRole('button', { name }).last();
  const tab = (name) => page.getByRole('tab', { name, exact: true }).last();
  const guide = findGuide('es_guide_gustar');
  await page.addInitScript(() => localStorage.setItem('@voxa/preferences/v1/language', 'spanish'));
  await page.goto(`${BASE}/library`);
  await page.getByLabel('Search the guides').fill('encanta');
  await button(guide.title).click();
  await check('guide', page, problems, /Yo gusto la música/);
  await button('Check yourself').click();
  for (const [index, { answer, options }] of guide.check.entries()) {
    await page.getByRole('button', { name: options[index === 0 ? (answer + 1) % options.length : answer], exact: true }).last().click();
  }
  await check('a missed question is explained', page, problems, /Not this time[^]*two of them: gustan/);
  await accessibility('answered questions', page);
  await button('Try the missed ones again').click();
  await page.getByRole('button', { name: guide.check[0].options[guide.check[0].answer], exact: true }).last().click();
  await check('guide finished', page, problems, /Completed[^]*say it without looking/);
  await button('Go to Say it').click();
  if ((await page.innerText('body')).includes(guide.examples[0].text)) fail('the answer shows before the learner tries');
  await button(`Show the answer: ${guide.examples[0].means}`).click();
  await check('recall', page, problems, new RegExp(guide.examples[0].text));
  await accessibility('recall', page);
  await button('Save all for review').click();
  await check('saved together', page, problems, /Saved for review/);
  await button('Start practice').click();
  await page.getByRole('button', { name: 'Start text practice' }).click();
  await page.getByLabel('Your line').fill('Me gusta el cine');
  await button('Send').click();
  await check('practice from a guide', page, problems, /What did you learn from it/);
  const sent = coach.requests.find(({ messages }) => messages.at(-1).content === 'Me gusta el cine');
  if (sent?.learningPath !== 'spanish' || !sent.sessionGoal?.includes(guide.mission)) fail('the coach did not get the guide’s task');
  await page.goto(`${BASE}/library`);
  await check('progress is kept', page, problems, /1 of 8 guides finished/);
  await tab('Conversations').click();
  await check('conversations', page, problems, /Difficult conversation/);
  await context.close();
}

/** Every event opens its own practices, and one event is played from the link to its recap. */
async function playEvents() {
  const { context, page, problems } = await open('returning');
  const button = (name) => page.getByRole('button', { name }).last();
  const practiceStep = async (event, index, finish) => {
    const step = event.steps[index];
    const before = coach.requests.length;
    await button(/^(Start|Continue)$/).click();
    await page.getByRole('button', { name: 'Start text practice' }).click();
    const line = page.getByLabel('Your line');
    await line.fill(`Line for ${event.slug}`);
    await button('Send').click();
    await page.waitForFunction(() => /What did you learn from it/.test(document.body.innerText));
    const sent = coach.requests.slice(before).find(({ messages }) => messages.at(-1).content === `Line for ${event.slug}`);
    if (sent?.scenarioId !== step.scenarioId) fail(`${event.slug}: opened ${sent?.scenarioId}, not ${step.scenarioId}`);
    if (!sent?.sessionGoal?.includes(step.mission.slice(0, 40))) fail(`${event.slug}: the coach did not get the task`);
    if (event.path && sent?.learningPath !== event.path) fail(`${event.slug}: practiced ${sent?.learningPath}`);
    if (!finish) return;
    await button('Finish session').click();
    await page.waitForFunction(() => /Good start/.test(document.body.innerText));
  };

  for (const event of PRACTICE_EVENTS.slice(1)) {
    await page.goto(`${BASE}/event/${event.slug}`);
    await practiceStep(event, 0, false);
    await page.evaluate(() => Object.keys(localStorage).filter((key) => /unfinished/i.test(key)).forEach((key) => localStorage.removeItem(key)));
  }
  const [event] = PRACTICE_EVENTS;
  for (const [index] of event.steps.entries()) {
    await page.goto(`${BASE}/event/${event.slug}`);
    await check(`${event.slug}, step ${index + 1}`, page, problems, new RegExp(`${index} of ${event.steps.length} done`));
    await practiceStep(event, index, true);
  }
  await page.goto(`${BASE}/event/${event.slug}`);
  await check('finished event', page, problems, /You finished it/);
  await context.close();
}

/** Everything the app would like to have is missing. It must still open. */
async function noServices() {
  const { context, page, problems } = await open('returning');
  await context.route(/\/(auth|rest|functions)\/v1\//, (route) => route.abort());
  for (const [url, expected] of [['/', /coming up/i], ['/library', /Open guide/], ['/library?view=conversations', /Difficult/], ['/guide/be_guide_star', /The pattern/], ['/lesson-map', /Guided/], ['/progress', /progress/i], ['/profile', /Coach settings/]]) {
    await page.goto(BASE + url);
    await check(`no services ${url}`, page, problems, expected);
  }
  await context.close();
}

/** A connection that never answers. Home must open with what is on the phone. */
async function silentServices() {
  const { context, page, problems } = await open('returning');
  await context.route(/\/(rest|functions)\/v1\//, () => {});
  await page.goto(`${BASE}/`);
  await check('silent services /', page, problems, /coming up/i);
  await context.close();
}

/** French and Arabic open only for an account that the server marked. Signing out closes them again. */
async function languageTesters() {
  const { context, page, problems } = await open('new');
  await page.goto(`${BASE}/language`);
  await check('languages for everyone', page, problems, /Spanish/);
  if (/French|Arabic/.test(await page.innerText('body'))) fail('French or Arabic is offered to everyone.');

  const tester = { ...session, user: { ...session.user, app_metadata: { voxa_language_tester: true } } };
  await page.evaluate((saved) => localStorage.setItem('sb-localhost-auth-token', saved), JSON.stringify(tester));
  await page.goto(`${BASE}/language`);
  await page.waitForFunction(() => localStorage.getItem('voxa.language-tester.v1') === 'true');
  await page.waitForTimeout(1_500);
  await page.goto(`${BASE}/language`);
  await check('languages for a tester', page, problems, /French[^]*Arabic/);

  await page.evaluate((saved) => localStorage.setItem('sb-localhost-auth-token', saved), JSON.stringify(session));
  await page.goto(`${BASE}/language`);
  await page.waitForFunction(() => localStorage.getItem('voxa.language-tester.v1') === 'false');
  await page.waitForTimeout(1_500);
  await page.goto(`${BASE}/language`);
  await check('languages after tester access ended', page, problems, /Spanish/);
  if (/French|Arabic/.test(await page.innerText('body'))) fail('French or Arabic stayed open after tester access ended.');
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
  journey('learning from a guide', learn),
  journey('playing events', playEvents),
  journey('no services', noServices),
  journey('silent services', silentServices),
  journey('language testers', languageTesters),
]);

await browser.close();
server.close();
if (failures.length) {
  console.error(`\n${failures.length} problems.`);
  process.exit(1);
}
console.log(`Navigation OK: ${files.length} screens and ${events.length} event links for new and returning people, plus onboarding, practice, every event, large text and no-service runs.`);
