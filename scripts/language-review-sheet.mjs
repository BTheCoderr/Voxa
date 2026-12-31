/**
 * Writes everything a fluent reader has to judge before French or Arabic goes to the App Store.
 *
 *   npm run review:languages -- <folder>
 *
 * It makes `french-review.csv` and `arabic-review.csv`. The last three columns are for the reader.
 */
import fs from 'node:fs';
import path from 'node:path';

import { getLessonsForPath } from '../constants/lessonPaths.ts';
import { CATALOGS } from '../lib/i18n/core.ts';
import { LESSONS_AR, LESSONS_FR } from '../lib/i18n/lessons.ts';
import { ARABIC_OPENINGS, FRENCH_OPENINGS } from '../lib/practice/openings.ts';

const folder = process.argv[2];
if (!folder) {
  console.error('Say where to put the sheets: npm run review:languages -- <folder>');
  process.exit(1);
}
const HEADER = ['Part', 'Where', 'Level', 'Text to judge', 'Reading', 'English', 'Look at', 'Good? (yes / fix)', 'Better version', 'Comment'];
const evaluation = (name) => JSON.parse(fs.readFileSync(new URL(`../evaluation/${name}.json`, import.meta.url), 'utf8')).interactions;

function examples(items, part) {
  return items.flatMap((item) => {
    const where = `${item.id}, ${item.scenarioId}`;
    const row = (label, text, english = '', reading = '', look = '') => [part, `${where}: ${label}`, item.level, text, reading, english, look];
    return [
      row('coach asks', item.coach),
      row('learner says', item.learner, '', '', item.corrections.length ? 'Has a mistake on purpose' : 'Should need no correction'),
      ...item.corrections.map(({ explanation, improved, original }) => row('correction', improved, explanation, '', `Instead of “${original}”`)),
      row('coach replies', item.reply, item.replyMeans, item.romanized, item.reviewFor),
    ];
  });
}

const frenchOpenings = Object.entries(FRENCH_OPENINGS).flatMap(([scene, registers]) =>
  Object.entries(registers).flatMap(([register, lines]) =>
    lines.flatMap(({ ask, askMeans, reply, replyMeans }) => [
      ['First lines', `${scene}: coach`, '', ask, '', askMeans, `Uses ${register}`],
      ['First lines', `${scene}: suggested answer`, '', reply, '', replyMeans, `Uses ${register}`],
    ]),
  ),
);
const arabicOpenings = Object.entries(ARABIC_OPENINGS).flatMap(([scene, lines]) =>
  lines.flatMap(({ ask, askMeans, reply, replyMeans, roman }) => [
    ['First lines', `${scene}: coach`, '', ask, roman, askMeans, 'Modern Standard Arabic'],
    ['First lines', `${scene}: suggested answer`, '', reply, '', replyMeans, 'Modern Standard Arabic'],
  ]),
);

const lessons = (language) =>
  ['beginner', 'intermediate', 'advanced'].flatMap((level) =>
    getLessonsForPath(language, level).flatMap(({ phrases, title }) =>
      phrases.map(({ means, roman, text }) => ['Lesson phrases', title, level, text, roman ?? '', means, language === 'arabic' ? 'Vowel marks and reading' : '']),
    ),
  );

const text = (value) => (typeof value === 'string' ? value : Object.entries(value).map(([form, words]) => `${form}: ${words}`).join('\n'));
function translations(code) {
  const lessonTexts = { fr: LESSONS_FR, ar: LESSONS_AR }[code];
  return [
    ...Object.entries(lessonTexts).map(([english, value]) => ['Lesson texts', 'Lessons', '', text(value), '', english, '']),
    ...Object.entries(CATALOGS[code])
      .filter(([english]) => !(english in lessonTexts))
      .map(([english, value]) => ['App texts', 'App', '', text(value), '', english, typeof value === 'string' ? '' : 'Every plural form']),
  ];
}

const SHEETS = {
  french: [
    ...examples(evaluation('french'), 'Practice examples'),
    ...frenchOpenings,
    ...lessons('french'),
    ...examples(evaluation('english-for-french-speakers'), 'Help in French for English learners'),
    ...translations('fr'),
  ],
  arabic: [
    ...examples(evaluation('arabic'), 'Practice examples'),
    ...arabicOpenings,
    ...lessons('arabic'),
    ...examples(evaluation('english-for-arabic-speakers'), 'Help in Arabic for English learners'),
    ...translations('ar'),
  ],
};

const cell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
fs.mkdirSync(folder, { recursive: true });
for (const [name, rows] of Object.entries(SHEETS)) {
  const lines = [HEADER, ...rows.map((row) => [...row, '', '', ''])].map((row) => row.map(cell).join(','));
  // The mark at the start tells Excel that the file is UTF-8.
  fs.writeFileSync(path.join(folder, `${name}-review.csv`), `\uFEFF${lines.join('\r\n')}\r\n`);
  console.log(`${name}: ${rows.length} rows`);
}
