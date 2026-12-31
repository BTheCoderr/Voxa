import assert from 'node:assert/strict';
import test from 'node:test';

import { SCENARIOS } from '../constants/scenarios.ts';
import { getScenarioStarter } from '../lib/practice/scenarioStarter.ts';
import { parseCoachJson } from '../supabase/functions/ai-chat-coach/parseCoach.ts';
import { buildCoachSystemPrompt } from '../supabase/functions/ai-chat-coach/prompts.ts';
import { planReplyHelp, readReplyHelp } from '../supabase/functions/ai-chat-coach/replyHelp.ts';
import { parseCoachRequest } from '../supabase/functions/ai-chat-coach/request.ts';

const HAN = /\p{Script=Han}/u;
const ALL_ON = { FRENCH_ENABLED: 'true', FRENCH_DIALECTS: 'canada', ARABIC_ENABLED: 'true', ARABIC_DIALECTS: 'egyptian', COACHING_LANGUAGES: 'ar,es' };
const request = (fields, switches = {}) =>
  parseCoachRequest(
    JSON.stringify({
      scenarioId: 'travel',
      learningPath: 'spanish',
      userLevel: 'beginner',
      messages: [{ role: 'user', content: 'Hola' }],
      ...fields,
    }),
    500,
    (name) => switches[name],
  );
const prompt = (fields, switches) => buildCoachSystemPrompt(request(fields, switches));

test('translates only when asked, and never into the language being practiced', () => {
  const ask = { mode: 'practice', learningPath: 'spanish', includeTranslation: true };
  assert.equal(planReplyHelp(ask).translateTo, 'English');
  assert.equal(planReplyHelp({ ...ask, includeTranslation: false }).translateTo, undefined);
  assert.equal(planReplyHelp({ ...ask, learningPath: 'business_english' }).translateTo, undefined);
  assert.equal(planReplyHelp({ ...ask, coachingLanguage: 'es' }).translateTo, undefined);
  assert.equal(planReplyHelp({ ...ask, mode: 'review' }).translateTo, undefined);
  assert.match(planReplyHelp({ ...ask, learningPath: 'business_english', coachingLanguage: 'ar' }).translateTo, /Arabic/);
});

test('the prompt asks for a romanized line only where the language has one', () => {
  const help = { includeTranslation: true, includeRomanization: true };
  assert.match(prompt({ ...help, learningPath: 'mandarin' }), /"replyTranslation":"string","replyRomanized":"string"/);
  assert.doesNotMatch(prompt(help), /replyRomanized/);
  assert.doesNotMatch(prompt({ learningPath: 'mandarin' }), /replyTranslation|replyRomanized/);
});

test('practice and recap both leave likely dictation slips alone', () => {
  for (const mode of ['practice', 'review']) assert.match(prompt({ mode }), /may be dictating/);
});

test('explains in the learner’s own language only when it is switched on', () => {
  assert.equal(request({ learningPath: 'business_english', coachingLanguage: 'ar' }).coachingLanguage, 'en');
  const arabic = { learningPath: 'business_english', coachingLanguage: 'ar', includeTranslation: true };
  assert.equal(request(arabic, ALL_ON).coachingLanguage, 'ar');
  assert.match(prompt(arabic, ALL_ON), /Arabic/);
});

test('languages and dialects that are off are refused, not swapped for another', () => {
  const unavailable = { code: 'language_unavailable' };
  assert.throws(() => request({ learningPath: 'arabic' }), unavailable);
  assert.throws(() => request({ learningPath: 'french' }), unavailable);
  assert.throws(() => request({ learningPath: 'arabic', dialect: 'moroccan' }, ALL_ON), unavailable);
  assert.equal(request({ learningPath: 'arabic' }, ALL_ON).dialect.id, 'msa');
  assert.equal(request({ learningPath: 'arabic', dialect: 'egyptian' }, ALL_ON).dialect.id, 'egyptian');
  assert.match(prompt({ learningPath: 'french', dialect: 'canada' }, ALL_ON), /Canad|Qu[eé]b/);
});

test('notes and earlier questions are trimmed and kept apart from instructions', () => {
  const sent = request({ remember: `works on\n\n${'x'.repeat(900)}`, avoid: Array(20).fill('Why?'), coachMode: 'nonsense' });
  assert.ok(sent.remember.length <= 300 && !sent.remember.includes('\n'));
  assert.equal(sent.avoid.length, 5);
  assert.equal(sent.coachMode, undefined);
  assert.match(prompt({ remember: 'Often works on: clarity.' }), /Often works on: clarity\./);
});

test('each coaching style changes the instructions of the same coach', () => {
  const plain = prompt({});
  assert.notEqual(prompt({ coachMode: 'pronunciation' }), plain);
  assert.match(prompt({ coachMode: 'pronunciation' }), /can’t hear the learner/);
  assert.notEqual(prompt({ style: 'formal' }), prompt({ style: 'casual' }));
});

test('drops help that would not help', () => {
  assert.deepEqual(readReplyHelp({ replyTranslation: ' How are you? ', replyRomanized: 'Nǐ hǎo ma?' }, '你好吗？'), {
    replyTranslation: 'How are you?',
    replyRomanized: 'Nǐ hǎo ma?',
  });
  assert.deepEqual(readReplyHelp({ replyTranslation: '¿Cómo estás?' }, '¿Cómo estás?'), {});
  assert.deepEqual(readReplyHelp({ replyRomanized: '你好 nǐ hǎo' }, '你好吗？'), {});
  assert.deepEqual(readReplyHelp({ suggestedReplies: ['Sí.', 'Sí.', 4, 'No.', 'Quizás.'] }, 'x').suggestedReplies, ['Sí.', 'No.']);
});

test('reads a breakdown, and refuses an answer without one', () => {
  const raw = { reply: 'How are you?', breakdown: { parts: [{ text: 'Cómo', meaning: 'how' }, { text: 'x' }], grammar: 'A question.' } };
  const { breakdown } = parseCoachJson('```json\n' + JSON.stringify(raw) + '\n```', 'explain');
  assert.equal(breakdown.parts.length, 1);
  assert.throws(() => parseCoachJson('{"reply":"Hi"}', 'explain'));
  assert.throws(() => parseCoachJson('{"corrections":[]}'));
});

test('every opening outside English has help in English', () => {
  for (const { id } of SCENARIOS) {
    for (const language of ['spanish', 'mandarin', 'french', 'arabic']) {
      const starter = getScenarioStarter(id, language);
      for (const text of [starter.openerEnglish, starter.promptEnglish ?? starter.starterPrompt, starter.suggestedEnglish]) {
        assert.ok(text && !HAN.test(text), `${id} ${language}`);
      }
      if (language === 'mandarin') assert.ok(starter.openerPinyin, id);
      if (language === 'spanish' || language === 'french') assert.equal(starter.openerPinyin, undefined, id);
    }
    assert.equal(getScenarioStarter(id, 'english_business').openerEnglish, undefined);
  }
});
