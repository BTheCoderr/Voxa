import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildCorrectionMastery } from '../lib/progress/correctionMastery.ts';

const day = (n) => new Date(Date.UTC(2026, 0, n)).toISOString();
const data = (path, targets) => ({
  conversations: targets.map((_, i) => ({ id: `c${i}`, scenario_id: 'restaurant', scenario_title: 'Restaurant', learning_path: path, ended_at: day(20 - i) })),
  corrections: targets.map((improved, i) => ({
    id: `k${i}`, conversation_id: `c${i}`, user_id: 'u', body: improved, original: 'x y z', improved, explanation: 'Why', created_at: day(20 - i),
  })),
});
const only = (path, targets) => {
  const report = buildCorrectionMastery(data(path, targets));
  return Object.values(report).flat().filter((entry) => entry?.targetPhrase);
};

for (const [path, targets] of [
  ['spanish', ['Quiero un café', 'quiero un café.']],
  ['french', ['J’ai vingt-cinq ans', 'j’ai vingt-cinq ans !']],
  ['mandarin', ['我想要一杯咖啡', '我想要一杯咖啡。']],
  ['arabic', ['ماءً باردًا', 'ماء باردا']],
]) {
  test(`${path}: the same mistake in two sessions is one repeated mistake`, () => {
    const patterns = only(path, targets);
    assert.ok(patterns.length >= 1);
    assert.equal(patterns[0].sessionCount, 2);
    assert.equal(patterns[0].status, 'recurring');
    assert.equal(patterns[0].learningPath, path);
  });
}
