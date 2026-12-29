import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

// Requests that carry practice content to an AI company. Each must check permission immediately before sending.
const AI_ENDPOINT = /fetch\(env\.(aiChatCoachUrl|realtimeSessionUrl|elevenLabsTtsUrl)/g;

test('every request with practice content checks AI permission first', () => {
  let found = 0;
  for (const dir of ['app', 'components', 'lib']) {
    for (const file of readdirSync(dir, { recursive: true }).filter((name) => /\.tsx?$/.test(name))) {
      const source = readFileSync(join(dir, file), 'utf8');
      for (const match of source.matchAll(AI_ENDPOINT)) {
        found += 1;
        const before = source.slice(0, match.index);
        assert.match(before, /await assertAiConsent\(\);\s+(const )?res = await $/, `${dir}/${file}`);
      }
    }
  }
  assert.equal(found, 3);
});
