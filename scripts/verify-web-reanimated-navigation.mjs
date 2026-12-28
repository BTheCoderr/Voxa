/**
 * Repeated web navigations to catch Reanimated layout cleanup errors on stack transitions.
 * Prerequisite: `npx expo start --web --port 8081 --clear`
 */
import { setTimeout as delay } from 'node:timers/promises';

const baseUrl = process.env.VOXA_WEB_URL ?? 'http://localhost:8081';

const navigationPlan = [
  { label: 'home', path: '/' },
  { label: 'library', path: '/library' },
  { label: 'progress', path: '/progress' },
  { label: 'profile', path: '/profile' },
  { label: 'onboarding-welcome', path: '/welcome' },
  { label: 'onboarding-language', path: '/language' },
  { label: 'sign-in', path: '/sign-in' },
  { label: 'text-practice-open', path: '/text-practice/customer_support' },
  { label: 'text-practice-back-home', path: '/library' },
  { label: 'voice-practice-open', path: '/conversation/customer_support' },
  { label: 'voice-practice-back-home', path: '/' },
  { label: 'plus-modal', path: '/plus' },
  { label: 'history-modal', path: '/history' },
  { label: 'legal-privacy', path: '/legal/privacy' },
];

function isAnimationFailure(text) {
  const hay = text.toLowerCase();
  return (
    hay.includes("reading 'top'") ||
    hay.includes('componentstyle') ||
    hay.includes('layoutreanimation') ||
    hay.includes('domutils') ||
    hay.includes('componentutils')
  );
}

async function main() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  const failures = [];
  const pushFailure = (kind, detail) => {
    failures.push({ kind, detail });
    console.error(kind, detail);
  };

  page.on('pageerror', (error) => {
    if (isAnimationFailure(error.message)) {
      pushFailure('pageerror', error.message);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (isAnimationFailure(text)) pushFailure('console', text);
  });

  for (let round = 0; round < 2; round += 1) {
    for (const step of navigationPlan) {
      await page.goto(`${baseUrl}${step.path}`, { waitUntil: 'networkidle', timeout: 60_000 });
      await delay(400);
      await page.goBack({ waitUntil: 'networkidle', timeout: 60_000 }).catch(() => {});
      await delay(2500);
    }
  }

  await browser.close();

  if (failures.length > 0) {
    console.error(`\n${failures.length} Reanimated-related failure(s) detected.`);
    process.exit(1);
  }
  console.log('No Reanimated layout cleanup errors during navigation stress test.');
}

await main();