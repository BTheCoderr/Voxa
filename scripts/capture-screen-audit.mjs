/**
 * Captures Expo Web routes for the UI audit contact sheet.
 * Prerequisites: `npx expo start --web --port 8081` running with .env loaded.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outRoot = path.join(root, 'screen-audit', 'captures');
const baseUrl = process.env.VOXA_WEB_URL ?? 'http://localhost:8081';

const viewports = [
  { id: '375x667', width: 375, height: 667 },
  { id: '390x844', width: 390, height: 844 },
  { id: '430x932', width: 430, height: 932 },
];

/** Reachable on web without native modules; auth-gated screens show gate UI. */
const routes = [
  { id: 'boot-index', path: '/', name: 'App boot / redirect' },
  { id: 'onboarding-welcome', path: '/welcome', name: 'Onboarding welcome' },
  { id: 'onboarding-language', path: '/language', name: 'Language selection' },
  { id: 'onboarding-level', path: '/level', name: 'Difficulty selection' },
  { id: 'onboarding-goals', path: '/goals', name: 'Goals' },
  { id: 'onboarding-mic', path: '/microphone', name: 'Microphone primer' },
  { id: 'auth-sign-in', path: '/sign-in', name: 'Sign in' },
  { id: 'auth-recovery', path: '/auth/recovery', name: 'Password recovery' },
  { id: 'home', path: '/', name: 'Home (after onboarding cookie)' },
  { id: 'library', path: '/library', name: 'Conversation library' },
  { id: 'progress', path: '/progress', name: 'Progress' },
  { id: 'profile', path: '/profile', name: 'Profile / settings' },
  { id: 'plus', path: '/plus', name: 'Subscription / Voxa Plus' },
  { id: 'history', path: '/history', name: 'Conversation history' },
  { id: 'mastery', path: '/mastery', name: 'Correction mastery' },
  { id: 'trends', path: '/trends', name: 'Progress trends' },
  { id: 'text-customer-support', path: '/text-practice/customer_support', name: 'Text practice — Customer Support' },
  { id: 'text-job-interview', path: '/text-practice/job_interview', name: 'Text practice — Job interview' },
  { id: 'voice-customer-support', path: '/conversation/customer_support', name: 'Voice practice — Customer Support' },
  { id: 'legal-privacy', path: '/legal/privacy', name: 'Privacy' },
  { id: 'legal-terms', path: '/legal/terms', name: 'Terms' },
  { id: 'not-found', path: '/__screen_audit_missing__', name: 'Not found' },
  { id: 'retention-preview', path: '/retention-preview', name: 'Dev retention preview' },
];

async function main() {
  const { chromium } = await import('playwright');
  fs.mkdirSync(outRoot, { recursive: true });

  const browser = await chromium.launch();
  const manifest = [];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    for (const route of routes) {
      const url = `${baseUrl}${route.path}`;
      const file = `${route.id}__${vp.id}.png`;
      const filePath = path.join(outRoot, file);
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 45_000 });
        await page.waitForTimeout(800);
        await page.screenshot({ path: filePath, fullPage: true });
        manifest.push({ ...route, viewport: vp.id, file, status: 'captured', method: 'rendered' });
        console.log('OK', vp.id, route.id);
      } catch (error) {
        manifest.push({
          ...route,
          viewport: vp.id,
          file,
          status: 'failed',
          method: 'rendered',
          error: error instanceof Error ? error.message : String(error),
        });
        console.warn('FAIL', vp.id, route.id);
      }
    }
    await context.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(outRoot, 'manifest.json'), JSON.stringify(manifest, null, 2));

  const contactHtml = buildContactSheet(manifest.filter((m) => m.status === 'captured'));
  fs.writeFileSync(path.join(root, 'screen-audit', 'contact-sheet.html'), contactHtml);
  console.log(`Wrote ${manifest.length} entries to screen-audit/captures/`);
}

function buildContactSheet(items) {
  const cards = items
    .map(
      (m) => `
      <figure>
        <img src="captures/${m.file}" alt="${m.name} ${m.viewport}" loading="lazy" />
        <figcaption><strong>${m.name}</strong><br/>${m.viewport} · ${m.id}</figcaption>
      </figure>`,
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Voxa screen audit contact sheet</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #210f26; color: #fffaf1; margin: 0; padding: 24px; }
    h1 { font-size: 1.5rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
    figure { margin: 0; background: #301938; border-radius: 12px; overflow: hidden; border: 1px solid #998399; }
    img { width: 100%; height: auto; display: block; background: #fffaf1; }
    figcaption { font-size: 12px; padding: 10px 12px; line-height: 1.35; }
  </style>
</head>
<body>
  <h1>Voxa — full app contact sheet</h1>
  <p>Rendered via Expo Web. Native-only flows (signed-in AI sessions, mic permission sheets) require device QA.</p>
  <div class="grid">${cards}</div>
</body>
</html>`;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});