/**
 * Opens the app the way a French or Arabic speaker would, and checks every screen: right text
 * direction, nothing cut off sideways and no English left over. Then it practices French and Arabic,
 * and English with explanations in French and Arabic. The replies are the examples in `evaluation/`.
 *
 *   npm run test:languages                      exports the app first
 *   npm run test:languages -- <dir> [captures]  uses an export made with EXPORT_ENV, and saves pictures
 *
 * Passing means that the app works in these languages. It says nothing about how good the French or
 * the Arabic is: that needs a fluent reader.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { CATALOGS } from '../lib/i18n/core.ts';
import { addPhrase } from '../lib/phrases/phrasebook.ts';
import { isWrongLanguage } from '../supabase/functions/ai-chat-coach/languageCheck.ts';
import { stripVowelMarks } from '../supabase/functions/_shared/textKeys.ts';
import { session, startStandIn } from './web-stand-in.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.join(import.meta.dirname, '..');
const PORT = 8198;
const EXPORT_ENV = {
  CI: '1',
  EXPO_OFFLINE: '1',
  EXPO_NO_TELEMETRY: '1',
  EXPO_PUBLIC_AI_MODE: 'text',
  EXPO_PUBLIC_SUPABASE_URL: `http://localhost:${PORT}`,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'test',
  EXPO_PUBLIC_EVENTS_PREVIEW: '1',
  EXPO_PUBLIC_FRENCH_ENABLED: 'true',
  EXPO_PUBLIC_ARABIC_ENABLED: 'true',
  EXPO_PUBLIC_COACHING_LANGUAGES: 'fr,ar',
  EXPO_PUBLIC_INTERFACE_LANGUAGES: 'fr,ar',
};

let dist = process.argv[2];
const captures = process.argv[3];
if (captures) fs.mkdirSync(captures, { recursive: true });
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'voxa-languages-'));
  const { status } = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', dist], {
    cwd: ROOT,
    env: { ...process.env, ...EXPORT_ENV },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  if (status !== 0) process.exit(status ?? 1);
}

// ─── The coach, played by the review examples ────────────────────────────────

const examples = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation', `${name}.json`), 'utf8')).interactions;
const LINES = [...examples('french'), ...examples('arabic'), ...examples('english-for-french-speakers'), ...examples('english-for-arabic-speakers')];

const TEXTS = {
  fr: {
    encouragement: 'Bien dit.', headline: 'Un bon début', strength: 'Vos réponses sont claires.', focus: 'Ajouter un détail précis.',
    nextMission: 'Donnez un exemple dans chaque réponse.', about: 'Le conditionnel sert à demander poliment.', part: 'une demande polie',
  },
  ar: {
    encouragement: 'أحسنت.', headline: 'بداية جيدة', strength: 'إجاباتك واضحة.', focus: 'إضافة تفصيل محدد.',
    nextMission: 'اذكر مثالًا في كل إجابة.', about: 'نستعمل هذه الصيغة للطلب بلطف.', part: 'طلب بلطف',
  },
  en: {
    encouragement: 'Well said.', headline: 'A good start', strength: 'Your answers are clear.', focus: 'Add one precise detail.',
    nextMission: 'Give an example in each answer.', about: 'This form makes a request polite.', part: 'a polite request',
  },
};

function answer(body) {
  const help = body.coachingLanguage ?? 'en';
  const words = TEXTS[help];
  const said = body.messages?.at(-1)?.content;
  const item = LINES.find(({ explainedIn, learner }) => learner === said && explainedIn === help) ?? LINES.find(({ learner }) => learner === said);
  const { headline, strength, focus, nextMission } = words;
  return {
    reply: body.mode === 'explain' || body.mode === 'review' ? words.about : (item?.reply ?? 'Bonjour, vous êtes prêt ?'),
    ...(item ? { replyTranslation: item.explainedIn === help ? item.replyMeans : words.about } : {}),
    ...(item?.romanized && body.includeRomanization ? { romanized: item.romanized } : {}),
    corrections: item?.explainedIn === help ? item.corrections : [],
    encouragement: words.encouragement,
    ...(body.mode === 'review'
      ? { review: { headline, strength, strengthTag: 'clarity', focus, focusTag: 'fluency', nextMission, suggestedScenarioId: 'restaurant' } }
      : {}),
    ...(body.mode === 'explain' ? { breakdown: { parts: [{ text: item?.reply.split(' ')[0] ?? said, meaning: words.part }], grammar: words.about } } : {}),
    _meta: { providerUsed: 'groq', usedFallback: false, coachingLanguage: help },
  };
}

/** A few weeks of finished practices, so progress, trends and the journal have something to show. */
const DAY = 86_400_000;
const ago = (days) => new Date(Date.now() - days * DAY).toISOString();
function savedRows(language) {
  const path = { fr: 'arabic', ar: 'french' }[language];
  const words = TEXTS[language];
  const example = LINES.find(({ corrections, id }) => corrections.length && id.startsWith(path));
  const titles = [['restaurant', 'Restaurant'], ['job_interview', 'Job interview'], ['small_talk', 'Small talk']];
  const conversations = [1, 2, 4, 9, 12, 16].map((days, index) => {
    const [scenario_id, scenario_title] = titles[index % 3];
    const { headline, strength, focus, nextMission } = words;
    return {
      id: `c${index + 1}`, user_id: 'u1', scenario_id, scenario_title, learning_path: path, status: 'completed', summary: words.about,
      coach_review: { headline, strength, strengthTag: index % 2 ? 'clarity' : 'vocabulary', focus, focusTag: index < 4 ? 'grammar' : 'fluency', nextMission, suggestedScenarioId: 'restaurant' },
      started_at: ago(days), ended_at: ago(days), xp_awarded: 20, user_level: 'beginner', ai_provider_used: 'groq', ai_used_fallback: false,
    };
  });
  const corrections = conversations.map(({ id, started_at }, index) => ({
    id: `k${index}`, conversation_id: id, user_id: 'u1', body: example.corrections[0].improved, original: example.corrections[0].original,
    improved: example.corrections[0].improved, explanation: words.about, created_at: started_at,
  }));
  return { conversations, corrections, user_progress: [{ user_id: 'u1', xp_total: 120, current_streak: 2, longest_streak: 4, last_activity_date: ago(1).slice(0, 10) }] };
}

let language = 'fr';
const { base, coach, server } = await startStandIn({
  dist,
  port: PORT,
  answer,
  rows: (table, query) => {
    const rows = savedRows(language)[table] ?? [];
    const path = query.get('learning_path')?.replace('eq.', '');
    return path ? rows.filter(({ learning_path }) => learning_path === path) : rows;
  },
});

// ─── Checks ──────────────────────────────────────────────────────────────────

const failures = [];
const fail = (what) => {
  if (failures.includes(what)) return;
  failures.push(what);
  console.error(`✖ ${what}`);
};

/** Names that stay in Latin letters, and texts that are meant to be in another language. */
const NAMES = /Voxa|Plus|Groq|Google|Gemini|ElevenLabs|Apple|App Store|iPhone|OpenAI|PostHog|RevenueCat|Supabase|Sentry|AI|XP|English|Français|Español|learner@example\.com|https?:\S+|\S+@\S+|XP/g;

/** English that someone reading the app in French or Arabic would see. */
async function leftovers(page, language, meant = []) {
  const texts = await page.evaluate(() => {
    const seen = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const parent = walker.currentNode.parentElement;
      if (!parent || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName) || !parent.getClientRects().length) continue;
      if (walker.currentNode.textContent.trim()) seen.push(walker.currentNode.textContent.trim());
    }
    for (const element of document.querySelectorAll('[aria-label],[placeholder]')) {
      seen.push(element.getAttribute('aria-label') ?? '', element.getAttribute('placeholder') ?? '');
    }
    return [...new Set(seen.filter(Boolean))];
  });
  const catalog = CATALOGS[language];
  return texts.filter((text) => {
    if (meant.some((line) => line.includes(text))) return false;
    if (text in catalog && catalog[text] !== text && !Object.values(catalog).includes(text)) return true;
    const rest = text.replace(NAMES, '');
    return /[A-Za-z]{3}/.test(rest) && isWrongLanguage(rest, language) && isWrongLanguage(rest, 'fr') && !isWrongLanguage(rest, 'en');
  });
}

/** Text and buttons that are cut off, or that make the page scroll sideways. */
const cutOff = (page) =>
  page.evaluate(() => {
    const scrolls = (element) => {
      for (let at = element.parentElement; at; at = at.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(at).overflowX) && at.scrollWidth > at.clientWidth + 1) return true;
      }
      return false;
    };
    return [...document.querySelectorAll('[role=button],[role=heading],a,[dir=auto]')]
      .filter((element) => {
        const { left, right, width } = element.getBoundingClientRect();
        return /\p{L}{2}/u.test(element.textContent ?? '') && width > 0 && (right > innerWidth + 1 || left < -1) && !scrolls(element);
      })
      .map((element) => element.textContent.slice(0, 40));
  });

const browser = await chromium.launch();

async function open(language, { learning, onboarded = true, coachingLanguage = language, ...preferences } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: captures ? 2 : 1 });
  context.setDefaultTimeout(8_000);
  const example = LINES.find(({ corrections, id }) => corrections.length && id.startsWith((learning ?? 'arabic').replace('business_', '')));
  const phrases = learning
    ? addPhrase([], { text: example.corrections[0].improved, original: example.corrections[0].original, path: learning, kind: 'correction' }, Date.now() - 3 * DAY)
    : [];
  await context.addInitScript(
    ([language, learning, onboarded, coaching, saved, phrases]) => {
      if (localStorage.getItem('smoke-ready')) return;
      localStorage.setItem('smoke-ready', '1');
      localStorage.setItem('voxa.interface-language.v1', language);
      if (coaching) localStorage.setItem('@voxa/preferences/v1/coaching', coaching);
      if (learning) localStorage.setItem('@voxa/preferences/v1/language', learning);
      if (!onboarded) return;
      localStorage.setItem('@voxa/onboarding/v1/complete', 'true');
      localStorage.setItem('@voxa/ai-consent/v1/granted', 'true');
      localStorage.setItem('sb-localhost-auth-token', saved);
      localStorage.setItem('@voxa/phrases/v1/u1', phrases);
    },
    [language, learning === 'business_english' ? 'english_business' : learning, onboarded, JSON.stringify({ coachingLanguage, ...preferences }), JSON.stringify(session), JSON.stringify(phrases)],
  );
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message.split('\n')[0]));
  return { context, page, problems };
}

/** The app adds invisible direction marks around quoted phrases, so those are left out here. */
const sees = (page, text) =>
  page
    .waitForFunction((wanted) => document.body.innerText.replace(/[\u2066-\u2069]/g, '').replace(/\s+/g, ' ').includes(wanted), text.replace(/\s+/g, ' '))
    .catch(() => {
      throw new Error(`"${text}" isn't on the screen`);
    });

async function settle(page) {
  // The first text may be a tab bar or a loading note.
  await page.waitForFunction(() => document.querySelector('[role=heading],[role=button]') && !document.querySelector('[role=progressbar]')).catch(() => undefined);
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await page.waitForFunction(() => document.body.innerText.trim().length > 25);
  await page.waitForTimeout(captures ? 500 : 0);
  await page.evaluate(() => document.fonts.ready);
}

async function check(label, page, problems, language, { english = false, meant } = {}) {
  await settle(page);
  const dir = await page.evaluate(() => document.documentElement.dir);
  if (dir !== (language === 'ar' ? 'rtl' : 'ltr')) fail(`${label}: the page runs ${dir}`);
  if (!english) for (const text of await leftovers(page, language, meant)) fail(`${label}: still English: "${text.slice(0, 80)}"`);
  for (const text of await cutOff(page)) fail(`${label}: cut off: "${text}"`);
  for (const problem of problems.splice(0)) fail(`${label}: ${problem}`);
  if (captures) await page.screenshot({ path: path.join(captures, `${label.replace(/[^\w-]+/g, '-')}.png`) });
}

const SCREENS = {
  home: '/', library: '/library', progress: '/progress', profile: '/profile', 'coach-settings': '/coaching', phrases: '/phrases',
  prepare: '/prepare', plus: '/plus', history: '/history', 'history-entry': '/history/c1', 'lesson-map': '/lesson-map', mastery: '/mastery',
  trends: '/trends', practice: '/text-practice/restaurant', event: '/event/airport-english', 'event-missing': '/event/nope', 'not-found': '/nothing-here',
  'sign-in': '/sign-in', recovery: '/auth/recovery',
};

async function screens(language, learning) {
  const list = Object.entries(SCREENS);
  await Promise.all(
    [0, 1, 2].map(async (lane) => {
      const { context, page, problems } = await open(language, { learning });
      for (const [name, url] of list.filter((_, index) => index % 3 === lane)) {
        await page.goto(base + url);
        await check(`${language}-${name}`, page, problems, language);
      }
      await context.close();
    }),
  );
}

/** Welcome, language, goal, level and how practice works, without knowing any English. */
async function onboarding(language, learn) {
  const { context, page, problems } = await open(language, { onboarded: false });
  const tr = (text) => CATALOGS[language][text] ?? text;
  const button = (name) => page.getByRole('button', { name }).last();
  await page.goto(base);
  await check(`${language}-welcome`, page, problems, language);
  await button(tr('Begin')).click();
  await button(new RegExp(tr(learn))).click();
  await check(`${language}-choose-language`, page, problems, language);
  await button(tr('Continue')).click();
  await page.waitForURL('**/goals');
  await button(new RegExp(tr('Move through the world'))).click();
  await check(`${language}-goals`, page, problems, language);
  await button(tr('Continue')).click();
  await page.waitForURL('**/level');
  await button(new RegExp(tr('Beginner'))).click();
  await check(`${language}-level`, page, problems, language);
  await button(tr('Continue')).click();
  await page.waitForURL('**/microphone');
  await check(`${language}-how-practice-works`, page, problems, language);
  await button(tr('Enter Voxa')).click();
  await page.waitForURL((url) => !url.pathname.includes('microphone'));
  await check(`${language}-home-new`, page, problems, language);
  await context.close();
}

/** One line of practice, its correction and translation, then the recap. */
async function practice(name, language, learning, item, preferences = {}) {
  const { context, page, problems } = await open(language, { learning, romanization: true, ...preferences });
  const tr = (text) => (language === 'en' ? text : (CATALOGS[language][text] ?? text));
  const button = (label) => page.getByRole('button', { name: tr(label) }).last();
  const english = language === 'en';
  await page.goto(`${base}/text-practice/${item.scenarioId}`);
  await check(`${name}-before`, page, problems, language, { english });
  await button('Start text practice').click();
  const line = page.getByLabel(tr('Your line'));
  await line.fill(item.learner);
  const wanted = learning === 'arabic' ? 'rtl' : 'ltr';
  const direction = await line.evaluate((element) => getComputedStyle(element).direction);
  if (direction !== wanted) fail(`${name}: typing runs ${direction}`);
  if (captures) await page.screenshot({ path: path.join(captures, `${name}-typing.png`) });
  await button('Send').click();
  await page.getByText(item.reply).first().waitFor();
  const reply = await page.getByText(item.reply).first().evaluate((element) => getComputedStyle(element).direction);
  if (reply !== wanted) fail(`${name}: the reply runs ${reply}`);
  if (item.corrections[0]) await sees(page, item.corrections[0].explanation);
  const sent = coach.requests.findLast(({ messages }) => messages?.at(-1)?.content === item.learner);
  if (sent.learningPath !== learning) fail(`${name}: practiced ${sent.learningPath}`);
  if ((sent.coachingLanguage ?? 'en') !== item.explainedIn) fail(`${name}: explained in ${sent.coachingLanguage}`);
  await check(`${name}-reply`, page, problems, language, { english, meant: [item.reply, item.learner, sent.messages[0].content] });
  await button('Finish session').click();
  await page.getByText(TEXTS[item.explainedIn].headline).first().waitFor();
  await check(`${name}-recap`, page, problems, language, { english });
  await context.close();
}

/** Opens one lesson of each level. */
async function lessons(language, learning) {
  const { context, page, problems } = await open(language, { learning });
  const short = learning === 'french' ? 'fr' : 'ar';
  for (const level of ['beginner', 'intermediate', 'advanced']) {
    const lesson = LESSONS.getLessonsForPath(learning, level)[0];
    await page.goto(`${base}/lesson/${lesson.id}`);
    // Vowel marks are only shown to beginners unless someone asks for them.
    const text = level === 'beginner' ? lesson.phrases[0].text : stripVowelMarks(lesson.phrases[0].text);
    await page.getByText(text).first().waitFor().catch(() => fail(`${lesson.id}: its phrases are missing`));
    await check(`${language}-lesson-${short}-${level}`, page, problems, language);
  }
  await context.close();
}

/** French stays as it was after a stretch of Arabic. */
async function switching() {
  const { context, page, problems } = await open('en', { learning: 'french' });
  const has = (key) => page.evaluate((name) => localStorage.getItem(name), key);
  const button = (label) => page.getByRole('button', { name: label }).last();
  const items = { french: LINES.find(({ id }) => id === 'french-beginner-1'), arabic: LINES.find(({ id }) => id === 'arabic-beginner-1') };
  for (const learning of ['french', 'arabic']) {
    await page.goto(base);
    await page.evaluate((path) => localStorage.setItem('@voxa/preferences/v1/language', path), learning);
    await page.goto(`${base}/text-practice/restaurant`);
    await button('Start text practice').click();
    await page.getByLabel('Your line').fill(items[learning].learner);
    await button('Send').click();
    await page.getByText(items[learning].reply).first().waitFor();
  }
  await settle(page);
  for (const learning of ['french', 'arabic']) {
    const kept = JSON.parse((await has(`@voxa/practice/v1/unfinished/${learning}`)) ?? 'null');
    if (kept?.learningPath !== learning || !JSON.stringify(kept.messages).includes(items[learning].learner)) fail(`switching: the ${learning} practice was lost`);
  }
  await page.evaluate(() => localStorage.setItem('@voxa/preferences/v1/language', 'french'));
  await page.goto(`${base}/text-practice/restaurant`);
  await button('Continue where I left off').click();
  await page.getByText(items.french.learner).first().waitFor();
  await check('switching-back-to-french', page, problems, 'en', { english: true });
  await context.close();
}

const LESSONS = await import('../constants/lessonPaths.ts');
const example = (id) => LINES.find((item) => item.id === id);
const journey = (name, run) => run().catch((error) => fail(`${name}: ${error.message.split('\n').slice(0, 3).join(' ')}`));

// Saved rows depend on the app's language, so the two run one after the other.
for (language of ['fr', 'ar']) {
  const learning = language === 'fr' ? 'arabic' : 'french';
  const now = language;
  await Promise.all([
    journey(`${now} screens`, () => screens(now, learning)),
    journey(`${now} onboarding`, () => onboarding(now, now === 'fr' ? 'Arabic' : 'French')),
    journey(`${now} lessons`, () => lessons(now, learning)),
    journey(`${now} English practice`, () => practice(`${now}-learning-english`, now, 'business_english', example(now === 'fr' ? 'english-for-fr-1' : 'english-for-ar-1'))),
  ]);
}
await Promise.all([
  journey('French practice', () => practice('learn-french', 'en', 'french', example('french-beginner-1'))),
  journey('Arabic practice', () => practice('learn-arabic', 'en', 'arabic', example('arabic-beginner-2'), { vowelMarks: true })),
  journey('switching', switching),
]);

await browser.close();
server.close();
if (failures.length) {
  console.error(`\n${failures.length} problems.`);
  process.exit(1);
}
console.log(`Languages OK: ${Object.keys(SCREENS).length} screens, onboarding, lessons and English practice in French and Arabic, plus French and Arabic practice.`);
