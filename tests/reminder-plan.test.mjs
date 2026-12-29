import assert from 'node:assert/strict';
import test from 'node:test';

import { planReminders } from '../lib/reminders/plan.ts';

const days = (practiced, now) => planReminders(practiced, now).map((r) => r.date.getDate());

test('reminds this evening, then twice more, then stops', () => {
  assert.deepEqual(days(false, new Date(2026, 0, 5, 9)), [5, 7, 11]);
  assert.equal(planReminders(false, new Date(2026, 0, 5, 9))[0].date.getHours(), 18);
});

test('starts tomorrow after practicing or once the evening has passed', () => {
  assert.deepEqual(days(true, new Date(2026, 0, 5, 9)), [6, 8, 12]);
  assert.deepEqual(days(false, new Date(2026, 0, 5, 19)), [6, 8, 12]);
});
