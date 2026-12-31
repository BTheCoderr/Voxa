import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, test } from 'node:test';

import { availableInterfaceLanguages, pickInterfaceLanguage } from '../lib/i18n/choose.ts';
import { CATALOGS, pluralForm, setInterfaceLanguage, t, tn } from '../lib/i18n/core.ts';
import { CONTENT_SOURCES } from '../lib/i18n/sources.ts';
import { getLessonsForPath } from '../constants/lessonPaths.ts';

const ts = createRequire(import.meta.url)('typescript');
afterEach(() => setInterfaceLanguage('en'));

const files = execSync('git ls-files -co --exclude-standard app components lib', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter((file) => /\.tsx?$/.test(file));

function visit(file, check) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), 99, true, file.endsWith('x') ? 4 : 3);
  const walk = (node) => {
    check(node, source);
    ts.forEachChild(node, walk);
  };
  walk(source);
}

function screenText() {
  const plain = new Set();
  const counted = new Set();
  for (const file of files) {
    visit(file, (node) => {
      if (!ts.isCallExpression(node)) return;
      const name = node.expression.getText();
      if (name === 't' && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) plain.add(node.arguments[0].text);
      if (name === 'tn' && ts.isStringLiteralLike(node.arguments[2])) counted.add(node.arguments[2].text);
    });
  }
  return { plain, counted };
}

/** What French phrases mean is needed in Arabic, and the other way round. */
const phraseMeanings = (language) =>
  ['beginner', 'intermediate', 'advanced']
    .flatMap((level) => getLessonsForPath(language === 'ar' ? 'french' : 'arabic', level))
    .flatMap(({ phrases }) => phrases.map(({ means }) => means));

const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();
const { plain, counted } = screenText();

for (const [language, catalog] of Object.entries(CATALOGS)) {
  test(`${language}: every text on screen has a translation`, () => {
    assert.ok(plain.size > 600 && CONTENT_SOURCES.length > 500);
    const missing = [...plain, ...counted, ...CONTENT_SOURCES, ...phraseMeanings(language)].filter((key) => !(key in catalog));
    assert.deepEqual(missing, []);
  });

  test(`${language}: translations keep the same values, and counts have every plural form`, () => {
    const forms = language === 'ar' ? ['one', 'two', 'few', 'many', 'other'] : ['one', 'other'];
    for (const [key, value] of Object.entries(catalog)) {
      if (typeof value === 'string') {
        assert.ok(value.trim(), key);
        assert.deepEqual(placeholders(value), placeholders(key), key);
        continue;
      }
      for (const form of forms) assert.ok(value[form], `${key}: ${form}`);
      assert.deepEqual(placeholders(value.other), placeholders(key), key);
      for (const text of Object.values(value)) {
        for (const name of placeholders(text)) assert.ok(placeholders(key).includes(name), `${key}: ${name}`);
      }
    }
  });

  test(`${language}: no translation is left that nothing uses`, () => {
    const server = execSync('git ls-files supabase/functions', { encoding: 'utf8' }).trim().split('\n').map((f) => readFileSync(f, 'utf8')).join('\n');
    const used = new Set([...plain, ...counted, ...CONTENT_SOURCES, ...phraseMeanings(language)]);
    assert.deepEqual(Object.keys(catalog).filter((key) => !used.has(key) && !server.includes(key)), []);
  });
}

test('Arabic text is Arabic, with its own punctuation', () => {
  const sameInEveryLanguage = new Set(['Voxa', 'Voxa Plus', 'you@domain.com']);
  for (const [key, value] of Object.entries(CATALOGS.ar)) {
    for (const text of typeof value === 'string' ? [value] : Object.values(value)) {
      if (/[A-Za-z]/.test(key.replace(/\{\w+\}/g, '')) && !sameInEveryLanguage.has(key)) assert.match(text, /\p{Script=Arabic}/u, key);
      assert.doesNotMatch(text, /\p{Script=Arabic}\s*[?;,]/u, key);
      assert.doesNotMatch(text, /[٠-٩]/, key);
    }
  }
});

test('French uses a space that cannot break before ? ! : ;', () => {
  for (const value of Object.values(CATALOGS.fr)) {
    for (const text of typeof value === 'string' ? [value] : Object.values(value)) assert.doesNotMatch(text, / [?!:;»]/, text);
  }
});

/** Screens that stay English on purpose: legal text needs a lawyer's translation, the others never ship. */
const ENGLISH_ONLY = [/^app\/legal\//, /debug-health/, /ScreenshotMarketing/, /conversation\/\[scenarioId\]/, /VoiceSession/, /LiveTranscript/];

test('no English is written straight into a screen', () => {
  const found = [];
  const shown = /^(title|subtitle|label|placeholder|message|description|accessibilityLabel|accessibilityHint|hint|body)$/;
  for (const file of files.filter((f) => f.endsWith('.tsx') && !ENGLISH_ONLY.some((skip) => skip.test(f)))) {
    visit(file, (node, source) => {
      const at = () => `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${node.getText().trim().slice(0, 60)}`;
      if (ts.isJsxText(node) && /[A-Za-z]{2,}/.test(node.text)) found.push(at());
      if (ts.isJsxAttribute(node) && shown.test(node.name.getText()) && node.initializer && ts.isStringLiteral(node.initializer) && /[A-Za-z]{2,}/.test(node.initializer.text)) {
        found.push(at());
      }
    });
  }
  assert.deepEqual(found, []);
});

test('counts follow the plural rules of each language', () => {
  assert.deepEqual([0, 1, 2, 3, 10, 11, 99, 100, 102, 103, 111].map((n) => pluralForm('ar', n)), [
    'zero', 'one', 'two', 'few', 'few', 'many', 'many', 'other', 'other', 'few', 'many',
  ]);
  assert.deepEqual([0, 1, 2].map((n) => pluralForm('fr', n)), ['one', 'one', 'other']);
  setInterfaceLanguage('fr');
  assert.equal(tn(1, '{count} session', '{count} sessions'), '1 séance');
  setInterfaceLanguage('ar');
  assert.equal(tn(2, '{count} session', '{count} sessions'), 'جلستان');
  assert.match(tn(5, '{count} session', '{count} sessions'), /5.*جلسات/);
});

test('missing text falls back to English, never to a blank', () => {
  setInterfaceLanguage('ar');
  assert.equal(t('Not translated yet'), 'Not translated yet');
});

test('the app language follows the setting, then the phone, and only offers what the build turns on', () => {
  assert.deepEqual(availableInterfaceLanguages(undefined), ['en']);
  const all = availableInterfaceLanguages('fr,ar');
  assert.deepEqual(all, ['en', 'fr', 'ar']);
  assert.equal(pickInterfaceLanguage(all, null, ['ar']), 'ar');
  assert.equal(pickInterfaceLanguage(all, 'en', ['ar']), 'en');
  assert.equal(pickInterfaceLanguage(['en'], 'fr', ['fr']), 'en');
});
