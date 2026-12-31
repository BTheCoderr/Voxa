import assert from 'node:assert/strict';
import test from 'node:test';

import { buildPracticeWeek } from '../lib/progress/practiceWeek.ts';

const monday = new Date(2026, 11, 28);
const at = (day, hour, minute = 0) => new Date(2026, 11, 28 + day, hour, minute).toISOString();

test('counts sessions, minutes and practiced days', () => {
  const week = buildPracticeWeek(
    [
      { started_at: at(0, 9), ended_at: at(0, 9, 6) },
      { started_at: at(2, 18), ended_at: at(2, 18, 5) },
      { started_at: at(2, 20), ended_at: at(2, 20, 7) },
    ],
    monday,
    new Date(2026, 11, 30, 12),
  );
  assert.equal(week.sessions, 3);
  assert.equal(week.minutes, 18);
  assert.deepEqual(week.days.map((day) => day.practiced), [true, false, true, false, false, false, false]);
  assert.deepEqual(week.days.map((day) => day.isToday), [false, false, true, false, false, false, false]);
});

test('caps sessions that were left open and ignores unfinished ones', () => {
  const week = buildPracticeWeek(
    [
      { started_at: at(0, 9), ended_at: at(0, 17) },
      { started_at: at(1, 9), ended_at: null },
      { started_at: at(1, 9), ended_at: at(1, 8) },
    ],
    monday,
  );
  assert.equal(week.sessions, 2);
  assert.equal(week.minutes, 30);
});
