import assert from 'node:assert/strict';
import test from 'node:test';

import { getScenarioStarter } from '../lib/practice/scenarioStarter.ts';
import { buildCoachSystemPrompt } from '../supabase/functions/ai-chat-coach/prompts.ts';
import { readReplyHelp, wantsReplyHelp } from '../supabase/functions/ai-chat-coach/replyHelp.ts';

const SCENARIOS = ['job_interview', 'business_meeting', 'networking', 'small_talk', 'airport', 'restaurant', 'customer_support', 'travel', 'dating'];
const HAN = /\p{Script=Han}/u;

test('translates only Spanish and Mandarin practice, and only when the app asks', () => {
  const ask = { includeEnglish: true, learningPath: 'spanish', mode: 'practice' };
  assert.equal(wantsReplyHelp(ask), true);
  assert.equal(wantsReplyHelp({ ...ask, includeEnglish: false }), false);
  assert.equal(wantsReplyHelp({ ...ask, learningPath: 'business_english' }), false);
  assert.equal(wantsReplyHelp({ ...ask, mode: 'review' }), false);
});

test('the prompt asks for pinyin in Mandarin only, and for nothing when help is off', () => {
  const prompt = (path, help) => buildCoachSystemPrompt('travel', path, 'beginner', 'practice', undefined, help);
  assert.match(prompt('mandarin', true), /"replyEnglish":"string","replyPinyin":"string","corrections"/);
  assert.match(prompt('spanish', true), /"replyEnglish":"string","corrections"/);
  assert.doesNotMatch(prompt('spanish', true), /replyPinyin/);
  assert.doesNotMatch(prompt('mandarin', false), /replyEnglish/);
});

test('practice and recap both leave likely dictation slips alone', () => {
  for (const mode of ['practice', 'review']) {
    assert.match(buildCoachSystemPrompt('travel', 'spanish', 'beginner', mode), /may be dictating/);
  }
});

test('drops a translation that would not help', () => {
  assert.deepEqual(readReplyHelp({ replyEnglish: ' How are you? ', replyPinyin: 'Nǐ hǎo ma?' }, '你好吗？'), {
    replyEnglish: 'How are you?',
    replyPinyin: 'Nǐ hǎo ma?',
  });
  assert.deepEqual(readReplyHelp({ replyEnglish: '¿Cómo estás?' }, '¿Cómo estás?'), {});
  assert.deepEqual(readReplyHelp({ replyEnglish: '你好吗', replyPinyin: '你好 nǐ hǎo' }, '你好吗？'), {});
  assert.deepEqual(readReplyHelp({ replyEnglish: 4 }, 'Hola'), {});
});

test('every Spanish and Mandarin opening has English, and Mandarin has pinyin', () => {
  for (const id of SCENARIOS) {
    for (const language of ['spanish', 'mandarin']) {
      const starter = getScenarioStarter(id, language);
      for (const text of [starter.openerEnglish, starter.promptEnglish, starter.suggestedEnglish]) {
        assert.ok(text && !HAN.test(text), `${id} ${language}`);
      }
      assert.equal(Boolean(starter.openerPinyin), language === 'mandarin', `${id} ${language}`);
    }
    assert.equal(getScenarioStarter(id, 'english').openerEnglish, undefined);
  }
});
