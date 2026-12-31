import assert from 'node:assert/strict';
import test from 'node:test';

import { addPhrase, duePhrases, readPhrases, reviewPhrase } from '../lib/phrases/phrasebook.ts';
import { coachNotes } from '../lib/practice/coachNotes.ts';
import { lastQuestion, noteFinished, noteVisit, readRecent, rotateScenarios } from '../lib/practice/recentPractice.ts';
import { DEFAULT_COACHING, readCoachingPreferences } from '../lib/preferences/coachingPreferences.ts';
import { compareRepeat, joinTranscript, pickSpeechLocale } from '../lib/speech/transcript.ts';
import { isRightToLeft, tidyText } from '../lib/text/direction.ts';
import { LANGUAGE_TRACKS, enabledDialects, isTrackEnabled, usesAnotherDialect } from '../supabase/functions/_shared/languages.ts';

const DAY = 86_400_000;

test('a phrase comes back later each time it is remembered, and tomorrow when it is not', () => {
  let list = addPhrase([], { text: 'Could you repeat that?', path: 'business_english', kind: 'phrase' }, 0);
  list = addPhrase(list, { text: 'could you repeat that', path: 'business_english', kind: 'phrase', meaning: 'x' }, 5);
  assert.equal(list.length, 1);
  assert.equal(list[0].meaning, 'x');
  assert.equal(duePhrases(list, 'business_english', 0).length, 0);
  assert.equal(duePhrases(list, 'business_english', DAY).length, 1);
  assert.equal(duePhrases(list, 'spanish', DAY).length, 0);
  list = reviewPhrase(list, list[0].id, true, DAY);
  assert.equal(list[0].dueAt, 4 * DAY);
  list = reviewPhrase(list, list[0].id, false, 4 * DAY);
  assert.equal(list[0].dueAt, 5 * DAY);
});

test('damaged saved data never stops the app', () => {
  assert.deepEqual(readPhrases('{oops'), []);
  assert.deepEqual(readPhrases('[null,{"id":"a"}]'), []);
  assert.deepEqual(readRecent('[1]'), {});
  assert.deepEqual(readCoachingPreferences('nope'), DEFAULT_COACHING);
  assert.equal(readCoachingPreferences('{"playbackRate":9,"listenPause":null}').playbackRate, 1);
  assert.equal(readCoachingPreferences('{"playbackRate":9,"listenPause":null}').listenPause, null);
});

test('the coach avoids its own last questions, in any script', () => {
  assert.equal(lastQuestion('Good. What did you do next?'), 'What did you do next?');
  assert.equal(lastQuestion('Muy bien. ¿Qué pasó después?'), 'Qué pasó después?');
  assert.equal(lastQuestion('很好。你做什么工作？'), '你做什么工作？');
  assert.equal(lastQuestion('ممتاز. أين تعمل؟'), 'أين تعمل؟');
  assert.equal(lastQuestion('Well done.'), null);
  const recent = noteFinished(noteVisit({}, 'travel:spanish'), 'travel:spanish', ['A?', 'B?', 'B?'], 9);
  assert.deepEqual(recent['travel:spanish'], { visits: 1, finishedAt: 9, questions: ['B?', 'A?'] });
  assert.deepEqual(rotateScenarios([{ id: 'travel' }, { id: 'dating' }], recent, 'spanish').map(({ id }) => id), ['dating', 'travel']);
});

test('joins dictation whether the phone sends pieces or everything so far', () => {
  assert.equal(joinTranscript('Hello there', 'Hello there my friend'), 'Hello there my friend');
  assert.equal(joinTranscript('Hello there.', 'How are you?'), 'Hello there. How are you?');
  assert.equal(joinTranscript('你好', '你做什么'), '你好你做什么');
});

test('a repeated phrase shows what was heard and forgives punctuation, accents and vowel marks', () => {
  const missed = (target, heard) => compareRepeat(target, heard).filter((w) => !w.heard).map((w) => w.text);
  assert.deepEqual(missed('Could you send it by Friday?', 'could you send it Friday'), ['by']);
  assert.deepEqual(missed('¿Cómo estás?', 'como estas'), []);
  assert.deepEqual(missed('مَرْحَبًا بِك', 'مرحبا بك'), []);
  assert.deepEqual(missed('你好吗', '你好'), ['吗']);
});

test('Arabic runs right to left, also after a number or a dash', () => {
  assert.equal(isRightToLeft('2. مرحبا'), true);
  assert.equal(isRightToLeft('Say مرحبا'), false);
  assert.equal(isRightToLeft('« قد » devant un présent signifie « il se peut que ».'), false, 'a French note about Arabic');
  assert.equal(isRightToLeft('«Bonjour» تصلح مع الجميع.'), true, 'an Arabic note about French');
  assert.equal(isRightToLeft('…'), false);
});

test('French and Arabic stay off, and a dialect is never on by accident', () => {
  const off = () => undefined;
  assert.deepEqual(LANGUAGE_TRACKS.filter((t) => isTrackEnabled(t, off)).map((t) => t.id), ['business_english', 'spanish', 'mandarin']);
  const arabic = LANGUAGE_TRACKS.find((t) => t.id === 'arabic');
  assert.deepEqual(enabledDialects(arabic, (name) => (name === 'ARABIC_ENABLED' ? 'true' : undefined)).map((d) => d.id), ['msa']);
  assert.equal(usesAnotherDialect('أنا عايز قهوة', 'moroccan'), true);
  assert.equal(usesAnotherDialect('أنا عايز قهوة', 'egyptian'), false);
});

test('the coach is told skill names and saved phrases, nothing else', () => {
  const phrase = { text: 'by the end of the day' };
  assert.equal(coachNotes({ focus: null, strength: null }, []), '');
  assert.equal(coachNotes({ focus: 'Clarity', strength: null }, [phrase]), 'Often works on: clarity. Is learning these phrases: “by the end of the day”.');
});

test('speech to text uses the same language in another region before giving up', () => {
  const phone = ['en-US', 'fr-CA', 'ar_AE'];
  assert.equal(pickSpeechLocale('en-US', phone), 'en-US');
  assert.equal(pickSpeechLocale('fr-FR', phone), 'fr-CA');
  assert.equal(pickSpeechLocale('ar-SA', phone), 'ar_AE');
  assert.equal(pickSpeechLocale('zh-CN', phone), null);
  assert.equal(pickSpeechLocale('ar-SA', []), 'ar-SA', 'a phone that lists nothing is still asked');
});

test('punctuation stays with its phrase in mixed and French text', () => {
  assert.equal(tidyText('Vous préférez la salle ou la terrasse ?'), 'Vous préférez la salle ou la terrasse\u00a0?');
  assert.equal(tidyText('« Je voudrais »'), '«\u00a0Je voudrais\u00a0»');
  assert.equal(tidyText('استخدم «Comment allez-vous ?» مع الغرباء.'), 'استخدم «\u2068Comment allez-vous\u00a0?\u2069» مع الغرباء.');
  assert.equal(tidyText('مكتمل · +20 نقطة'), 'مكتمل · \u2066+20\u2069 نقطة');
  assert.equal(tidyText('Say “hello” at 10:30, not before.'), 'Say “hello” at 10:30, not before.');
});
