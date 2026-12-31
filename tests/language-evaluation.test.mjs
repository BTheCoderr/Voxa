/** The review examples in `evaluation/` follow Voxa's own rules. A fluent reader still has to judge them. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { detectRegister, frenchRegister } from '../constants/french.ts';
import { SCENARIOS } from '../constants/scenarios.ts';
import { usesAnotherDialect } from '../supabase/functions/_shared/languages.ts';
import { stripVowelMarks } from '../supabase/functions/_shared/textKeys.ts';
import { checkLanguages } from '../supabase/functions/ai-chat-coach/languageCheck.ts';
import { parseCoachRequest } from '../supabase/functions/ai-chat-coach/request.ts';

const ON = { FRENCH_ENABLED: 'true', ARABIC_ENABLED: 'true', COACHING_LANGUAGES: 'fr,ar' };
const load = (name) => JSON.parse(fs.readFileSync(new URL(`../evaluation/${name}.json`, import.meta.url), 'utf8'));
const SETS = {
  french: load('french'),
  arabic: load('arabic'),
  'english-for-french-speakers': load('english-for-french-speakers'),
  'english-for-arabic-speakers': load('english-for-arabic-speakers'),
};

const requestFor = (set, item) =>
  parseCoachRequest(
    JSON.stringify({
      scenarioId: item.scenarioId,
      learningPath: set.learningPath,
      userLevel: item.level,
      coachingLanguage: item.explainedIn,
      messages: [{ role: 'assistant', content: item.coach }, { role: 'user', content: item.learner }],
    }),
    1500,
    (name) => ON[name],
  );
const asAnswer = (item, over = {}) => ({
  reply: item.reply,
  replyTranslation: item.replyMeans,
  corrections: item.corrections,
  encouragement: '',
  ...over,
});

test('there are at least 20 examples for each language, across levels and scenes, marked as unreviewed', () => {
  for (const name of ['french', 'arabic']) {
    const { interactions, note } = SETS[name];
    assert.match(note, /not replies from the live coach/);
    assert.ok(interactions.length >= 20, name);
    for (const level of ['beginner', 'intermediate', 'advanced']) {
      assert.ok(interactions.filter((item) => item.level === level).length >= 6, `${name} ${level}`);
    }
    const scenes = new Set(interactions.map(({ scenarioId }) => scenarioId));
    assert.deepEqual([...scenes].sort(), SCENARIOS.map(({ id }) => id).sort());
    assert.ok(interactions.some(({ corrections }) => corrections.length === 0), 'some lines need no correction');
  }
});

test('the server accepts every example as it is', () => {
  for (const [name, set] of Object.entries(SETS)) {
    for (const item of set.interactions) {
      const checked = checkLanguages(asAnswer(item), requestFor(set, item));
      assert.equal(checked.replyTranslation, item.replyMeans, `${name} ${item.id} translation`);
      assert.deepEqual(checked.corrections, item.corrections, `${name} ${item.id} corrections`);
      for (const { original } of item.corrections) assert.ok(item.learner.includes(original), `${item.id}: ${original}`);
      assert.ok(item.reviewFor, item.id);
    }
  }
});

test('the server refuses the same examples when the reply comes back in the other language', () => {
  for (const name of ['french', 'arabic']) {
    const set = SETS[name];
    for (const item of set.interactions) {
      assert.throws(() => checkLanguages(asAnswer(item, { reply: item.replyMeans }), requestFor(set, item)), /wrong language/, item.id);
    }
  }
});

test('French examples keep vous or tu as the scene asks', () => {
  for (const item of SETS.french.interactions) {
    assert.equal(item.register, frenchRegister(item.scenarioId), item.id);
    for (const line of [item.coach, item.reply]) {
      assert.notEqual(detectRegister(line), item.register === 'tu' ? 'vous' : 'tu', `${item.id}: ${line}`);
    }
  }
});

test('Arabic examples are Modern Standard Arabic, with vowel marks for beginners and a reading', () => {
  for (const item of SETS.arabic.interactions) {
    for (const line of [item.coach, item.reply]) {
      assert.equal(usesAnotherDialect(line, 'msa'), false, line);
      assert.doesNotMatch(line, /[A-Za-z?,;٠-٩]/, line);
      assert.equal(stripVowelMarks(line) !== line && item.level === 'beginner', item.level === 'beginner', line);
    }
    assert.match(item.romanized, /^[^\p{Script=Arabic}]+$/u, item.id);
  }
});
