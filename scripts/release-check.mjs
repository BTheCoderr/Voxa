/**
 * Everything that must pass before a release candidate goes to review. Stops with an error when
 * anything critical fails. It builds nothing, publishes nothing and uses no paid service.
 *
 *   npm run release:check                 code, tests, bundles and navigation
 *   npm run release:check -- --settings   only the production settings, read from the environment:
 *                                         eas env:exec production "npm run release:check -- --settings"
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const problems = [];

function checkSettings() {
  const { env } = process;
  const need = (ok, message) => ok || problems.push(message);
  need(/^https:\/\//.test(env.EXPO_PUBLIC_SUPABASE_URL ?? ''), 'EXPO_PUBLIC_SUPABASE_URL is missing or not https.');
  need(env.EXPO_PUBLIC_SUPABASE_ANON_KEY, 'EXPO_PUBLIC_SUPABASE_ANON_KEY is missing.');
  need(/^appl_/.test(env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS ?? ''), 'EXPO_PUBLIC_REVENUECAT_API_KEY_IOS must be the App Store public key.');
  need(env.EXPO_PUBLIC_POSTHOG_KEY, 'EXPO_PUBLIC_POSTHOG_KEY is missing, so crashes would go unseen.');
  need((env.EXPO_PUBLIC_AI_MODE ?? 'text') === 'text', 'EXPO_PUBLIC_AI_MODE must be text. Live voice is not ready.');
  for (const name of ['EXPO_PUBLIC_EVENTS_PREVIEW', 'EXPO_PUBLIC_SCREENSHOT_MODE']) {
    need(env[name] !== '1', `${name} is on. It is only for testing.`);
  }
  // Anything with this prefix ends up readable inside the app. Values are never printed.
  for (const [name, value] of Object.entries(env)) {
    if (name.startsWith('EXPO_PUBLIC_') && SECRET.test(value ?? '')) problems.push(`${name} looks like a private key.`);
  }
  for (const name of ['FRENCH_ENABLED', 'ARABIC_ENABLED', 'COACHING_LANGUAGES', 'INTERFACE_LANGUAGES']) {
    if (env[`EXPO_PUBLIC_${name}`]) console.log(`! ${name} is on. Fluent review must be done: VOXA_LANGUAGE_MATRIX.md.`);
  }
}

const SECRET = /\b(gsk_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|sk_[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{30,}|sb_secret_[A-Za-z0-9_-]{10,}|phx_[A-Za-z0-9]{20,})/;

function checkSecrets() {
  const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const file of files) {
    if (/(^|\/)\.env($|\.(?!example))/.test(file)) problems.push(`${file} must not be in git.`);
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full) || fs.statSync(full).size > 1_000_000) continue;
    if (SECRET.test(fs.readFileSync(full, 'utf8'))) problems.push(`${file} seems to contain a private key.`);
  }
}

function run(name, command, args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: ROOT, env: { ...process.env, ...env } });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => {
      console.log(`${code === 0 ? '✓' : '✖'} ${name}`);
      if (code !== 0) problems.push(`${name} failed:\n${output.trim().split('\n').filter((line, i, all) => /^\s*not ok|error:/.test(line) || i >= all.length - 15).join('\n')}`);
      resolve();
    });
  });
}

if (process.argv.includes('--settings')) {
  checkSettings();
} else {
  checkSecrets();
  const bundle = fs.mkdtempSync(path.join(os.tmpdir(), 'voxa-ios-'));
  await Promise.all([
    run('Mobile config', 'npm', ['run', '-s', 'check:config']),
    run('TypeScript', 'npm', ['run', '-s', 'typecheck']),
    run('Lint', 'npm', ['run', '-s', 'lint']),
    run('Unit tests', 'npm', ['run', '-s', 'test']),
  ]);
  await Promise.all([
    run('iOS bundle', 'npx', ['expo', 'export', '--platform', 'ios', '--output-dir', bundle], { CI: '1', EXPO_NO_TELEMETRY: '1' }),
    run('Navigation', 'npm', ['run', '-s', 'test:navigation']),
  ]);
  await run('French and Arabic', 'npm', ['run', '-s', 'test:languages']);
  await run('Measurements', 'npm', ['run', '-s', 'test:performance']);
  fs.rmSync(bundle, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`\nNot ready:\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
  process.exit(1);
}
console.log('\nRelease checks passed. What needs a phone or an account is in VOXA_RELEASE_BLOCKERS.md.');
