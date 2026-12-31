import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { findLesson, getLessonsForPath } from '../constants/lessonPaths.ts';
import { SCENARIOS } from '../constants/scenarios.ts';
import { ARABIC_OPENINGS } from '../lib/practice/openings.ts';
import { stripVowelMarks } from '../supabase/functions/_shared/textKeys.ts';
import { readingFits } from './helpers/arabic-reading.mjs';

const LEVELS = ['beginner', 'intermediate', 'advanced'];

for (const language of ['french', 'arabic']) {
  const paths = LEVELS.map((level) => getLessonsForPath(language, level));
  const lessons = paths.flat();

  test(`${language}: every level has its own lessons, notes and phrases`, () => {
    for (const path of paths) assert.equal(path.length, 5);
    const unique = (values, what) => assert.equal(new Set(values).size, values.length, what);
    unique(lessons.map(({ id }) => id), 'ids');
    unique(lessons.map(({ title }) => title), 'titles');
    unique(lessons.flatMap(({ lecture }) => lecture.map(({ text }) => text)), 'notes');
    unique(lessons.flatMap(({ phrases }) => phrases.map(({ text }) => text)), 'phrases');
  });

  test(`${language}: each lesson can be read, heard and practiced`, () => {
    for (const [index, lesson] of lessons.entries()) {
      assert.equal(lesson.order, (index % 5) + 1, lesson.id);
      assert.equal(lesson.lecture.length, 3, lesson.id);
      assert.equal(lesson.phrases.length, 4, lesson.id);
      assert.ok(SCENARIOS.some(({ id }) => id === lesson.scenarioId), lesson.id);
      for (const { means, text } of lesson.phrases) {
        assert.ok(means && text.length <= 200, text);
      }
      assert.deepEqual(findLesson(lesson.id), { lesson, language, level: LEVELS[Math.floor(index / 5)] });
    }
  });
}

test('higher levels ask for longer lines', () => {
  for (const language of ['french', 'arabic']) {
    const length = (level) => {
      const words = getLessonsForPath(language, level).flatMap(({ phrases }) => phrases.map(({ text }) => text.split(/\s+/).length));
      return words.reduce((sum, count) => sum + count, 0) / words.length;
    };
    assert.ok(length('beginner') < length('intermediate') && length('intermediate') < length('advanced'), language);
  }
});

test('Arabic phrases carry vowel marks, Arabic punctuation and a reading in Latin letters', () => {
  for (const { phrases } of LEVELS.flatMap((level) => getLessonsForPath('arabic', level))) {
    for (const { roman, text } of phrases) {
      assert.notEqual(stripVowelMarks(text), text, text);
      assert.doesNotMatch(text, /[?,;A-Za-z٠-٩]/, text);
      assert.match(roman, /^[A-Za-z\s.,?!‘’-]+$/, roman);
      assert.equal(/؟/.test(text), /\?/.test(roman), text);
    }
  }
});

test('French phrases use real French characters and spacing', () => {
  for (const { phrases } of LEVELS.flatMap((level) => getLessonsForPath('french', level))) {
    for (const { roman, text } of phrases) {
      assert.equal(roman, undefined);
      assert.doesNotMatch(text, /[^\u00a0][?!:;]|'/, text);
    }
  }
});

test('every reading in Latin letters belongs to its own Arabic line', () => {
  const lessons = LEVELS.flatMap((level) => getLessonsForPath('arabic', level)).flatMap(({ phrases }) => phrases);
  const examples = JSON.parse(fs.readFileSync(new URL('../evaluation/arabic.json', import.meta.url), 'utf8')).interactions;
  const pairs = [
    ...lessons.map(({ roman, text }) => [text, roman]),
    ...Object.values(ARABIC_OPENINGS).flat().map(({ ask, roman }) => [ask, roman]),
    ...examples.filter(({ romanized }) => romanized).map(({ reply, romanized }) => [reply, romanized]),
  ];
  assert.ok(pairs.length > 60);
  for (const [arabic, latin] of pairs) assert.ok(readingFits(arabic, latin), `${arabic} | ${latin}`);
  // It does notice a reading from the next line, and a missing word.
  assert.equal(pairs.filter(([arabic], index) => readingFits(arabic, pairs[(index + 1) % pairs.length][1])).length, 0);
  assert.equal(readingFits('أُرِيدُ قَهْوَةً مِنْ فَضْلِكَ', 'uridu qahwa'), false);
});
