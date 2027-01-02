import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findGuide, getGuides, GUIDES } from '../constants/guides/index.ts';
import { GUIDE_PINYIN } from '../constants/guides/pinyin.ts';
import { SCENARIOS } from '../constants/scenarios.ts';
import { chineseParts, nextGuide, readGuideProgress, readingFor, searchGuides } from '../lib/guides/guides.ts';
import { COACH_GOAL_CHARS } from '../lib/ai/coachPayload.ts';

const LANGUAGES = ['english_business', 'spanish', 'mandarin'];
const unique = (values, what) => assert.equal(new Set(values).size, values.length, what);

test('each language has guides at every level, and no guide or example is used twice', () => {
  for (const language of LANGUAGES) {
    const guides = getGuides(language);
    assert.equal(guides.length, 8, language);
    for (const level of ['beginner', 'intermediate', 'advanced']) assert.ok(guides.some((g) => g.level === level), `${language} ${level}`);
  }
  unique(GUIDES.map(({ id }) => id), 'ids');
  unique(GUIDES.flatMap(({ examples }) => examples.map(({ text }) => text)), 'examples');
});

test('every guide explains, shows, warns, checks and leads to a conversation', () => {
  for (const guide of GUIDES) {
    assert.ok(guide.explain.length >= 4 && guide.pattern.length >= 3 && guide.examples.length >= 4, guide.id);
    assert.ok(guide.mistakes.length >= 2 && guide.check.length >= 3, guide.id);
    unique(guide.pattern.map(({ when }) => when), guide.id);
    unique(guide.explain, guide.id);
    for (const { right, why, wrong } of guide.mistakes) assert.ok(why && right !== wrong, guide.id);
    assert.ok(SCENARIOS.some(({ id }) => id === guide.scenarioId), guide.id);
    assert.ok(guide.mission.length < COACH_GOAL_CHARS, guide.id);
    assert.equal(findGuide(guide.id), guide);
  }
});

test('questions have one right answer that the learner can’t guess from its place', () => {
  for (const { check, examples, id } of GUIDES) {
    for (const { answer, ask, options, why } of check) {
      assert.ok(options[answer] && why, `${id}: ${ask}`);
      unique(options, ask);
      // A question on a sentence that was just read only tests memory.
      assert.ok(!examples.some(({ text }) => options.includes(text)), `${id}: ${ask}`);
    }
    assert.ok(new Set(check.map(({ answer }) => answer)).size > 1, id);
  }
});

test('all Chinese can be read: one syllable of pinyin for each character', () => {
  const syllables = (roman) => roman.trim().split(/\s+/).length;
  const characters = (text) => [...text.matchAll(/\p{Script=Han}/gu)].length;
  for (const guide of getGuides('mandarin')) {
    for (const { roman, text } of guide.examples) assert.equal(syllables(roman), characters(text), text);
    const lines = [
      ...guide.explain,
      ...guide.pattern.map(({ say }) => say),
      ...guide.mistakes.flatMap(({ right, why, wrong }) => [right, wrong, why]),
      ...guide.check.flatMap(({ ask, options, why }) => [ask, why, ...options]),
    ];
    for (const part of lines.flatMap(chineseParts)) assert.ok(GUIDE_PINYIN[part], part);
  }
  for (const [chinese, roman] of Object.entries(GUIDE_PINYIN)) assert.equal(syllables(roman), characters(chinese), chinese);
});

test('a reading is added only where the line doesn’t have it', () => {
  assert.equal(readingFor('你是老师吗？'), 'nǐ shì lǎo shī ma');
  assert.equal(readingFor('Tea is 茶 (chá).'), undefined);
  assert.equal(readingFor('who + do + what: 我喝茶'), '我喝茶 wǒ hē chá');
  assert.equal(readingFor('No Chinese here'), undefined);
});

test('search ignores accents and tones, and puts titles first', () => {
  const ids = (language, query) => searchGuides(getGuides(language), query).map(({ id }) => id);
  assert.equal(ids('spanish', 'estar')[0], 'es_guide_ser_estar');
  assert.ok(ids('spanish', 'donde esta').includes('es_guide_ser_estar'));
  assert.ok(ids('spanish', '¿Dónde está?').includes('es_guide_ser_estar'));
  assert.ok(ids('mandarin', 'mai').includes('zh_guide_tones'));
  assert.ok(ids('mandarin', '没有').includes('zh_guide_bu_mei'));
  assert.ok(ids('english_business', 'deadline').includes('be_guide_deadlines'));
  assert.deepEqual(ids('spanish', 'zzzz'), []);
  assert.equal(ids('spanish', '  ').length, 8);
});

test('the next guide fits the level, then goes back for what was skipped', () => {
  const guides = getGuides('spanish');
  assert.equal(nextGuide(guides, 'beginner', {}), guides[0]);
  assert.equal(nextGuide(guides, 'intermediate', {}).level, 'intermediate');
  const upper = Object.fromEntries(guides.filter(({ level }) => level !== 'beginner').map(({ id }) => [id, 1]));
  assert.equal(nextGuide(guides, 'intermediate', upper), guides[0]);
  assert.equal(nextGuide(guides, 'beginner', Object.fromEntries(guides.map(({ id }) => [id, 1]))), undefined);
});

test('saved progress that is damaged is ignored', () => {
  assert.deepEqual(readGuideProgress('{"a":1,"b":"x"}'), { a: 1 });
  for (const raw of [null, '', 'nope', '[1]', '3']) assert.deepEqual(readGuideProgress(raw), {});
});
