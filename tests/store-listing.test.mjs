import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const source = fs.readFileSync(new URL('../docs/APP_STORE_FRENCH_ARABIC.md', import.meta.url), 'utf8');
const field = (language, name) => {
  const part = source.split(`\n## ${language}\n`)[1].split('\n## ')[0];
  const block = part.split(`\n### ${name}\n`)[1].split('\n### ')[0];
  return block
    .split('\n')
    .filter((line) => line.startsWith('>'))
    .map((line) => line.replace(/^> ?/, ''))
    .join('\n');
};

for (const language of ['French', 'Arabic']) {
  test(`the ${language} App Store draft fits Apple's limits`, () => {
    const limits = { Name: 30, Subtitle: 30, 'Promotional text': 170, Description: 4000 };
    for (const [name, limit] of Object.entries(limits)) {
      const text = field(language, name);
      assert.ok(text.length > 0 && text.length <= limit, `${name}: ${text.length} of ${limit}`);
    }
    const keywords = field(language, 'Keywords');
    assert.ok(Buffer.byteLength(keywords) <= 100, `Keywords: ${Buffer.byteLength(keywords)} of 100 bytes`);
    assert.ok(keywords.split(',').every((word) => word.length > 2 && word === word.trim()));
    // Apple requires a working terms link for apps with subscriptions.
    assert.match(field(language, 'Description'), /voxxa\.netlify\.app\/terms\//);
    assert.equal(field(language, 'Screenshot messages').split('\n').length, 6);
  });
}
