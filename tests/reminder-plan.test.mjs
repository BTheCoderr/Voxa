import assert from 'node:assert/strict';
import test from 'node:test';

import { planReminders, planTrialReminder } from '../lib/reminders/plan.ts';

const days = (practiced, now) => planReminders(practiced, now).map((r) => r.date.getDate());

test('reminds this evening, then twice more, then stops', () => {
  assert.deepEqual(days(false, new Date(2026, 0, 5, 9)), [5, 7, 11]);
  assert.equal(planReminders(false, new Date(2026, 0, 5, 9))[0].date.getHours(), 18);
});

test('starts tomorrow after practicing or once the evening has passed', () => {
  assert.deepEqual(days(true, new Date(2026, 0, 5, 9)), [6, 8, 12]);
  assert.deepEqual(days(false, new Date(2026, 0, 5, 19)), [6, 8, 12]);
});

test('warns two days before a free trial turns into a charge', () => {
  const now = new Date('2027-01-03T12:00:00Z');
  assert.equal(planTrialReminder('2027-01-10T12:00:00Z', now).date.toISOString(), '2027-01-08T12:00:00.000Z');
  assert.equal(planTrialReminder('2027-01-04T12:00:00Z', now), null);
  assert.equal(planTrialReminder('not a date', now), null);
});
