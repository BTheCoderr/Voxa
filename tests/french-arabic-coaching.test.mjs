import assert from 'node:assert/strict';
import { test } from 'node:test';

import { detectRegister, frenchRegister } from '../constants/french.ts';
import { SCENARIOS } from '../constants/scenarios.ts';
import { ARABIC_OPENINGS, FRENCH_OPENINGS } from '../lib/practice/openings.ts';
import { highlightChange } from '../lib/practice/phraseDiff.ts';
import { getScenarioStarter } from '../lib/practice/scenarioStarter.ts';
import { phraseId } from '../lib/phrases/phrasebook.ts';
import { compareRepeat } from '../lib/speech/transcript.ts';
import { usesAnotherDialect } from '../supabase/functions/_shared/languages.ts';
import { spokenKey, stripVowelMarks } from '../supabase/functions/_shared/textKeys.ts';
import { checkLanguages, isWrongLanguage } from '../supabase/functions/ai-chat-coach/languageCheck.ts';
import { buildCoachSystemPrompt } from '../supabase/functions/ai-chat-coach/prompts.ts';
import { shouldFallbackToSecondary } from '../supabase/functions/ai-chat-coach/providerErrors.ts';
import { parseCoachRequest } from '../supabase/functions/ai-chat-coach/request.ts';

const ON = { FRENCH_ENABLED: 'true', ARABIC_ENABLED: 'true', COACHING_LANGUAGES: 'fr,ar' };
const request = (over = {}) =>
  parseCoachRequest(
    JSON.stringify({
      scenarioId: 'job_interview',
      learningPath: 'french',
      userLevel: 'intermediate',
      messages: [{ role: 'user', content: 'Bonjour' }],
      ...over,
    }),
    1500,
    (name) => ON[name],
  );
const answer = (over) => ({ reply: 'Bonjour, vous êtes prêt pour la réunion ?', corrections: [], encouragement: '', ...over });

test('French starts with vous or tu depending on the scene, and the learner’s choice wins', () => {
  assert.equal(frenchRegister('job_interview'), 'vous');
  assert.equal(frenchRegister('restaurant'), 'vous');
  assert.equal(frenchRegister('custom'), 'vous');
  assert.equal(frenchRegister('small_talk'), 'tu');
  assert.equal(frenchRegister('small_talk', 'formal'), 'vous');
  assert.equal(frenchRegister('job_interview', 'casual'), 'tu');
});

test('every French opening really is in its register, in both the coach’s line and the suggested answer', () => {
  for (const [id, choices] of Object.entries(FRENCH_OPENINGS)) {
    for (const [register, openings] of Object.entries(choices)) {
      assert.ok(openings.length > 0, `${id} ${register}`);
      const other = register === 'tu' ? 'vous' : 'tu';
      for (const { ask, reply } of openings) {
        for (const line of [ask, reply]) assert.notEqual(detectRegister(line), other, `${id}: ${line}`);
      }
    }
  }
});

test('Arabic openings are Modern Standard Arabic, with a reading, for every scene', () => {
  for (const { id } of SCENARIOS) {
    for (const { ask, askMeans, reply, replyMeans, roman } of ARABIC_OPENINGS[id]) {
      assert.ok(roman && askMeans && replyMeans, id);
      for (const line of [ask, reply]) {
        assert.equal(usesAnotherDialect(line, 'msa'), false, line);
        assert.doesNotMatch(line, /[A-Za-z?,;٠-٩]/, line);
      }
    }
  }
});

test('the first line follows the register, changes between visits and is explained in the chosen language', () => {
  const formal = getScenarioStarter('small_talk', 'french', { style: 'formal' });
  assert.equal(detectRegister(formal.firstAssistantMessage), 'vous');
  const lines = [0, 1].map((visit) => getScenarioStarter('job_interview', 'french', { visit }).firstAssistantMessage);
  assert.notEqual(lines[0], lines[1]);

  const inArabic = getScenarioStarter('job_interview', 'french', { help: 'ar' });
  assert.equal(inArabic.helpLanguage, 'ar');
  assert.match(inArabic.openerEnglish, /\p{Script=Arabic}/u);
  assert.match(inArabic.suggestedEnglish, /\p{Script=Arabic}/u);

  // A French speaker learning English gets help in French on an English line.
  const english = getScenarioStarter('restaurant', 'english_business', { help: 'fr' });
  assert.match(english.firstAssistantMessage, /Good evening/);
  assert.match(english.openerEnglish, /Bonsoir/);
  assert.equal(getScenarioStarter('restaurant', 'english_business').openerEnglish, undefined);

  // Nobody needs French translated into French.
  assert.equal(getScenarioStarter('restaurant', 'french', { help: 'fr' }).openerEnglish, undefined);
});

test('the coach is told which form to use and how to write Arabic', () => {
  assert.match(buildCoachSystemPrompt(request()), /Say “vous” to the learner/);
  assert.match(buildCoachSystemPrompt(request({ scenarioId: 'dating' })), /Say “tu” to the learner/);
  assert.match(buildCoachSystemPrompt(request({ scenarioId: 'dating', style: 'formal' })), /Say “vous” to the learner/);
  const arabic = buildCoachSystemPrompt(request({ learningPath: 'arabic' }));
  assert.match(arabic, /؟ ، ؛/);
  assert.match(arabic, /man or a woman/);
  assert.doesNotMatch(arabic, /“vous”/);
  assert.doesNotMatch(buildCoachSystemPrompt(request({ learningPath: 'spanish' })), /“vous”|؟/);
});

test('someone learning English can be coached in French or Arabic', () => {
  for (const [code, name] of [['fr', 'French'], ['ar', 'Arabic']]) {
    const prompt = buildCoachSystemPrompt(request({ learningPath: 'business_english', coachingLanguage: code, includeTranslation: true }));
    assert.match(prompt, new RegExp(`review text in clear, simple ${name}, never in English`));
    assert.match(prompt, new RegExp(`thinks in ${name}`));
    assert.match(prompt, new RegExp(`natural ${name} translation`));
  }
  // Switched off on the server: explanations stay in English.
  const off = parseCoachRequest(
    JSON.stringify({ scenarioId: 'travel', learningPath: 'business_english', userLevel: 'beginner', coachingLanguage: 'ar', messages: [{ role: 'user', content: 'Hi' }] }),
    1500,
    () => undefined,
  );
  assert.equal(off.coachingLanguage, 'en');
});

test('clear cases of the wrong language are found, and unclear ones pass', () => {
  assert.equal(isWrongLanguage('Hello, how are you today? What do you do?', 'ar'), true);
  assert.equal(isWrongLanguage('مرحبًا، كيف يمكنني مساعدتك اليوم؟', 'fr'), true);
  assert.equal(isWrongLanguage('That is a good answer and you can add one detail to it.', 'fr'), true);
  assert.equal(isWrongLanguage('C’est une bonne réponse et vous pouvez ajouter un détail.', 'fr'), false);
  assert.equal(isWrongLanguage('J’ai travaillé chez Google et Microsoft.', 'fr'), false);
  assert.equal(isWrongLanguage('Super !', 'en'), false);
  assert.equal(isWrongLanguage('قل «I have been working here» لأن العمل مستمر.', 'ar'), false);
  assert.equal(isWrongLanguage('Dites « I have been working here since May » : l’action continue.', 'fr'), false);
  assert.equal(isWrongLanguage('تحدّثت عن مشروعك في شركة Google بوضوح.', 'ar'), false);
});

test('a reply in the wrong language goes to the next model, and a wrong explanation is left out', () => {
  const wrong = () => checkLanguages(answer({ reply: 'Hello, how are you today? What do you do at work?' }), request());
  assert.throws(wrong, /wrong language/);
  try {
    wrong();
  } catch (error) {
    assert.equal(shouldFallbackToSecondary(error), true);
  }
  const checked = checkLanguages(
    answer({
      replyTranslation: 'Bonjour, vous êtes prêt pour la réunion ?',
      corrections: [{ original: 'je suis allé a la', improved: 'je suis allée au bureau', explanation: 'هذه صيغة المؤنث في الماضي', meaning: 'I went to the office' }],
    }),
    request(),
  );
  assert.equal(checked.replyTranslation, undefined);
  assert.equal(checked.corrections[0].explanation, '');
  assert.equal(checked.corrections[0].meaning, 'I went to the office');
});

test('accents, vowel marks and punctuation are never shown as mistakes', () => {
  const only = (original, improved, over) => checkLanguages(answer({ ...over, corrections: [{ original, improved, explanation: '' }] }), request(over?.request)).corrections;
  assert.equal(only('ca va tres bien', 'Ça va très bien !').length, 0);
  assert.equal(only('je suis fatigué', 'je suis un peu fatigué').length, 1);
  const arabic = { reply: 'مرحبًا، كيف يمكنني مساعدتك؟', request: { learningPath: 'arabic' } };
  assert.equal(only('شكرا جزيلا', 'شُكْرًا جَزِيلًا.', arabic).length, 0);
  assert.equal(only('انا ذهب امس', 'ذهبت أمس', arabic).length, 1);
});

test('vowel marks don’t change what is the same phrase, what was heard or what is marked as changed', () => {
  assert.equal(stripVowelMarks('هٰذِهِ فِكْرَةٌ جَيِّدَة'), 'هذه فكرة جيدة');
  assert.equal(spokenKey('مَرْحَبًا!'), spokenKey('مرحبا'));
  assert.equal(phraseId('arabic', 'شُكْرًا'), phraseId('arabic', 'شكرا'));
  assert.ok(compareRepeat('مَعَ السَّلَامَة.', 'مع السلامة').every(({ heard }) => heard));
  assert.deepEqual(highlightChange('أريد قهوة', 'أُرِيدُ قَهْوَةً ساخنة').filter(({ changed }) => changed).map(({ text }) => text), ['ساخنة']);
});
